/**
 * Fehler im Betrieb: Nutzer sehen nur eine allgemeine Meldung mit Fehler-Nummer, die vollen Details (Stacktrace,
 * Datenbank-Meldung, Pfade) landen nur im Server-Log (docker compose logs app). Mit der Nummer findet man den Eintrag.
 *
 * Zusätzlich steht jeder Fehler mit Nummer und kurzer Meldung im Admin-Protokoll (Admin → Protokoll, Stufe „Fehler“) –
 * so findet der Admin ihn ohne Kommandozeile. Werte aus Datenbank-Abfragen (z. B. Namen) werden dort ausgeblendet.
 *
 * Meldungen, die ausdrücklich für Nutzer gedacht sind („Dieser Kurs gehört nicht zu dir.“), werfen wir als
 * NutzerFehler – nur deren Text wird angezeigt. Alles andere (z. B. ein Fehler aus PostgreSQL mit Tabellen- und
 * Spaltennamen) gilt als intern.
 */

import { protokollieren } from "@/lib/protokoll";

/** Fehler, dessen Text für Nutzer bestimmt ist und angezeigt werden darf. */
export class NutzerFehler extends Error {
  constructor(text: string) {
    super(text);
    this.name = "NutzerFehler";
  }
}

/** Kurze Fehler-Nummer zum Wiederfinden im Log (z. B. „K7Q2PX“). */
function fehlerNummer() {
  const zeichen = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const b = new Uint8Array(6);
  crypto.getRandomValues(b);
  return [...b].map((x) => zeichen[x % zeichen.length]).join("");
}

/**
 * Text für die Antwort an den Browser. NutzerFehler → ihr Text. Sonst: ganzer Fehler ins Server-Log, zurück nur
 * „<standard> (Fehler-Nr. …)“.
 */
export function fehlerText(e: unknown, ort: string, standard = "Das hat nicht geklappt. Bitte versuch es nochmal."): string {
  if (e instanceof NutzerFehler) return e.message;
  const nr = fehlerNummer();
  console.error(`[fehler ${nr}] ${ort}:`, e);
  fehlerProtokollieren(nr, ort, e);
  return `${standard} (Fehler-Nr. ${nr})`;
}

/** Meldung für das Admin-Protokoll: Art, Text und Ursache, ohne Stacktrace und ohne Werte aus SQL-Abfragen */
export function fehlerKurz(e: unknown): string {
  const ohneWerte = (t: string) => t.replace(/\nparams:[\s\S]*$/, " (Werte ausgeblendet)").replace(/\s+/g, " ").trim();
  if (!(e instanceof Error)) return ohneWerte(String(e)).slice(0, 700);
  let text = `${e.name}: ${ohneWerte(e.message)}`;
  const ursache = (e as { cause?: unknown }).cause;
  if (ursache instanceof Error) text += ` – Ursache: ${ohneWerte(ursache.message)}`;
  return text.slice(0, 700);
}

/**
 * Fehler mit Nummer ins Admin-Protokoll (stört nie die eigentliche Antwort). `melden: false`, wenn der Fehler schon auf
 * anderem Weg an den Fehler-Sammler geht (instrumentation.ts → onRequestError über das Sentry-SDK).
 */
export function fehlerProtokollieren(nr: string, ort: string, e: unknown, melden = true) {
  void protokollieren("fehler", "system", `Fehler-Nr. ${nr} · ${ort.slice(0, 160)} · ${fehlerKurz(e)}`).catch(() => {});
  if (!melden) return;
  // und an den Fehler-Sammler (Sentry/GlitchTip), falls eingetragen
  void import("@/lib/fehler-sammler")
    .then(({ fehlerMelden, meldungAusFehler }) => fehlerMelden(meldungAusFehler(e, { ort, nummer: nr }), e))
    .catch(() => {});
}
