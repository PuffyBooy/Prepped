import "server-only";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, eq, gt, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { alsSystem } from "@/lib/db/rls";
import { hqEinsicht, session, user, verification, wunsch } from "@/lib/db/schema";
import { eigenesLimitSetzen } from "@/lib/einstellungen";
import { mailEinreihen, seitenUrl } from "@/lib/mail";
import { mailPasswortVergessen } from "@/lib/mail-vorlagen";
import { meldungEntscheiden, meldungInhaltAusblenden, meldungInhaltEntfernen, meldungZuId } from "@/lib/meldungen";
import { istPlatzhalterEmail } from "@/lib/passwort";
import { plaeneCacheLeeren } from "@/lib/plaene";
import { klassenBezug, protokollieren } from "@/lib/protokoll";
import { schalterStufe } from "@/lib/schalter";
import { stelleSchalten } from "@/lib/umfragen";
import { stelleInfo } from "@/lib/umfragen-stellen";
import {
  aktionEingabeSchema, AKTIONEN, AKTIONEN_V2, LIZENZ_HOECHSTENS, meldungEntscheidenEingabeSchema, schulZugangVerlaengernEingabeSchema, umfrageEingabeSchema,
  umfrageStatusEingabeSchema, wunschLiveEingabeSchema, type AktionAntwort, type AktionAntwortV2,
} from "./vertrag";
import { istUmfrageStelle, stelleZuText, zielgruppeVon } from "./umfragen";

/**
 * Aktionen des HQ (POST /api/intern/hq/aktionen/{name}), docs/hq-schnittstelle.md. Jede Aktion:
 * - prüft die Eingabe mit dem Schema des Vertrags,
 * - prüft die Rolle, die das HQ im Header meldet (zweite Sperre; das HQ prüft sie selbst auch): sperren, entsperren,
 *   tutor-limit und Notfall-Einsicht nur „Owner“, Passwort-Link Owner, Admin oder Support,
 * - schreibt ins Prepped-Protokoll (Bereich HQ, mit Akteur, Rolle, Konto-Nummer und Grund),
 * - ist gegen Doppelausführung geschützt (gleiche `x-hq-anfrage` = gleiche Antwort, gespeichert in hq_aktion_anfrage).
 * Gelöscht wird hier nie etwas, und es gibt keine Aktion, die Inhalte von Konten liest.
 */

export class HqFehler extends Error {
  constructor(public status: number, public code: string, text: string) {
    super(text);
  }
}

export type Akteur = { id: string; rolle: string; anfrage: string; schluesselName: string };

const rolleIst = (a: Akteur, ...namen: string[]) => namen.some((n) => n.toLowerCase() === a.rolle.trim().toLowerCase());
function nurRollen(a: Akteur, ...namen: string[]) {
  if (!rolleIst(a, ...namen)) throw new HqFehler(403, "rolle_nicht_erlaubt", `Diese Aktion ist nur für ${namen.join(", ")} erlaubt.`);
}

const wer = (a: Akteur) => `HQ ${a.id} (${a.rolle || "ohne Rolle"})`;
const KONTO_ID = /^[A-Za-z0-9_-]{1,128}$/;

async function kontoHolen(kontoId: string) {
  if (!KONTO_ID.test(kontoId)) throw new HqFehler(404, "konto_unbekannt", "Dieses Konto gibt es nicht.");
  const [k] = await db
    .select({ id: user.id, nummer: user.nummer, benutzername: user.username, rolle: user.role, gesperrt: user.banned, mind14: user.mind14, email: user.email, elternEmail: user.elternEmail, kurzId: user.kurzId, demo: user.demoWelt })
    .from(user)
    .where(eq(user.id, kontoId));
  // Admin- und Demo-Konten sind für das HQ unsichtbar (wie in der Konten-Liste)
  if (!k || k.demo !== null || k.rolle === "admin") throw new HqFehler(404, "konto_unbekannt", "Dieses Konto gibt es nicht.");
  return k;
}

const grundPflicht = (grund: string | undefined) => {
  if (!grund) throw new HqFehler(422, "grund_fehlt", "Bitte gib einen Grund an (mindestens 10 Zeichen).");
  return grund;
};

// ---------- Konto-Aktionen (Version 1) ----------

async function passwortLink(a: Akteur, kontoId: string): Promise<AktionAntwort> {
  nurRollen(a, "Owner", "Admin", "Support");
  const k = await kontoHolen(kontoId);
  // Unter 14 (oder „mindestens 14“ nicht bestätigt): nur an die Eltern-Mail; sonst an die Konto-Mail
  const alt = k.mind14 === true || k.rolle === "lehrkraft";
  const an = alt ? k.email : k.elternEmail;
  if (!an || istPlatzhalterEmail(an)) throw new HqFehler(409, "keine_mail", alt ? "Für dieses Konto ist keine Mail-Adresse hinterlegt." : "Für dieses Konto ist keine Eltern-Mail hinterlegt.");
  // wie Better Auth „Passwort vergessen“ (lib/auth.ts, lib/konto-mails.ts zugangsLink): nur der Hash steht in der Datenbank, 1 Stunde gültig
  const token = randomBytes(18).toString("base64url");
  await db.insert(verification).values({
    id: randomUUID(),
    identifier: createHash("sha256").update(`reset-password:${token}`, "utf8").digest("base64url"),
    value: k.id,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  });
  const gesendet = await mailEinreihen(an, mailPasswortVergessen(k.benutzername ?? "", await seitenUrl(`/passwort-neu?token=${token}`)), "passwort-vergessen");
  if (!gesendet) throw new HqFehler(409, "mail_aus", "Der Mail-Versand von Prepped ist gerade aus. Der Link wurde nicht geschickt.");
  await protokollieren("info", "hq", `${wer(a)}: Passwort-Link an Konto #${k.nummer} geschickt${alt ? "" : " (an die Eltern-Mail)"}`, null, { zielId: k.id });
  return { ok: true };
}

async function sperren(a: Akteur, kontoId: string, grund: string | undefined): Promise<AktionAntwort> {
  nurRollen(a, "Owner");
  const g = grundPflicht(grund);
  const k = await kontoHolen(kontoId);
  if (k.gesperrt) throw new HqFehler(409, "schon_gesperrt", "Dieses Konto ist schon gesperrt.");
  await db.update(user).set({ banned: true, banReason: `HQ: ${g}`.slice(0, 500), banExpires: null }).where(eq(user.id, k.id));
  // wie Better Auth banUser: sofort auf allen Geräten abmelden
  await db.delete(session).where(eq(session.userId, k.id));
  await protokollieren("warnung", "hq", `${wer(a)}: Konto #${k.nummer} gesperrt. Grund: ${g}`, null, { zielId: k.id });
  return { ok: true };
}

async function entsperren(a: Akteur, kontoId: string, grund: string | undefined): Promise<AktionAntwort> {
  nurRollen(a, "Owner");
  const g = grundPflicht(grund);
  const k = await kontoHolen(kontoId);
  if (!k.gesperrt) throw new HqFehler(409, "nicht_gesperrt", "Dieses Konto ist nicht gesperrt.");
  await db.update(user).set({ banned: false, banReason: null, banExpires: null }).where(eq(user.id, k.id));
  await protokollieren("info", "hq", `${wer(a)}: Konto #${k.nummer} entsperrt. Grund: ${g}`, null, { zielId: k.id });
  return { ok: true };
}

async function tutorLimit(a: Akteur, kontoId: string, limit: number | undefined): Promise<AktionAntwort> {
  nurRollen(a, "Owner");
  if (limit === undefined) throw new HqFehler(422, "limit_fehlt", "Bitte gib ein Limit an (0 bis 500 pro Tag).");
  const k = await kontoHolen(kontoId);
  await alsSystem(() => eigenesLimitSetzen(k.id, limit));
  await protokollieren("info", "hq", `${wer(a)}: Tutor-Limit für Konto #${k.nummer} auf ${limit} pro Tag gesetzt`, null, { zielId: k.id });
  return { ok: true };
}

/**
 * Notfall-Einsicht: nur Owner, Pflicht-Grund, befristet (5 bis 120 Minuten). Prepped hält Grund, Akteur und Frist fest; nach `bis`
 * gilt sie nicht mehr als aktiv (jede Abfrage prüft `bis`), auch wenn das HQ „beenden“ nie aufruft. Das HQ bekommt nur den
 * Verweis auf die Personenseite im Prepped-Admin und die Frist, nie Inhalte.
 */
async function einsichtStart(a: Akteur, kontoId: string, grund: string | undefined, dauerMin: number | undefined): Promise<AktionAntwort> {
  nurRollen(a, "Owner");
  const g = grundPflicht(grund);
  const k = await kontoHolen(kontoId);
  const dauer = dauerMin ?? 30;
  const [laufend] = await db
    .select({ id: hqEinsicht.id })
    .from(hqEinsicht)
    .where(and(eq(hqEinsicht.kontoId, k.id), isNull(hqEinsicht.beendetAm), gt(hqEinsicht.bis, new Date())));
  if (laufend) throw new HqFehler(409, "einsicht_laeuft", "Für dieses Konto läuft schon eine Notfall-Einsicht.");
  const bis = new Date(Date.now() + dauer * 60_000);
  const [e] = await db.insert(hqEinsicht).values({ kontoId: k.id, grund: g, akteur: a.id, akteurRolle: a.rolle, dauerMin: dauer, bis }).returning({ id: hqEinsicht.id });
  await protokollieren("warnung", "hq", `${wer(a)}: Notfall-Einsicht #${e.id} für Konto #${k.nummer} geöffnet, ${dauer} Minuten, bis ${bis.toISOString()}. Grund: ${g}`, null, { zielId: k.id });
  return { ok: true, einsichtId: String(e.id), bis: bis.toISOString(), adminPfad: `/admin/nutzer/${k.kurzId.toLowerCase()}` };
}

async function einsichtEnde(a: Akteur, kontoId: string): Promise<AktionAntwort> {
  nurRollen(a, "Owner");
  const k = await kontoHolen(kontoId);
  const beendet = await db
    .update(hqEinsicht)
    .set({ beendetAm: new Date() })
    .where(and(eq(hqEinsicht.kontoId, k.id), isNull(hqEinsicht.beendetAm), gt(hqEinsicht.bis, new Date())))
    .returning({ id: hqEinsicht.id });
  await protokollieren("warnung", "hq", `${wer(a)}: Notfall-Einsicht für Konto #${k.nummer} beendet${beendet.length ? ` (#${beendet.map((b) => b.id).join(", #")})` : " (es lief keine mehr)"}`, null, { zielId: k.id });
  return { ok: true };
}

// ---------- Version 2 ----------

async function meldungEntscheidenAktion(a: Akteur, roh: unknown): Promise<AktionAntwortV2> {
  const e = meldungEntscheidenEingabeSchema.parse(roh);
  const id = Number(e.meldungId);
  const m = Number.isInteger(id) ? await meldungZuId(id) : null;
  if (!m) throw new HqFehler(404, "meldung_unbekannt", "Diese Meldung gibt es nicht.");
  const kontakt = m.art !== "seite";
  let was = "";
  // freigeben: bleibt so („abgelehnt“); ausblenden/löschen: unsichtbar bzw. entfernt; verwarnen: erledigt; an_admin: bleibt offen
  let status: "ausgeblendet" | "erledigt" | "abgelehnt" | null = null;
  if (e.entscheidung === "freigeben") status = "abgelehnt";
  else if (e.entscheidung === "verwarnen") status = "erledigt";
  else if (e.entscheidung === "ausblenden" || e.entscheidung === "loeschen") {
    status = "ausgeblendet";
    if (kontakt) was = (await meldungInhaltEntfernen(m)) || `${m.art} als entfernt vermerkt`;
    else {
      const art = await meldungInhaltAusblenden(m);
      was = art === "seite" ? `Seite #${m.seiteId} ausgeblendet` : `Thema ${m.themaId} ausgeblendet`;
    }
  }
  if (status) await meldungEntscheiden(id, status, e.antwort ?? e.grund ?? "", null);
  await protokollieren(
    status === "ausgeblendet" ? "warnung" : "info",
    "hq",
    `${wer(a)}: Meldung M-${id}: ${e.entscheidung}${e.grund ? `. Grund: ${e.grund}` : ""}${was ? ` (${was})` : ""}`,
    null,
    await klassenBezug(m.klasseId, m.userId),
  );
  return { ok: true };
}

async function schulZugangVerlaengern(a: Akteur, roh: unknown): Promise<AktionAntwortV2> {
  const e = schulZugangVerlaengernEingabeSchema.parse(roh);
  if (e.lizenzBis > LIZENZ_HOECHSTENS) throw new HqFehler(422, "datum_zu_spaet", `Höchstens bis ${LIZENZ_HOECHSTENS}.`);
  const r = await db.execute<{ id: number; bis: string | null }>(sql`
    select id, to_char(bis at time zone 'Europe/Vienna', 'YYYY-MM-DD') as bis from plan_zuweisung
    where ziel_art = 'schule' and ziel_id = ${e.schuleId} order by bis desc nulls first, id desc`);
  const z = r.rows[0];
  if (!z) throw new HqFehler(409, "keine_lizenz", "Diese Schule hat keine Lizenz in Prepped.");
  if (z.bis === null) throw new HqFehler(409, "lizenz_ohne_ende", "Die Lizenz dieser Schule läuft ohne Ende.");
  if (e.lizenzBis <= z.bis) throw new HqFehler(409, "datum_nicht_spaeter", "Das neue Datum liegt nicht nach dem bisherigen Ende.");
  // Ende des gewählten Tages, Wiener Zeit
  await db.execute(sql`update plan_zuweisung set bis = (${e.lizenzBis}::date + time '23:59:59') at time zone 'Europe/Vienna' where id = ${z.id}`);
  plaeneCacheLeeren();
  const sid = Number(e.schuleId);
  await protokollieren("warnung", "hq", `${wer(a)}: Lizenz der Schule ${e.schuleId} von ${z.bis} bis ${e.lizenzBis} verlängert${e.grund ? `. Grund: ${e.grund}` : ""}`, null, { schuleId: Number.isInteger(sid) ? sid : null });
  return { ok: true, lizenzBis: e.lizenzBis };
}

/** „Wunsch ist live“: Wunsch auf erledigt, Hinweis im Postfach der Person und aller, die „Ich auch“ gedrückt haben. Zurück kommt nur die Anzahl. */
async function wunschLive(a: Akteur, roh: unknown): Promise<AktionAntwortV2> {
  const e = wunschLiveEingabeSchema.parse(roh);
  const id = Number(e.wunschId);
  const [w] = Number.isInteger(id) ? await db.select({ id: wunsch.id, status: wunsch.status, userId: wunsch.userId }).from(wunsch).where(eq(wunsch.id, id)) : [];
  if (!w) throw new HqFehler(404, "wunsch_unbekannt", "Diesen Wunsch gibt es nicht.");
  if (w.status === "erledigt") throw new HqFehler(409, "schon_erledigt", "Dieser Wunsch ist schon als umgesetzt markiert.");
  const n = await db.execute<{ n: string }>(sql`
    select count(*)::text as n from (select user_id from wunsch_stimme where wunsch_id = ${w.id} union select ${w.userId}::text where ${w.userId}::text is not null) x`);
  await db.update(wunsch).set({ status: "erledigt", erledigtAm: new Date(), antwort: e.text }).where(eq(wunsch.id, w.id));
  await protokollieren("info", "hq", `${wer(a)}: Wunsch #${w.id} als umgesetzt markiert, Hinweis an ${Number(n.rows[0]?.n ?? 0)} Konten`, null);
  return { ok: true, empfaenger: Number(n.rows[0]?.n ?? 0) };
}

/**
 * Umfragen: Prepped hat feste Stellen für Mini-Fragen (lib/umfragen-stellen.ts), keine frei angelegten Umfragen (Abbildung: lib/hq/umfragen.ts).
 * umfrage-anlegen: Die Regeln des Vertrags prüft Prepped selbst (Verstoß = 422). Frei Anlegen geht nicht: Nur wenn Name oder erste
 * Frage genau einer festen Stelle entsprechen (und die Zielgruppe passt, nur diese eine Frage), wird diese Stelle aktiviert
 * („aktiv“) bzw. nichts getan („entwurf“). Auslöser, Anteil und Laufzeit sind in Prepped fest und werden nicht verändert.
 * Alles andere: 422 mit klarem Satz. Es wird nie eine Stelle oder Frage erfunden.
 */
async function umfrageAnlegen(a: Akteur, roh: unknown): Promise<AktionAntwortV2> {
  const p = umfrageEingabeSchema.safeParse(roh);
  if (!p.success) throw new HqFehler(422, "umfrage_regeln", `Die Umfrage verstößt gegen die Regeln: ${p.error.issues[0]?.message ?? "ungültig"}`);
  const e = p.data;
  const stelle = e.fragen.length === 1 ? stelleZuText(e.name, e.fragen[0].text) : null;
  if (!stelle)
    throw new HqFehler(422, "umfrage_frei_nicht_moeglich", "Prepped kann keine freien Umfragen anlegen, nur die festen Fragen der App ein- oder ausschalten. Name oder Frage müssen genau einer festen Stelle entsprechen, mit nur dieser einen Frage.");
  const info = stelleInfo(stelle);
  if (zielgruppeVon(info) !== e.zielgruppe) throw new HqFehler(422, "zielgruppe_passt_nicht", `Die Stelle „${info.name}“ richtet sich an eine andere Zielgruppe (${zielgruppeVon(info)}).`);
  if (e.status === "aktiv") {
    if ((await schalterStufe("umfragen")) === "aus") throw new HqFehler(409, "schalter_aus", "Die Funktion „Aktives Feedback“ ist in Prepped ausgeschaltet (Admin → Schalter).");
    const geaendert = await stelleSchalten(stelle, true);
    if (geaendert) await protokollieren("info", "schalter", `${wer(a)}: Umfrage-Stelle „${info.name}“ eingeschaltet (umfrage-anlegen)`, null);
  }
  return { ok: true, umfrageId: stelle };
}

async function umfrageStatus(a: Akteur, roh: unknown): Promise<AktionAntwortV2> {
  const e = umfrageStatusEingabeSchema.parse(roh);
  if (!istUmfrageStelle(e.umfrageId)) throw new HqFehler(404, "umfrage_unbekannt", "Diese Umfrage gibt es nicht.");
  const info = stelleInfo(e.umfrageId);
  // „aktiv“ = Stelle an; „pausiert“ und „beendet“ = Stelle aus (Prepped kennt keinen Unterschied; beim Lesen steht dann „pausiert“)
  const an = e.status === "aktiv";
  const geaendert = await stelleSchalten(e.umfrageId, an);
  if (geaendert) await protokollieren("info", "schalter", `${wer(a)}: Umfrage-Stelle „${info.name}“ ${an ? "eingeschaltet" : "abgeschaltet"} (umfrage-status ${e.status})`, null);
  return { ok: true };
}

// ---------- Verteiler mit Schutz gegen Doppelausführung ----------

export async function aktionAusfuehren(name: string, body: unknown, a: Akteur): Promise<{ status: number; daten: AktionAntwort | AktionAntwortV2 }> {
  const bekannt = [...AKTIONEN, ...AKTIONEN_V2] as readonly string[];
  if (!bekannt.includes(name)) throw new HqFehler(404, "aktion_unbekannt", "Diese Aktion gibt es nicht.");

  // gleiche Anfrage-ID = gleiche Antwort, nichts doppelt ausführen
  const [schon] = await db.execute<{ aktion: string; status: number; antwort: unknown }>(sql`select aktion, status, antwort from hq_aktion_anfrage where anfrage = ${a.anfrage}`).then((r) => r.rows);
  if (schon) {
    if (schon.aktion !== name) throw new HqFehler(409, "anfrage_doppelt", "Diese Anfrage-ID gehört zu einer anderen Aktion.");
    return { status: schon.status, daten: schon.antwort as AktionAntwort };
  }

  const v1 = (AKTIONEN as readonly string[]).includes(name);
  let daten: AktionAntwort | AktionAntwortV2;
  if (v1) {
    const e = aktionEingabeSchema.safeParse(body);
    if (!e.success) throw new HqFehler(422, "eingabe_ungueltig", e.error.issues[0]?.message ?? "Die Eingabe passt nicht.");
    const { kontoId, grund, tutorLimitTag, dauerMin } = e.data;
    daten =
      name === "passwort-link" ? await passwortLink(a, kontoId)
      : name === "sperren" ? await sperren(a, kontoId, grund)
      : name === "entsperren" ? await entsperren(a, kontoId, grund)
      : name === "tutor-limit" ? await tutorLimit(a, kontoId, tutorLimitTag)
      : name === "notfall-einsicht-start" ? await einsichtStart(a, kontoId, grund, dauerMin)
      : await einsichtEnde(a, kontoId);
  } else {
    try {
      daten =
        name === "meldung-entscheiden" ? await meldungEntscheidenAktion(a, body)
        : name === "schul-zugang-verlaengern" ? await schulZugangVerlaengern(a, body)
        : name === "wunsch-live" ? await wunschLive(a, body)
        : name === "umfrage-anlegen" ? await umfrageAnlegen(a, body)
        : await umfrageStatus(a, body);
    } catch (f) {
      // Schema-Fehler (zod) der V2-Eingaben als 422 mit deutschem Satz
      if (f instanceof Error && f.name === "ZodError") throw new HqFehler(422, "eingabe_ungueltig", (f as unknown as { issues: { message: string }[] }).issues[0]?.message ?? "Die Eingabe passt nicht.");
      throw f;
    }
  }
  await db.execute(sql`insert into hq_aktion_anfrage (anfrage, aktion, status, antwort) values (${a.anfrage}, ${name}, 200, ${JSON.stringify(daten)}::jsonb) on conflict (anfrage) do nothing`);
  return { status: 200, daten };
}
