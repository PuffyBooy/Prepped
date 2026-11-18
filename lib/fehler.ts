/**
 * Fehler im Betrieb: Nutzer sehen nur eine allgemeine Meldung mit Fehler-Nummer, die vollen Details (Stacktrace,
 * Datenbank-Meldung, Pfade) landen nur im Server-Log (docker compose logs app). Mit der Nummer findet man den Eintrag.
 *
 * Meldungen, die ausdrücklich für Nutzer gedacht sind („Dieser Kurs gehört nicht zu dir.“), werfen wir als
 * NutzerFehler – nur deren Text wird angezeigt. Alles andere (z. B. ein Fehler aus PostgreSQL mit Tabellen- und
 * Spaltennamen) gilt als intern.
 */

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
  return `${standard} (Fehler-Nr. ${nr})`;
}
