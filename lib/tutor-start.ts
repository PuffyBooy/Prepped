/** Frage von der Startseite, die auf der Tutor-Seite gleich abgeschickt wird (sessionStorage, nur in diesem Tab) */
export const START_FRAGE = "prepped-tutor-startfrage";

/** Schnellstart-Fragen (Tutor-Begrüßung und Startseite „Heute“). Solche Fragen bieten kein „Für den Lehrer merken“ an. */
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
