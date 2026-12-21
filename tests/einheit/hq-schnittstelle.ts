/* eslint-disable @typescript-eslint/no-explicit-any -- Antworten der Routen werden hier absichtlich locker gelesen und gegen die Schemas des Vertrags geprüft */
/**
 * HQ-Schnittstelle (lib/hq/*, app/api/intern/hq/[...pfad]): Schlüssel, 401 mit Protokoll, Vertragsform jeder Route,
 * Datenschutz (unter 14 keine Nutzung, keine Mail-Adressen), Aktionen (Rollen, Sperren/Entsperren, Notfall-Einsicht,
 * Schutz gegen Doppelausführung), sofortige Sperre eines Schlüssels. Braucht eine Datenbank (migriert), legt eigene
 * Testdaten an (Kennung „hqt-“) und räumt am Ende auf. Ruft den Handler direkt auf, ohne Webserver.
 *
 *   DATABASE_URL=postgres://sl:sl@localhost:5432/sl npx tsx tests/einheit/hq-schnittstelle.ts
 */
import Module from "node:module";
// "server-only" wirft außerhalb von Next.js – hier ein leeres Modul
const laden = (Module as unknown as { _load: (r: string, ...a: unknown[]) => unknown })._load;
(Module as unknown as { _load: (r: string, ...a: unknown[]) => unknown })._load = (r: string, ...a: unknown[]) => (r === "server-only" ? {} : laden(r, ...a));

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";

const url = process.env.DATABASE_URL ?? process.env.TEST_DATABASE_URL ?? "postgres://sl:sl@localhost:5432/sl";
process.env.DATABASE_URL = url;
// nur für Tests (wie tests/e2e/lauf.sh): damit verschlüsselte Mail-Einstellungen gelesen werden können
process.env.BETTER_AUTH_SECRET ??= "prepped-nur-fuer-tests-kein-echter-server-7c1f";
process.env.BETTER_AUTH_URL ??= "http://localhost:3000";

let fehler = 0;
let anzahl = 0;
async function pruefe(beschreibung: string, f: () => void | Promise<void>) {
  anzahl++;
  try {
    await f();
  } catch (e) {
    fehler++;
    console.error(`✗ ${beschreibung}\n  ${(e as Error).message}`);
  }
}

async function haupt() {
  const pool = new Pool({ connectionString: url });
  const sql = async (q: string, p: unknown[] = []) => (await pool.query(q, p)).rows;
  const { hqBehandeln } = await import("@/lib/hq/zugriff");
  const { schluesselAusstellen, schluesselSperren } = await import("@/lib/hq/schluessel");
  const V = await import("@/lib/hq/vertrag");

  // ---------- Testdaten ----------
  const kennung = `hqt${Date.now().toString(36)}`;
  const nutzer = async (name: string, rolle: string, mind14: boolean | null, email: string, extra = "") => {
    const id = `${kennung}-${name}`;
    await sql(`insert into "user" (id, name, email, username, role, mind14, email_verified ${extra ? ", " + extra.split("=")[0] : ""}) values ($1, $2, $3, $4, $5, $6, true ${extra ? ", " + extra.split("=")[1] : ""})`, [id, name, email, `${kennung}.${name}`, rolle, mind14]);
    return id;
  };
  const u14 = await nutzer("jung", "mitglied", false, `${kennung}.jung@nutzer.sacrelernen.invalid`, "eltern_email='eltern@example.org'");
  const ab14 = await nutzer("alt", "mitglied", true, `${kennung}.alt@example.org`);
  const lehr = await nutzer("lehr", "lehrkraft", null, `${kennung}.lehr@example.org`);
  const adm = await nutzer("adm", "admin", null, `${kennung}.adm@example.org`);
  const ohneAlter = await nutzer("unklar", "mitglied", null, `${kennung}.unklar@example.org`);
  for (const id of [u14, ab14]) await sql(`insert into session (id, token, user_id, expires_at, created_at, updated_at) values ($1, $2, $3, now() + interval '1 day', now(), now())`, [`${id}-s`, `${id}-t`, id]);
  await sql(`insert into meldung (user_id, thema_id, grund, quelle, text, art, objekt_text) values ($1, 'x/y', 'unpassend', 'person', 'GEHEIMER-MELDETEXT', 'seite', 'GEHEIMER-OBJEKTTEXT')`, [ab14]);
  const [meldung] = await sql(`select id from meldung where user_id = $1 order by id desc limit 1`, [ab14]);
  await sql(`insert into wunsch (user_id, text) values ($1, 'Mehr Übungen zu Alkenen bitte (hqt)')`, [ab14]);
  await sql(`insert into wunsch (user_id, text) values ($1, 'Wunsch eines Kindes (hqt)')`, [u14]);
  const [wunsch] = await sql(`select id from wunsch where user_id = $1`, [ab14]);
  await sql(`insert into wunsch_stimme (wunsch_id, user_id) values ($1, $2)`, [wunsch.id, lehr]);

  const key = await schluesselAusstellen(`Test ${kennung}`, null);
  const zweit = await schluesselAusstellen(`Zweit ${kennung}`, null);

  type Kopf = Record<string, string>;
  const aufruf = (pfad: string, o: { methode?: "GET" | "POST"; key?: string | null; body?: unknown; kopf?: Kopf; vertrag?: string; rolle?: string; anfrage?: string } = {}) => {
    const methode = o.methode ?? "GET";
    const kopf: Kopf = { "x-hq-vertrag": o.vertrag ?? "2", "x-hq-akteur": "konto-1", "x-hq-rolle": encodeURIComponent(o.rolle ?? "Owner"), "x-hq-anfrage": o.anfrage ?? randomUUID(), ...o.kopf };
    if (o.key !== null) kopf.authorization = `Bearer ${o.key ?? key.klartext}`;
    if (o.body !== undefined) kopf["content-type"] = "application/json";
    const [p, q] = pfad.split("?");
    const teile = p.split("/").filter(Boolean);
    return hqBehandeln(new Request(`http://127.0.0.1:3020/api/intern/hq/${p}${q ? `?${q}` : ""}`, { method: methode, headers: kopf, body: o.body === undefined ? undefined : JSON.stringify(o.body) }), teile, methode);
  };
  const json = async (r: Response) => (await r.json()) as { stand?: string; daten?: any; fehler?: { code: string; text: string } };
  const protokollNeu = async (seit: Date) => sql(`select stufe, bereich, text from protokoll where bereich = 'hq' and zeit >= $1 order by id`, [seit]);

  // ---------- 401 ohne gültigen Schlüssel, mit Protokoll, ohne Daten ----------
  await pruefe("ohne Schlüssel: 401, Protokolleintrag, keine Daten", async () => {
    const t = new Date();
    const r = await aufruf("konten", { key: null });
    assert.equal(r.status, 401);
    const b = await json(r);
    assert.equal(b.daten, undefined);
    assert.equal(b.fehler?.code, "nicht_autorisiert");
    const p = await protokollNeu(t);
    assert.ok(p.some((e) => e.stufe === "warnung" && /abgewiesen/.test(e.text) && /GET \/konten/.test(e.text)), "Eintrag fehlt");
  });
  await pruefe("falscher Schlüssel: 401; der falsche Schlüssel steht nicht im Protokoll", async () => {
    const t = new Date();
    const falsch = "pphq_FALSCHERSCHLUESSEL0123456789abcdefghijklmnop";
    const r = await aufruf("kennzahlen?tage=7", { key: falsch });
    assert.equal(r.status, 401);
    const p = JSON.stringify(await protokollNeu(t));
    assert.ok(!p.includes("FALSCHERSCHLUESSEL"));
  });
  await pruefe("Basic statt Bearer: 401", async () => assert.equal((await aufruf("konten", { key: null, kopf: { authorization: `Basic ${key.klartext}` } })).status, 401));
  await pruefe("öffentlicher Absender (x-forwarded-for): 404, auch mit gültigem Schlüssel", async () => assert.equal((await aufruf("konten", { kopf: { "x-forwarded-for": "203.0.113.5" } })).status, 404));

  // ---------- Versionen ----------
  await pruefe("Vertrag 3 und fehlend: 400; Version-2-Route mit Vertrag 1: 404", async () => {
    assert.equal((await aufruf("konten", { vertrag: "3" })).status, 400);
    assert.equal((await aufruf("konten", { vertrag: "" })).status, 400);
    assert.equal((await aufruf("meldungen", { vertrag: "1" })).status, 404);
    assert.equal((await aufruf("konten", { vertrag: "1" })).status, 200);
  });

  // ---------- Vertragsform jeder Route ----------
  const form: [string, string, { parse: (x: unknown) => unknown }][] = [
    ["kennzahlen?tage=30", "kennzahlen", V.kennzahlenSchema],
    ["kennzahlen?tage=365", "kennzahlen 365", V.kennzahlenSchema],
    ["kennzahlen?tage=7", "kennzahlen 7", V.kennzahlenSchema],
    ["ki-kosten", "ki-kosten", V.kiKostenSchema],
    ["server", "server", V.serverSchema],
    ["konten", "konten", V.kontenSchema],
    ["datenschutz-anfragen", "datenschutz", V.datenschutzSchema],
    ["meldungen", "meldungen", V.meldungenSchema],
    ["schul-anfragen", "schul-anfragen", V.schulAnfragenSchema],
    ["schul-zugaenge", "schul-zugaenge", V.schulZugaengeSchema],
    ["wuensche", "wuensche", V.wuenscheSchema],
    ["umfragen", "umfragen", V.umfragenSchema],
  ];
  for (const [pfad, name, schema] of form) {
    await pruefe(`Vertragsform ${name}`, async () => {
      const r = await aufruf(pfad);
      assert.equal(r.status, 200, `Status ${r.status}`);
      const b = await json(r);
      assert.ok(b.stand && !Number.isNaN(Date.parse(b.stand)));
      schema.parse(b.daten);
    });
  }
  await pruefe("kennzahlen: tage ungültig → 422", async () => assert.equal((await aufruf("kennzahlen?tage=5")).status, 422));
  await pruefe("kennzahlen: Verlauf hat genau so viele Tage wie gewünscht", async () => {
    const d = (await json(await aufruf("kennzahlen?tage=7"))).daten;
    assert.equal(d.konten.verlauf.length, 7);
    assert.equal(d.zeitraumTage, 7);
  });

  // ---------- Datenschutz ----------
  await pruefe("konten: keine Mail-Adressen, keine Namen, keine Eltern-Mail in der Antwort", async () => {
    const text = await (await aufruf("konten?suche=" + kennung)).text();
    assert.ok(!/@/.test(text), "enthält @");
    assert.ok(!/eltern@example/.test(text));
    assert.ok(!/"(email|name|vorname|nachname|elternEmail)"/.test(text));
  });
  await pruefe("konten: Admin-Konten tauchen nicht auf, Suche nach Benutzername und #Nummer", async () => {
    const d = (await json(await aufruf("konten?suche=" + kennung))).daten;
    const namen = d.konten.map((k: any) => k.benutzername);
    assert.ok(!namen.includes(`${kennung}.adm`));
    assert.ok(namen.includes(`${kennung}.alt`) && namen.includes(`${kennung}.jung`));
    const nr = d.konten.find((k: any) => k.benutzername === `${kennung}.alt`).nummer as string;
    assert.match(nr, /^#\d+$/);
    const nach = (await json(await aufruf("konten?suche=" + encodeURIComponent(nr)))).daten;
    assert.ok(nach.konten.some((k: any) => k.nummer === nr));
  });
  await pruefe("konten: Altersgruppen (mind14 false/null → u14, true → ab14, Lehrkraft → ab18)", async () => {
    const d = (await json(await aufruf("konten?suche=" + kennung))).daten;
    const g = (n: string) => d.konten.find((k: any) => k.benutzername === `${kennung}.${n}`).altersgruppe;
    assert.equal(g("jung"), "u14");
    assert.equal(g("unklar"), "u14");
    assert.equal(g("alt"), "ab14");
    assert.equal(g("lehr"), "ab18");
  });
  await pruefe("Konto unter 14 (und ohne Altersangabe): nutzung null; ab 14: nur Zahlen", async () => {
    for (const id of [u14, ohneAlter]) {
      const d = (await json(await aufruf(`konten/${id}`))).daten;
      assert.equal(d.nutzung, null);
    }
    const d = (await json(await aufruf(`konten/${ab14}`))).daten;
    assert.ok(d.nutzung && Object.values(d.nutzung).every((x) => typeof x === "number"));
    assert.equal(d.notfallEinsichtAktiv, false);
  });
  await pruefe("Konto: Admin und unbekannte ID → 404", async () => {
    assert.equal((await aufruf(`konten/${adm}`)).status, 404);
    assert.equal((await aufruf(`konten/gibt-es-nicht`)).status, 404);
  });
  await pruefe("meldungen: nie der gemeldete Inhalt", async () => {
    const text = await (await aufruf("meldungen")).text();
    assert.ok(!text.includes("GEHEIMER"));
    const d = JSON.parse(text).daten;
    const m = d.meldungen.find((x: any) => x.id === String(meldung.id));
    assert.equal(m.nummer, `M-${meldung.id}`);
    assert.equal(m.status, "offen");
    assert.match(m.adminPfad, /^\//);
  });
  await pruefe("wuensche: anonym, ohne Texte von Konten ohne bestätigtes Alter", async () => {
    const text = await (await aufruf("wuensche")).text();
    assert.ok(text.includes("Alkenen"));
    assert.ok(!text.includes("Wunsch eines Kindes"));
    assert.ok(!text.includes(ab14) && !text.includes(u14));
    assert.equal(JSON.parse(text).daten.wuensche.find((w: any) => w.id === String(wunsch.id)).stimmen, 1);
  });

  // ---------- Aktionen ----------
  const aktion = (name: string, body: unknown, o: { rolle?: string; anfrage?: string } = {}) => aufruf(`aktionen/${name}`, { methode: "POST", body, ...o });
  await pruefe("Aktion: Rolle Support darf nicht sperren (403), Konto bleibt", async () => {
    const r = await aktion("sperren", { kontoId: ab14, grund: "Testgrund für die Sperre" }, { rolle: "Support" });
    assert.equal(r.status, 403);
    assert.ok(!(await sql(`select banned from "user" where id = $1`, [ab14]))[0].banned);
  });
  await pruefe("Aktion: ohne Grund → 422; Akteur/Anfrage fehlen → 400", async () => {
    assert.equal((await aktion("sperren", { kontoId: ab14 })).status, 422);
    assert.equal((await aktion("sperren", { kontoId: ab14, grund: "kurz" })).status, 422);
    assert.equal((await aufruf("aktionen/sperren", { methode: "POST", body: { kontoId: ab14 }, kopf: { "x-hq-anfrage": "" } })).status, 400);
  });
  await pruefe("Sperren wirkt: Konto gesperrt, Sitzungen weg, in der Liste gesperrt, Protokoll mit Grund; Entsperren hebt es auf", async () => {
    const t = new Date();
    const r = await aktion("sperren", { kontoId: ab14, grund: "Testgrund für die Sperre" });
    assert.equal(r.status, 200);
    V.aktionAntwortSchema.parse((await json(r)).daten);
    assert.equal((await sql(`select banned from "user" where id = $1`, [ab14]))[0].banned, true);
    assert.equal((await sql(`select count(*)::int as n from session where user_id = $1`, [ab14]))[0].n, 0);
    const d = (await json(await aufruf(`konten/${ab14}`))).daten;
    assert.equal(d.status, "gesperrt");
    assert.ok((await protokollNeu(t)).some((e) => /gesperrt/.test(e.text) && /Testgrund für die Sperre/.test(e.text)));
    assert.equal((await aktion("sperren", { kontoId: ab14, grund: "Testgrund für die Sperre" })).status, 409);
    assert.equal((await aktion("entsperren", { kontoId: ab14, grund: "Testgrund für die Entsperrung" })).status, 200);
    assert.ok(!(await sql(`select banned from "user" where id = $1`, [ab14]))[0].banned);
    assert.equal((await json(await aufruf(`konten/${ab14}`))).daten.status, "aktiv");
    assert.equal((await aktion("entsperren", { kontoId: ab14, grund: "Testgrund für die Entsperrung" })).status, 409);
  });
  await pruefe("Admin-Konto sperren → 404 (nie möglich)", async () => assert.equal((await aktion("sperren", { kontoId: adm, grund: "Testgrund für die Sperre" })).status, 404));
  await pruefe("Doppelausführung: gleiche Anfrage-ID = gleiche Antwort, nur einmal ausgeführt", async () => {
    const id = randomUUID();
    const a = await aktion("sperren", { kontoId: lehr, grund: "Testgrund für die Sperre" }, { anfrage: id });
    const b = await aktion("sperren", { kontoId: lehr, grund: "Testgrund für die Sperre" }, { anfrage: id });
    assert.equal(a.status, 200);
    assert.equal(b.status, 200);
    assert.equal((await sql(`select count(*)::int as n from protokoll where bereich = 'hq' and text like $1`, [`%Konto #${(await sql(`select nummer from "user" where id = $1`, [lehr]))[0].nummer} gesperrt%`]))[0].n, 1);
    await aktion("entsperren", { kontoId: lehr, grund: "Testgrund für die Entsperrung" });
  });
  await pruefe("Tutor-Limit setzen (nur Owner), Grenzen 0 bis 500", async () => {
    assert.equal((await aktion("tutor-limit", { kontoId: ab14, tutorLimitTag: 12 }, { rolle: "Admin" })).status, 403);
    assert.equal((await aktion("tutor-limit", { kontoId: ab14, tutorLimitTag: 501 })).status, 422);
    assert.equal((await aktion("tutor-limit", { kontoId: ab14 })).status, 422);
    assert.equal((await aktion("tutor-limit", { kontoId: ab14, tutorLimitTag: 12 })).status, 200);
    assert.equal((await sql(`select eigenes_limit from tutor_freischaltung where user_id = $1`, [ab14]))[0].eigenes_limit, 12);
    assert.equal((await json(await aufruf(`konten/${ab14}`))).daten.nutzung.tutorLimitTag, 12);
  });
  await pruefe("Passwort-Link: Support darf, Platzhalter-Mail und fehlende Eltern-Mail → 409, Mail aus → 409", async () => {
    assert.equal((await aktion("passwort-link", { kontoId: ab14 }, { rolle: "Entwicklung" })).status, 403);
    // ab 14 mit echter Mail, aber Versand in der Testumgebung aus
    const r = await aktion("passwort-link", { kontoId: ab14 }, { rolle: "Support" });
    assert.ok([200, 409].includes(r.status), `Status ${r.status}`);
    if (r.status === 409) assert.equal((await json(r)).fehler?.code, "mail_aus");
    else {
      // die Mail ist eingereiht, der Link steht nie in der Antwort an das HQ
      assert.ok(!JSON.stringify(await json(r)).includes("passwort-neu"));
      assert.equal((await sql(`select count(*)::int as n from verification where value = $1 and expires_at > now()`, [ab14]))[0].n, 1);
    }
    // unter 14 mit Platzhalter-Konto-Mail, aber Eltern-Mail: Eltern-Mail zählt (Versand aus → mail_aus), nicht keine_mail
    const k = await aktion("passwort-link", { kontoId: u14 }, { rolle: "Support" });
    assert.notEqual((await json(k)).fehler?.code, "keine_mail");
    await sql(`update "user" set eltern_email = null where id = $1`, [u14]);
    assert.equal((await json(await aktion("passwort-link", { kontoId: u14 }, { rolle: "Support" }))).fehler?.code, "keine_mail");
  });
  await pruefe("Notfall-Einsicht: nur Owner, Pflicht-Grund, befristet, ein Verweis; Ende; Ablauf ohne Ende; Protokoll", async () => {
    const t = new Date();
    assert.equal((await aktion("notfall-einsicht-start", { kontoId: u14, grund: "Dringender Verdacht auf Gefährdung", dauerMin: 30 }, { rolle: "Admin" })).status, 403);
    assert.equal((await aktion("notfall-einsicht-start", { kontoId: u14, dauerMin: 30 })).status, 422);
    assert.equal((await aktion("notfall-einsicht-start", { kontoId: u14, grund: "Dringender Verdacht auf Gefährdung", dauerMin: 500 })).status, 422);
    const r = await aktion("notfall-einsicht-start", { kontoId: u14, grund: "Dringender Verdacht auf Gefährdung", dauerMin: 15 });
    assert.equal(r.status, 200);
    const d = (await json(r)).daten;
    V.aktionAntwortSchema.parse(d);
    assert.match(d.adminPfad, /^\/admin\/nutzer\//);
    const minuten = (Date.parse(d.bis) - Date.now()) / 60_000;
    assert.ok(minuten > 14 && minuten <= 15.1, `Frist ${minuten}`);
    assert.deepEqual(Object.keys(d).sort(), ["adminPfad", "bis", "einsichtId", "ok"]);
    assert.equal((await json(await aufruf(`konten/${u14}`))).daten.notfallEinsichtAktiv, true);
    assert.equal((await json(await aufruf(`konten/${u14}`))).daten.nutzung, null, "auch mit Einsicht keine Nutzung unter 14 im HQ");
    assert.equal((await aktion("notfall-einsicht-start", { kontoId: u14, grund: "Dringender Verdacht auf Gefährdung", dauerMin: 15 })).status, 409);
    const p = await protokollNeu(t);
    assert.ok(p.some((e) => e.stufe === "warnung" && /Notfall-Einsicht/.test(e.text) && /Dringender Verdacht/.test(e.text)), "Protokoll mit Grund");
    assert.equal((await aktion("notfall-einsicht-ende", { kontoId: u14 })).status, 200);
    assert.equal((await json(await aufruf(`konten/${u14}`))).daten.notfallEinsichtAktiv, false);
    // läuft ab, auch wenn das HQ nie „beenden“ meldet
    await aktion("notfall-einsicht-start", { kontoId: u14, grund: "Dringender Verdacht auf Gefährdung", dauerMin: 5 });
    await sql(`update hq_einsicht set bis = now() - interval '1 minute' where konto_id = $1 and beendet_am is null`, [u14]);
    assert.equal((await json(await aufruf(`konten/${u14}`))).daten.notfallEinsichtAktiv, false);
  });
  await pruefe("Meldung entscheiden: freigeben → abgelehnt; ohne Grund bei ausblenden → 422; Protokoll", async () => {
    assert.equal((await aktion("meldung-entscheiden", { meldungId: String(meldung.id), entscheidung: "ausblenden" })).status, 422);
    const r = await aktion("meldung-entscheiden", { meldungId: String(meldung.id), entscheidung: "freigeben" });
    assert.equal(r.status, 200);
    V.aktionAntwortV2Schema.parse((await json(r)).daten);
    assert.equal((await sql(`select status from meldung where id = $1`, [meldung.id]))[0].status, "abgelehnt");
    const d = (await json(await aufruf("meldungen"))).daten;
    assert.equal(d.meldungen.find((m: any) => m.id === String(meldung.id)).status, "entschieden");
    assert.equal((await aktion("meldung-entscheiden", { meldungId: "999999999", entscheidung: "freigeben" })).status, 404);
  });
  await pruefe("Wunsch live: Anzahl der Empfänger (Autor + Stimmen), danach erledigt; zweites Mal 409", async () => {
    const r = await aktion("wunsch-live", { wunschId: String(wunsch.id), text: "Alkene-Übungen sind jetzt da" });
    assert.equal(r.status, 200);
    assert.equal((await json(r)).daten.empfaenger, 2);
    assert.equal((await sql(`select status from wunsch where id = $1`, [wunsch.id]))[0].status, "erledigt");
    assert.equal((await aktion("wunsch-live", { wunschId: String(wunsch.id), text: "Alkene-Übungen sind jetzt da" })).status, 409);
  });
  await pruefe("Schul-Zugang verlängern: über 31.8.2028 → 422; ohne Lizenz → 409; mit Lizenz neues Datum", async () => {
    assert.equal((await aktion("schul-zugang-verlaengern", { schuleId: "1", lizenzBis: "2028-09-01" })).status, 422);
    const [s] = await sql(`insert into schule (slug, name, status) values ($1, 'HQ-Testschule', 'aktiv') returning id`, [`${kennung}-schule`]);
    assert.equal((await aktion("schul-zugang-verlaengern", { schuleId: String(s.id), lizenzBis: "2027-12-31" })).status, 409);
    await sql(`insert into plan_zuweisung (plan_id, ziel_art, ziel_id, bis) values ((select id from plan where schluessel = 'schule'), 'schule', $1, '2027-08-31 12:00+02')`, [String(s.id)]);
    const z = (await json(await aufruf("schul-zugaenge"))).daten.schulen.find((x: any) => x.id === String(s.id));
    assert.equal(z.lizenzBis, "2027-08-31");
    assert.equal((await aktion("schul-zugang-verlaengern", { schuleId: String(s.id), lizenzBis: "2027-08-31" })).status, 409);
    const r = await aktion("schul-zugang-verlaengern", { schuleId: String(s.id), lizenzBis: "2028-02-28", grund: "Verlängerung laut Vereinbarung" });
    assert.equal(r.status, 200);
    assert.equal((await json(r)).daten.lizenzBis, "2028-02-28");
    assert.equal((await json(await aufruf("schul-zugaenge"))).daten.schulen.find((x: any) => x.id === String(s.id)).lizenzBis, "2028-02-28");
    await sql(`delete from plan_zuweisung where ziel_art = 'schule' and ziel_id = $1`, [String(s.id)]);
    await sql(`delete from schule where id = $1`, [s.id]);
  });
  // ---------- Umfragen: feste Stellen ----------
  const { schalterCacheLeeren } = await import("@/lib/schalter");
  const [altSchalter] = await sql(`select stufe, schule_id from funktion_schalter where schluessel = 'umfragen'`);
  const [altStellen] = await sql(`select wert from einstellung where schluessel = 'umfragen_stellen_aus'`);
  const schalterUmfragen = async (stufe: string) => {
    await sql(`insert into funktion_schalter (schluessel, stufe) values ('umfragen', $1) on conflict (schluessel) do update set stufe = $1`, [stufe]);
    schalterCacheLeeren();
  };
  const stellenAusSetzen = (w: string) => sql(`insert into einstellung (schluessel, wert) values ('umfragen_stellen_aus', $1) on conflict (schluessel) do update set wert = $1`, [w]);
  const umfragenLesen = async () => (await json(await aufruf("umfragen"))).daten.umfragen as any[];
  const antwort = (user: string, stelle: string, bezug: string, wert: number, gruende = "", text = "") =>
    sql(`insert into umfrage_antwort (user_id, stelle, wert, gruende, text, bezug, fach, rolle) values ($1, $2, $3, $4, $5, $6, 'hqt', 'mitglied')`, [user, stelle, wert, gruende, text, bezug]);

  await pruefe("Umfragen lesen: jede feste Stelle ist eine Umfrage, feste Regeln, Zielgruppe aus den Rollen, nur Summen", async () => {
    await schalterUmfragen("alle");
    await stellenAusSetzen("");
    const l = await umfragenLesen();
    assert.deepEqual(l.map((u) => u.id).sort(), ["abgabe", "empfehlung", "ki_freigabe", "lernkarten", "probe", "tour", "tutor", "uebung"]);
    for (const u of l) {
      for (const [k, w] of Object.entries(V.UMFRAGE_REGELN)) assert.equal(u[k], w);
      assert.equal(u.von, null);
      assert.ok(u.fragen.length >= 1 && u.fragen.length <= 3);
    }
    const z = (id: string) => l.find((u) => u.id === id).zielgruppe;
    assert.equal(z("abgabe"), "schueler_ab14");
    assert.equal(z("ki_freigabe"), "lehrkraefte");
    assert.equal(z("uebung"), "alle_ab14");
    assert.equal(l.find((u) => u.id === "tutor").ausloeser, "nach_tutor_chat");
    assert.ok(l.every((u) => u.status === "aktiv"));
  });
  await pruefe("Umfragen lesen: nur ab 14 gezählt, kleine Gruppen (unter 5) unterdrückt, nie Text oder Person", async () => {
    const vor = (await umfragenLesen()).find((u) => u.id === "lernkarten").antworten;
    assert.equal(vor, 0, "Test braucht eine Datenbank ohne Lernkarten-Antworten");
    for (let i = 0; i < 6; i++) await antwort(ab14, "lernkarten", `g${i}`, 3, i < 5 ? "zu_schwer" : "", i === 0 ? "GEHEIMER-UMFRAGETEXT" : "");
    for (let i = 6; i < 8; i++) await antwort(ab14, "lernkarten", `g${i}`, 1);
    for (let i = 0; i < 9; i++) await antwort(u14, "lernkarten", `k${i}`, 1, "fehler");
    for (let i = 0; i < 3; i++) await antwort(ab14, "probe", `p${i}`, 3);
    const text = await (await aufruf("umfragen")).text();
    assert.ok(!text.includes("GEHEIMER") && !text.includes(ab14) && !text.includes(u14), "Text oder Konto in der Antwort");
    const l = JSON.parse(text).daten.umfragen as any[];
    const lk = l.find((u) => u.id === "lernkarten");
    assert.equal(lk.antworten, 8, "Antworten unter 14 zählen nicht");
    const haupt = Object.fromEntries(lk.fragen[0].ergebnis.optionen.map((o: any) => [o.text, o.n]));
    assert.equal(haupt["gut"], 6);
    assert.equal(haupt["nicht gut"], 0, "zwei Antworten: unterdrückt");
    const chips = Object.fromEntries(lk.fragen[1].ergebnis.optionen.map((o: any) => [o.text, o.n]));
    assert.equal(chips["zu schwer"], 5);
    assert.equal(chips["Fehler auf Karten"], 0, "Antworten unter 14 nicht gezählt");
    const pr = l.find((u) => u.id === "probe");
    assert.equal(pr.antworten, 0, "unter 5 Antworten: alles unterdrückt");
    assert.ok(pr.fragen.every((f: any) => f.ergebnis.optionen.every((o: any) => o.n === 0)));
  });
  await pruefe("umfrage-status: aus und an, idempotent, nur ein Protokolleintrag je Änderung; unbekannt 404, ungültig 422", async () => {
    const t = new Date();
    assert.equal((await aktion("umfrage-status", { umfrageId: "uebung", status: "pausiert" })).status, 200);
    assert.equal((await umfragenLesen()).find((u) => u.id === "uebung").status, "pausiert");
    assert.equal((await aktion("umfrage-status", { umfrageId: "uebung", status: "beendet" })).status, 200);
    assert.equal((await umfragenLesen()).find((u) => u.id === "abgabe").status, "aktiv", "andere Stellen bleiben");
    assert.equal((await aktion("umfrage-status", { umfrageId: "uebung", status: "aktiv" })).status, 200);
    assert.equal((await aktion("umfrage-status", { umfrageId: "uebung", status: "aktiv" })).status, 200);
    assert.equal((await umfragenLesen()).find((u) => u.id === "uebung").status, "aktiv");
    const p = (await sql(`select text from protokoll where bereich = 'schalter' and zeit >= $1 and text like '%Übung fertig%'`, [t])).length;
    assert.equal(p, 2, "ein Eintrag für aus, einer für an (nicht für Wiederholungen)");
    assert.equal((await aktion("umfrage-status", { umfrageId: "gibt-es-nicht", status: "aktiv" })).status, 404);
    assert.equal((await aktion("umfrage-status", { umfrageId: "uebung", status: "wild" })).status, 422);
  });
  await pruefe("umfrage-anlegen: Regelverstoß 422, freie Umfrage 422, feste Stelle wird aktiviert, Schalter aus 409", async () => {
    const gut = { name: "Test-Umfrage", fragen: [{ typ: "skala", text: "Wie war es?" }], ausloeser: "nach_7_tagen", zielgruppe: "schueler_ab14", anteilMax: 0.1, laufzeitTage: 14, status: "entwurf", ...V.UMFRAGE_REGELN };
    assert.equal((await aktion("umfrage-anlegen", { ...gut, mindestAlter: 12 })).status, 422);
    assert.equal((await aktion("umfrage-anlegen", { ...gut, nurMitZustimmung: false })).status, 422);
    assert.equal((await aktion("umfrage-anlegen", { ...gut, anonym: false })).status, 422);
    const frei = await aktion("umfrage-anlegen", gut);
    assert.equal(frei.status, 422);
    assert.equal((await json(frei)).fehler?.code, "umfrage_frei_nicht_moeglich");
    // feste Stelle: Frage wie in der App
    const stelle = { ...gut, name: "Meine Übungsumfrage", fragen: [{ typ: "skala", text: "Wie war diese Übung?" }], zielgruppe: "alle_ab14", status: "aktiv" };
    assert.equal((await aktion("umfrage-anlegen", { ...stelle, zielgruppe: "lehrkraefte" })).status, 422, "falsche Zielgruppe");
    assert.equal((await aktion("umfrage-anlegen", { ...stelle, fragen: [...stelle.fragen, { typ: "freitext", text: "Noch etwas?" }] })).status, 422, "zusätzliche Frage");
    await stellenAusSetzen("uebung");
    assert.equal((await umfragenLesen()).find((u) => u.id === "uebung").status, "pausiert");
    const r = await aktion("umfrage-anlegen", stelle);
    assert.equal(r.status, 200);
    assert.equal((await json(r)).daten.umfrageId, "uebung");
    assert.equal((await umfragenLesen()).find((u) => u.id === "uebung").status, "aktiv");
    await stellenAusSetzen("uebung");
    assert.equal((await aktion("umfrage-anlegen", { ...stelle, status: "entwurf" })).status, 200);
    assert.equal((await umfragenLesen()).find((u) => u.id === "uebung").status, "pausiert", "Entwurf ändert nichts");
    await schalterUmfragen("aus");
    assert.equal((await aktion("umfrage-anlegen", stelle)).status, 409);
    assert.ok((await umfragenLesen()).every((u) => u.status === "pausiert"), "Schalter aus: alles pausiert");
  });
  await pruefe("Datenschutz-Vorgänge: Export und Löschung aus dem Protokoll, nur Art, Nummer, Frist-Grundlage, nie Inhalt", async () => {
    const { dsKonto, dsVermerken } = await import("@/lib/hq/datenschutz");
    assert.deepEqual((await json(await aufruf("datenschutz-anfragen"))).daten.anfragen.filter((a: any) => a.kontoId === ab14), []);
    await dsVermerken("export", ab14, await dsKonto(ab14));
    await dsVermerken("export", u14, await dsKonto(u14));
    const weg = await nutzer("weg", "mitglied", true, `${kennung}.weg@example.org`);
    const wegKonto = await dsKonto(weg);
    await sql(`delete from "user" where id = $1`, [weg]);
    await dsVermerken("loeschung", weg, wegKonto);
    // Einträge, die nicht genau der festen Form entsprechen, zählen nicht
    await sql(`insert into protokoll (stufe, bereich, text, ziel_id) values ('info', 'konten', 'Datenschutz-Vorgang · export · Konto #1 · GEHEIMER-ZUSATZ', $1)`, [ab14]);
    const text = await (await aufruf("datenschutz-anfragen")).text();
    assert.ok(!text.includes("GEHEIMER") && !/@/.test(text));
    const a = JSON.parse(text).daten.anfragen as any[];
    const meine = a.filter((x) => x.kontoId === ab14);
    assert.equal(meine.length, 1);
    assert.equal(meine[0].art, "export");
    assert.equal(meine[0].status, "erledigt");
    assert.equal(meine[0].unter14, false);
    assert.equal(meine[0].identitaetGeprueft, true);
    assert.equal(meine[0].erledigtAm, meine[0].eingang);
    assert.match(meine[0].kontoNummer, /^#\d+$/);
    assert.equal(a.find((x) => x.kontoId === u14).unter14, true);
    const g = a.find((x) => x.art === "loeschung" && x.kontoNummer === `#${wegKonto!.nummer}`);
    assert.ok(g && g.kontoId === null, "nach der Löschung nur die Nummer");
    assert.ok(a.every((x) => !("text" in x) && !("email" in x)));
  });
  await pruefe("server: Prozesse und Verfügbarkeit nur aus echten Messwerten", async () => {
    await sql(`delete from messwert where art = 'system' and name in ('app_ram_mb', 'worker_ram_mb')`);
    assert.deepEqual((await json(await aufruf("server"))).daten.container, [], "ohne Messwerte keine Prozesse");
    await sql(`insert into messwert (zeit, stufe, art, name, anzahl, wert) values (date_trunc('minute', now()), 'minute', 'system', 'app_ram_mb', 1, 412.4) on conflict do nothing`);
    const d = (await json(await aufruf("server"))).daten;
    const app = d.container.find((c: any) => c.name === "app");
    assert.ok(app && app.status === "ok" && app.ramMb === 412);
    const u = d.installationen[0].uptime30Tage;
    assert.ok(u === null || (u >= 0 && u <= 1));
    await sql(`delete from messwert where art = 'system' and name = 'app_ram_mb' and wert = 412.4`);
  });

  await pruefe("unbekannte Aktion → 404; unbekannte Adresse → 404", async () => {
    assert.equal((await aktion("alles-loeschen", { kontoId: ab14 })).status, 404);
    assert.equal((await aufruf("lernseiten")).status, 404);
    assert.equal((await aufruf("tutor-chats")).status, 404);
  });

  // ---------- Schlüssel sperren wirkt sofort ----------
  await pruefe("Schlüssel sperren wirkt sofort; der zweite Schlüssel bleibt gültig; „zuletzt benutzt“ gesetzt", async () => {
    assert.equal((await aufruf("konten", { key: zweit.klartext })).status, 200);
    assert.ok((await sql(`select zuletzt_benutzt_am from hq_schluessel where id = $1`, [zweit.id]))[0].zuletzt_benutzt_am);
    assert.equal((await aufruf("konten")).status, 200);
    assert.ok(await schluesselSperren(key.id, null));
    assert.equal((await aufruf("konten")).status, 401);
    assert.equal((await aktion("sperren", { kontoId: ab14, grund: "Testgrund für die Sperre" })).status, 401);
    assert.equal((await aufruf("konten", { key: zweit.klartext })).status, 200);
    assert.equal(await schluesselSperren(key.id, null), null, "zweites Sperren meldet nichts");
  });
  await pruefe("Klartext der Schlüssel steht nirgends: nicht in hq_schluessel, nicht im Protokoll", async () => {
    const t = JSON.stringify(await sql(`select * from hq_schluessel where id in ($1, $2)`, [key.id, zweit.id])) + JSON.stringify(await sql(`select text from protokoll where bereich = 'hq'`));
    assert.ok(!t.includes(key.klartext) && !t.includes(zweit.klartext));
    assert.match(key.klartext, /^pphq_[A-Za-z0-9_-]{43}$/);
  });

  // ---------- aufräumen ----------
  await sql(`delete from umfrage_antwort where fach = 'hqt'`);
  await sql(`delete from protokoll where bereich = 'konten' and text like 'Datenschutz-Vorgang · %' and ziel_id like $1`, [`${kennung}-%`]);
  if (altSchalter) await sql(`update funktion_schalter set stufe = $1 where schluessel = 'umfragen'`, [altSchalter.stufe]);
  else await sql(`delete from funktion_schalter where schluessel = 'umfragen'`);
  if (altStellen) await stellenAusSetzen(altStellen.wert);
  else await sql(`delete from einstellung where schluessel = 'umfragen_stellen_aus'`);
  await sql(`delete from wunsch_stimme where wunsch_id in (select id from wunsch where text like '%(hqt)')`);
  await sql(`delete from wunsch where text like '%(hqt)'`);
  await sql(`delete from meldung where id = $1`, [meldung.id]);
  await sql(`delete from mail_ausgang where an like $1`, [`${kennung}%`]).catch(() => undefined);
  await sql(`delete from verification where value like $1`, [`${kennung}-%`]);
  await sql(`delete from tutor_freischaltung where user_id = any($1)`, [[u14, ab14, lehr]]);
  await sql(`delete from "user" where id like $1`, [`${kennung}-%`]);
  await sql(`delete from hq_schluessel where id in ($1, $2)`, [key.id, zweit.id]);
  await pool.end();
  const { db } = await import("@/lib/db");
  void db;
  console.log(`${anzahl - fehler} von ${anzahl} Prüfungen bestanden.`);
  process.exit(fehler ? 1 : 0);
}

haupt().catch((e) => {
  console.error(e);
  process.exit(1);
});
