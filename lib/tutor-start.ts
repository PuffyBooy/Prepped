/** Frage von der Startseite, die auf der Tutor-Seite gleich abgeschickt wird (sessionStorage, nur in diesem Tab) */
export const START_FRAGE = "prepped-tutor-startfrage";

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
