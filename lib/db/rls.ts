import "server-only";
import { AsyncLocalStorage } from "node:async_hooks";

/**
 * Row-Level-Security (Regeln: drizzle/0023_rls_persoenlich.sql).
 *
 * Die App verbindet sich als Besitzer der Tabellen; der ist von RLS ausgenommen. Darum entscheidet lib/db/index.ts
 * für jede Abfrage auf eine der persönlichen Tabellen, als WER sie läuft:
 *   - angemeldete Person  → Rolle prepped_nutzer mit app.user_id/app.rolle → sieht und ändert nur, was die Regeln erlauben
 *   - Anfrage ohne Anmeldung → Rolle prepped_nutzer OHNE Person → sieht nichts, darf nichts anlegen
 *   - System (Zeitplan, Aufräumen, Erinnerungen, Kalender-Token nachschlagen, Demo anlegen; Code ohne Anfrage)
 *     → als Besitzer. Das muss im Code ausdrücklich mit alsSystem() gesagt werden.
 */

/** Diese Tabellen haben RLS (Regeln: drizzle/0023_rls_persoenlich.sql, 0026_uebungen.sql, 0033_lernhilfen.sql, 0046_schulen.sql, 0059_probeschularbeit.sql, 0073_lernen_tiefer.sql, 0076_interaktiv_ausbau.sql, 0077_gemeinsam_lernen.sql, 0083_unklar_markierung.sql). Kommt eine davon in einer Abfrage vor, läuft sie mit Rolle und Person. */
export const RLS_TABELLEN = [
  "tutor_chat",
  "tutor_nachricht",
  "tutor_frage",
  "tutor_freischaltung",
  "ki_einwilligung",
  "kalender_token",
  "mail_abmeldung",
  "seitenaufruf",
  "erinnerung_versand",
  "ki_nutzung",
  "ki_auftrag",
  "stoff_bau",
  "stoff_vorschlag",
  "abgabe",
  "abgabe_datei",
  "abgabe_frage",
  "abgabe_kommentar",
  "mitschrift",
  "uebungsset",
  "uebungs_versuch",
  "fehlerheft",
  "schreibversuch",
  "schul_mitglied",
  // Etappe 14 (drizzle/0059_probeschularbeit.sql)
  "probeschularbeit",
  "notenrechner",
  "lern_tag",
  "dranbleiben",
  // Lernen tiefer (drizzle/0073_lernen_tiefer.sql)
  "erklaer_versuch",
  // Ausbau interaktiv, Teil „lehrer“ (drizzle/0076_interaktiv_ausbau.sql): Antworten je Aufgabe
  "aufgabe_antwort",
  // Gemeinsam lernen (drizzle/0077_gemeinsam_lernen.sql): Lernräume, wer drin ist, Antworten, eigene Duell-Ergebnisse
  "lernraum",
  "lernraum_mitglied",
  "lernraum_antwort",
  "lernraum_ergebnis",
  // „Unklar?“ markieren (drizzle/0083_unklar_markierung.sql): eigene Markierungen
  "unklar_markierung",
] as const;

const MUSTER = new RegExp(`\\b(${RLS_TABELLEN.join("|")})\\b`);
export const betrifftRls = (text: string) => MUSTER.test(text);

export type RlsKontext = { art: "system" } | { art: "nutzer"; id: string | null; rolle: string };

/**
 * Der Speicher hängt an globalThis: Next.js lädt diese Datei je nach Bündel (Seite, Server-Aktion, Route) mehrmals.
 * Mit einem Speicher je Kopie lief alsSystem() aus einer anderen Kopie ins Leere und lib/db/index.ts fragte dann doch
 * als Person (gefunden beim Teil „lehrer“: die Stolperstellen sahen keine Antworten). Darum ein Speicher für alle Kopien.
 */
const ablage = globalThis as { __preppedRlsSpeicher?: AsyncLocalStorage<RlsKontext> };
const speicher = (ablage.__preppedRlsSpeicher ??= new AsyncLocalStorage<RlsKontext>());

/** Arbeit des Systems (nicht einer Person): läuft als Besitzer, ohne RLS. Nur für Jobs und Token-Nachschlagen. */
export function alsSystem<T>(fn: () => Promise<T>): Promise<T> {
  return speicher.run({ art: "system" }, fn);
}

/** Arbeit im Namen einer bestimmten Person, auch ohne Login-Cookie (z. B. Kalender-Abo über den Token). */
export function alsNutzer<T>(n: { id: string; rolle: string }, fn: () => Promise<T>): Promise<T> {
  return speicher.run({ art: "nutzer", id: n.id, rolle: n.rolle }, fn);
}

// pro Anfrage nur einmal nachschauen (headers() liefert innerhalb einer Anfrage dasselbe Objekt)
const proAnfrage = new WeakMap<object, Promise<RlsKontext>>();

/** Wer stellt gerade die Abfrage? */
export async function rlsKontext(): Promise<RlsKontext> {
  const fest = speicher.getStore();
  if (fest) return fest;
  let h: object;
  try {
    const { headers } = await import("next/headers");
    h = await headers();
  } catch (e) {
    // interne Next.js-Signale (z. B. „diese Seite ist dynamisch“) nicht verschlucken
    const { unstable_rethrow } = await import("next/navigation");
    unstable_rethrow(e);
    // keine Anfrage (Takt, after() einer Seite, Skript): System
    return { art: "system" };
  }
  let k = proAnfrage.get(h);
  if (!k) {
    k = (async (): Promise<RlsKontext> => {
      const { nutzerLesen } = await import("@/lib/session");
      const n = await nutzerLesen();
      return n ? { art: "nutzer", id: n.id, rolle: n.rolle } : { art: "nutzer", id: null, rolle: "" };
    })();
    proAnfrage.set(h, k);
  }
  return k;
}

const ID = /^[A-Za-z0-9_-]{1,128}$/;
const ROLLEN = new Set(["admin", "lehrkraft", "mitglied", ""]);

/**
 * Wechselt in einer Transaktion auf die eingeschränkte Rolle und setzt Person und Rolle – als PARAMETRISIERTE Abfrage
 * (Werte als $1/$2, nie in den SQL-Text eingesetzt). set_config(…, true) wirkt wie SET LOCAL, auch für „role“.
 * Die Prüfung der Werte bleibt zusätzlich bestehen.
 */
export function rlsBefehle(k: Extract<RlsKontext, { art: "nutzer" }>): { text: string; values: string[] } {
  const id = k.id && ID.test(k.id) ? k.id : "";
  const rolle = id && ROLLEN.has(k.rolle) ? k.rolle : "";
  return {
    text: "select set_config('role', 'prepped_nutzer', true), set_config('app.user_id', $1, true), set_config('app.rolle', $2, true)",
    values: [id, rolle],
  };
}
