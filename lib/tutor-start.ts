/** Frage von der Startseite, die auf der Tutor-Seite gleich abgeschickt wird (sessionStorage, nur in diesem Tab) */
export const START_FRAGE = "prepped-tutor-startfrage";

/** Schnellstart-Fragen (Tutor-Begrüßung und Startseite „Heute“). */
export const UEBUNGSFRAGEN = "Stell mir bitte 5 Übungsfragen zu diesem Thema, von leicht bis schwer, ohne die Lösungen. Ich antworte dann und du korrigierst.";
export const UEBUNGSFRAGEN_ALLGEMEIN = "Stell mir bitte 5 Übungsfragen zum Stoff meiner nächsten Prüfung, von leicht bis schwer, ohne die Lösungen. Ich antworte dann und du korrigierst.";
export const ERKLAER_PLAN = "Was kommt bei meiner nächsten Prüfung dran, und womit sollte ich heute anfangen?";
export const MUENDLICH =
  "Prüf mich bitte mündlich zu diesem Thema, wie bei einer mündlichen Prüfung (Stundenwiederholung): Stell mir immer nur eine Frage, warte auf meine Antwort, gib kurz Rückmeldung (was gut war, was fehlt) und stell dann die nächste, etwas schwierigere Frage. Nach 5 Fragen sag mir, wie es gelaufen ist und was ich noch wiederholen sollte.";
export const MUENDLICH_ALLGEMEIN = MUENDLICH.replace("zu diesem Thema", "zum Stoff meiner nächsten Prüfung");

/**
 * „Erklär's mir“: Die Schülerin erklärt, die KI spielt eine Mitschülerin, die das Thema noch nicht kann, und fragt nach.
 * Die erste Nachricht beginnt immer mit ERKLAER_ANFANG – daran erkennt der Tutor (lib/tutor.ts) die Rolle, auch wenn
 * das Gespräch später weitergeführt wird. ERKLAER_ENDE beendet das Rollenspiel und holt die Rückmeldung.
 */
export const ERKLAER_ANFANG = "🗣️ Erklär's mir:";
export const ERKLAER_ENDE = "🗣️ Fertig – wie gut war meine Erklärung?";

export function erklaerStart(thema: string) {
  return `${ERKLAER_ANFANG} Ich erkläre dir jetzt das Thema „${thema}“. Du bist meine Mitschülerin und kennst dich damit noch nicht aus.`;
}

/** Läuft in diesem Gespräch gerade „Erklär's mir“ (gestartet und noch nicht beendet)? */
export function erklaerLaeuft(texte: string[]) {
  const start = texte.findLastIndex((t) => t.startsWith(ERKLAER_ANFANG));
  return start >= 0 && !texte.slice(start).some((t) => t === ERKLAER_ENDE);
}

/**
 * „Mündlich prüfen“ mit Stimme: dieselbe Bitte plus STIMME_ZUSATZ. Daran erkennt der Tutor-Chat (auch beim Weiterführen),
 * dass die Fragen groß angezeigt und vorgelesen werden. Jede Antwort zählt als 1 Tutor-Frage, wie getippt.
 */
export const STIMME_ZUSATZ =
  " Ich antworte mit Stimme (die Frage wird mir vorgelesen, meine Antwort wird abgeschrieben – kleine Hör- und Tippfehler darin bitte übersehen). Stell jede Frage als eigenen, letzten Absatz: kurz, gut vorlesbar, Formeln möglichst in Worten.";
export const MUENDLICH_STIMME = MUENDLICH + STIMME_ZUSATZ;
export const MUENDLICH_STIMME_ALLGEMEIN = MUENDLICH_ALLGEMEIN + STIMME_ZUSATZ;
/** Fragen bei „Mündlich prüfen“ */
export const MUENDLICH_FRAGEN = 5;


/**
 * Läuft „Mündlich prüfen“ mit Stimme? Dann: die wievielte Frage gerade dran ist (1 …). Nach der 5. Antwort (oder wenn
 * danach etwas anderes gefragt wurde) null. texte = Nachrichten der Person in Reihenfolge.
 */
export function muendlichStimmeStand(texte: string[]): { frage: number } | null {
  const start = texte.findLastIndex((t) => t === MUENDLICH_STIMME || t === MUENDLICH_STIMME_ALLGEMEIN);
  if (start < 0) return null;
  const antworten = texte.length - start - 1;
  if (antworten >= MUENDLICH_FRAGEN) return null;
  return { frage: antworten + 1 };
}

/**
 * Die Frage am Ende einer Tutor-Antwort: der letzte Absatz mit „?“ (unter den letzten beiden), und was davor steht
 * (Rückmeldung zur vorigen Antwort). Ohne Frage null.
 */
export function frageAmEnde(text: string): { vorher: string; frage: string } | null {
  const absaetze = text
    .replace(/\[\[[\s\S]*?\]\]/g, "")
    .trim()
    .split(/\n\s*\n/)
    .map((a) => a.trim())
    .filter(Boolean);
  for (let i = absaetze.length - 1; i >= Math.max(0, absaetze.length - 2); i--) {
    if (absaetze[i].includes("?")) {
      const frage = absaetze
        .slice(i)
        .join("\n\n")
        .replace(/^#+\s*/, "")
        .trim();
      return { vorher: absaetze.slice(0, i).join("\n\n"), frage };
    }
  }
  return null;
}

/**
 * Seitenchat (schwebender Tutor auf Fach-Übersicht, Übungen, Lernseite): Frage von einem Knopf der Seite (z. B. „Erklär's mir“)
 * direkt dort stellen statt auf die große Tutor-Seite zu wechseln. Der Tutor (components/Tutor.tsx) hört auf das Ereignis und
 * setzt `angenommen`, wenn er die Frage übernimmt (passendes Fach, gerade frei). Ohne Seitenchat bleibt `angenommen` false.
 */
export const SEITENCHAT_FRAGE = "prepped-tutor-frage";
export type SeitenchatFrage = { text: string; fach: string | null; neu: boolean; angenommen: boolean };

/** Frage an den Seitenchat schicken (neu = als neues Gespräch). true: ein Seitenchat hat sie übernommen. */
export function anSeitenchat(text: string, { fach = null, neu = true }: { fach?: string | null; neu?: boolean } = {}): boolean {
  const detail: SeitenchatFrage = { text, fach, neu, angenommen: false };
  window.dispatchEvent(new CustomEvent<SeitenchatFrage>(SEITENCHAT_FRAGE, { detail }));
  return detail.angenommen;
}
