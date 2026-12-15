/**
 * „Ganzes Beispiel durchrechnen“ (Schalter ganzes_beispiel): gemeinsame Typen und Grenzen für Browser und Server,
 * ohne Datenbank. Server-Aktion: app/ganzes-beispiel-aktion.ts, Anzeige: components/ganzes-beispiel/GanzesBeispiel.tsx.
 *
 * Browser-Schnittstelle (z. B. für das Menü „Unklar?“ an einem Baustein):
 *   window.dispatchEvent(new CustomEvent(GANZES_BEISPIEL_EREIGNIS, { detail: { kontext } }))
 * oder kurz ganzesBeispielOeffnen(kontext). kontext = Text des Abschnitts (höchstens MAX_KONTEXT Zeichen).
 */

export const GANZES_BEISPIEL_EREIGNIS = "prepped-ganzes-beispiel";
/** Text des Abschnitts, zu dem das Beispiel passen soll */
export const MAX_KONTEXT = 1100;
/** Angabe des vorigen Beispiels („Anderes Beispiel“), damit nicht dasselbe kommt */
export const MAX_BISHER = 600;
export const MIN_SCHRITTE = 3;
export const MAX_SCHRITTE = 8;

export type BeispielSchritt = { tun: string; warum: string };
export type Beispiel = {
  titel: string;
  angabe: string;
  schritte: BeispielSchritt[];
  ergebnis: string;
  achtung: string;
  jetztDu: string;
};

/** Warum es nicht geklappt hat – die Anzeige wählt danach Text und Link (Tutor, Konto) */
export type BeispielFehlerArt = "aus" | "ansicht" | "einwilligung" | "eltern" | "key" | "schule" | "limit" | "bremse" | "seite" | "ki";

export type BeispielAntwort = { ok: true; beispiel: Beispiel } | { ok: false; art: BeispielFehlerArt; text?: string };

/** Abschnitt-Text fürs Ereignis bzw. die Aktion: Leerzeilen zusammen, gekürzt */
export function kontextKuerzen(text: string): string {
  const t = text.replace(/\n{3,}/g, "\n\n").trim();
  return t.length > MAX_KONTEXT ? `${t.slice(0, MAX_KONTEXT - 2)} …` : t;
}

/** Beispiel zu einem Abschnitt öffnen (die Komponente am Ende der Lernseite hört darauf; ohne sie passiert nichts) */
export function ganzesBeispielOeffnen(kontext: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(GANZES_BEISPIEL_EREIGNIS, { detail: { kontext: kontextKuerzen(kontext) } }));
}
