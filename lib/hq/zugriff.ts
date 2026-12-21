import "server-only";
import { z } from "zod";
import { nichtGefunden, vomServer } from "@/lib/intern";
import { protokollieren } from "@/lib/protokoll";
import { bremse } from "@/lib/versuchsbremse";
import { aktionAusfuehren, HqFehler } from "./aktionen";
import { datenschutzAnfragen } from "./datenschutz";
import { kontenLesen, kontoLesen } from "./lesen-konten";
import { kennzahlen, kiKosten, serverStatus } from "./lesen-zahlen";
import { meldungen, schulAnfragen, schulZugaenge, wuensche } from "./lesen-weitere";
import { umfragenLesen } from "./umfragen";
import { schluesselAusKopf, schluesselPruefen } from "./schluessel";
import {
  aktionAntwortSchema, aktionAntwortV2Schema, AKTIONEN, AKTIONEN_V2, datenschutzSchema, kennzahlenSchema, kiKostenSchema, kontenSchema, kontoDetailSchema, KOPF, meldungenSchema,
  nutzungBereinigen, schulAnfragenSchema, schulZugaengeSchema, serverSchema, umfragenSchema, wuenscheSchema, ZEITRAEUME, type Zeitraum,
} from "./vertrag";

/**
 * Eingang der HQ-Schnittstelle (Route app/api/intern/hq/[...pfad]). Reihenfolge, immer gleich:
 *  1. Nur vom Server selbst (wie alle /api/intern/*: der Eingang sperrt es von außen, hier zusätzlich kein öffentlicher Absender) → sonst 404
 *  2. Schlüssel aus `Authorization: Bearer …` gegen die Hashes in hq_schluessel (zeitkonstant, gesperrt = ungültig)
 *     → ohne/falsch/gesperrt: 401, Eintrag im Prepped-Protokoll OHNE Daten (nur Pfad und Methode), nie ein Hinweis, WARUM
 *  3. Kopfzeilen `x-hq-vertrag` (1 oder 2), Akteur, Rolle, Anfrage-ID
 *  4. Handler, Antwort durch das Schema des Vertrags geschickt (Unbekanntes wird entfernt, Falsches ergibt 500)
 *  5. Jeder Zugriff steht im Protokoll (Bereich „HQ-Schnittstelle“): Pfad, Akteur, Rolle, Ergebnis. Nie Query, Body oder Schlüssel.
 * docs/hq-schnittstelle.md. In proxy.ts ausgenommen (kein Login-Cookie, keine IP-Bremse: alle Aufrufe kommen vom HQ-Server).
 */

type Fehler = { fehler: { code: string; text: string } };
const KEIN_CACHE = { "cache-control": "no-store" };
const antwort = (status: number, body: unknown) => Response.json(body, { status, headers: KEIN_CACHE });
const fehler = (status: number, code: string, text: string) => antwort(status, { fehler: { code, text } } satisfies Fehler);

/** Nur druckbare Zeichen, begrenzt: Kopfzeilen kommen von außen und landen im Protokoll */
const sauber = (w: string | null, max: number) => (w ?? "").replace(/[^\p{L}\p{N} ._:@#-]/gu, "").trim().slice(0, max);
function rolleLesen(w: string | null) {
  try {
    return sauber(decodeURIComponent(w ?? ""), 40);
  } catch {
    return "";
  }
}

const GET_ROUTEN = {
  kennzahlen: { ab: 1, schema: kennzahlenSchema },
  "ki-kosten": { ab: 1, schema: kiKostenSchema },
  server: { ab: 1, schema: serverSchema },
  konten: { ab: 1, schema: kontenSchema },
  "datenschutz-anfragen": { ab: 1, schema: datenschutzSchema },
  meldungen: { ab: 2, schema: meldungenSchema },
  "schul-anfragen": { ab: 2, schema: schulAnfragenSchema },
  "schul-zugaenge": { ab: 2, schema: schulZugaengeSchema },
  wuensche: { ab: 2, schema: wuenscheSchema },
  umfragen: { ab: 2, schema: umfragenSchema },
} as const;

export async function hqBehandeln(anfrage: Request, pfad: string[], methode: "GET" | "POST"): Promise<Response> {
  // 1. nur vom Server selbst; kein Hinweis, dass es die Adresse gibt
  if (!vomServer(anfrage.headers)) return nichtGefunden();
  const kurz = `/${pfad.map((p) => p.slice(0, 60)).join("/").slice(0, 120)}`;

  // 2. Schlüssel
  const schluessel = await schluesselPruefen(schluesselAusKopf(anfrage.headers.get(KOPF.autorisierung)));
  if (!schluessel) {
    if (bremse("hqFalsch", "alle")) return fehler(429, "zu_viele_versuche", "Zu viele Anfragen mit falschem Schlüssel. Bitte später nochmal.");
    await protokollieren("warnung", "hq", `HQ-Zugriff abgewiesen: kein gültiger Schlüssel (${methode} ${kurz})`);
    return fehler(401, "nicht_autorisiert", "Der Schlüssel fehlt oder gilt nicht.");
  }

  // 3. Kopfzeilen
  const vertrag = Number(anfrage.headers.get(KOPF.vertrag));
  const akteur = sauber(anfrage.headers.get(KOPF.akteur), 80) || "unbekannt";
  const rolle = rolleLesen(anfrage.headers.get(KOPF.akteurRolle));
  const anfrageId = sauber(anfrage.headers.get(KOPF.anfrage), 80);
  const log = (status: number) => protokollieren("info", "hq", `HQ-Zugriff ${methode} ${kurz} · ${akteur}${rolle ? ` (${rolle})` : ""} · Schlüssel „${schluessel.name}“ · ${status}`);
  if (vertrag !== 1 && vertrag !== 2) {
    await log(400);
    return fehler(400, "vertrag_unbekannt", "Die Vertragsversion (x-hq-vertrag) muss 1 oder 2 sein.");
  }

  try {
    let status = 200;
    let daten: unknown;

    if (methode === "GET") {
      const [erste, zweite, ...rest] = pfad;
      const url = new URL(anfrage.url);
      if (erste === "konten" && zweite && rest.length === 0) {
        const k = await kontoLesen(decodeURIComponent(zweite));
        if (!k) throw new HqFehler(404, "konto_unbekannt", "Dieses Konto gibt es nicht.");
        // Datenschutz zusätzlich hier: unter 14 nie Nutzungszahlen, egal was der Handler liefert
        daten = nutzungBereinigen(kontoDetailSchema.parse(k));
      } else if (pfad.length === 1 && erste in GET_ROUTEN) {
        const r = GET_ROUTEN[erste as keyof typeof GET_ROUTEN];
        if (vertrag < r.ab) throw new HqFehler(404, "nicht_gefunden", `Diese Adresse gibt es erst ab Vertrag ${r.ab}.`);
        let roh: unknown;
        if (erste === "kennzahlen") {
          const t = Number(url.searchParams.get("tage") ?? 30);
          if (!(ZEITRAEUME as readonly number[]).includes(t)) throw new HqFehler(422, "eingabe_ungueltig", "tage muss 7, 30, 90 oder 365 sein.");
          roh = await kennzahlen(t as Zeitraum);
        } else if (erste === "ki-kosten") roh = await kiKosten();
        else if (erste === "server") roh = await serverStatus();
        else if (erste === "konten") {
          const q = (n: string) => url.searchParams.get(n) ?? undefined;
          roh = await kontenLesen({ suche: q("suche"), rolle: q("rolle"), alter: q("alter"), status: q("status"), schulform: q("schulform"), sortierung: q("sortierung"), seite: Number(q("seite") ?? 1) });
        } else if (erste === "datenschutz-anfragen") roh = await datenschutzAnfragen();
        else if (erste === "meldungen") roh = await meldungen({ status: url.searchParams.get("status") ?? undefined, nurVorpruefung: url.searchParams.get("nurVorpruefung") === "true" });
        else if (erste === "schul-anfragen") roh = await schulAnfragen();
        else if (erste === "schul-zugaenge") roh = await schulZugaenge();
        else if (erste === "wuensche") roh = await wuensche();
        else roh = await umfragenLesen();
        // durch das Schema des Vertrags: Unbekanntes wird entfernt, Falsches wirft (→ 500, nie falsche Daten ans HQ)
        daten = (r.schema as z.ZodType).parse(roh);
      } else throw new HqFehler(404, "nicht_gefunden", "Diese Adresse gibt es nicht.");
    } else {
      // POST /aktionen/{name}
      if (pfad.length !== 2 || pfad[0] !== "aktionen") throw new HqFehler(404, "nicht_gefunden", "Diese Adresse gibt es nicht.");
      const name = pfad[1];
      if ((AKTIONEN_V2 as readonly string[]).includes(name) && vertrag < 2) throw new HqFehler(404, "nicht_gefunden", "Diese Aktion gibt es erst ab Vertrag 2.");
      if (!anfrageId) throw new HqFehler(400, "anfrage_fehlt", "Die Kopfzeile x-hq-anfrage fehlt.");
      if (akteur === "unbekannt") throw new HqFehler(400, "akteur_fehlt", "Die Kopfzeile x-hq-akteur fehlt.");
      let body: unknown;
      try {
        body = await anfrage.json();
      } catch {
        throw new HqFehler(400, "eingabe_ungueltig", "Der Body ist kein gültiges JSON.");
      }
      const r = await aktionAusfuehren(name, body, { id: akteur, rolle, anfrage: anfrageId, schluesselName: schluessel.name });
      status = r.status;
      daten = (AKTIONEN as readonly string[]).includes(name) ? aktionAntwortSchema.parse(r.daten) : aktionAntwortV2Schema.parse(r.daten);
    }

    await log(status);
    return antwort(status, { stand: new Date().toISOString(), daten });
  } catch (e) {
    if (e instanceof HqFehler) {
      await log(e.status);
      return fehler(e.status, e.code, e.message);
    }
    // Ein Fehler in Prepped: nie Einzelheiten ans HQ, aber ins Protokoll (ohne Daten)
    console.error("[hq]", e);
    await protokollieren("fehler", "hq", `HQ-Zugriff ${methode} ${kurz} · ${akteur}: interner Fehler (${e instanceof Error ? e.name : "Fehler"})`);
    return fehler(500, "interner_fehler", "In Prepped ist etwas schiefgelaufen. Bitte später nochmal.");
  }
}
