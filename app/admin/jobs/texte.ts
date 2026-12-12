import type { Sprachdatei } from "@/lib/sprache";
import type { JobArt } from "@/lib/jobs";

/** Admin → Hintergrund (Jobs) – Deutsch und Englisch (lib/sprache.ts). Namen der Job-Arten: Deutsch aus lib/jobs.ts, hier nur Englisch. */
const de = {
  titel: "Hintergrund",
  status: { wartet: "wartet", laeuft: "läuft", fertig: "fertig", fehler: "Fehler", abgebrochen: "abgebrochen" } as Record<string, string>,
  arten: null as Record<JobArt, string> | null,
  hilfe:
    "Transkripte, PDF-Aufbereitung, KI-Seitenbau, Podcasts und Ähnliches laufen hier nacheinander im Hintergrund. Die Warteschlange steht in der Datenbank: Startet der Server neu, geht nichts verloren – laufende Arbeit startet danach wieder. Ist die KI oder ElevenLabs kurz überlastet, versucht Prepped es nach 1, 5 und 15 Minuten nochmal.",
  worker: "Worker:",
  still1: "Solange er nicht läuft, bleibt die Arbeit hier liegen. Auf dem Server:",
  still2: ", neu starten mit",
  art: "Art",
  gleichzeitig: "gleichzeitig",
  fehlerSpalte: "Fehler",
  letzte30: "Zahlen der letzten 30 Tage. Erledigtes wird nach 30 Tagen gelöscht, Gescheitertes nach 90.",
  wieViel: "Wie viel gleichzeitig, wie lange",
  letzten100: "Die letzten 100",
  nochNichts: "Noch nichts im Hintergrund gelaufen.",
  statusSpalte: "Status",
  versuche: "Versuche",
  eingereiht: "Eingereiht",
  dauer: "Dauer",
  meldung: "Meldung",
  ab: (d: string) => `ab ${d}`,
  // Formular
  gleichzeitigHoechstens: "Gleichzeitig höchstens",
  vorgabe: (n: number) => `Vorgabe (${n})`,
  jobs: (n: number) => `${n} ${n === 1 ? "Job" : "Jobs"}`,
  gleichzeitigHilfe:
    "Der Server hat nur eine CPU: 1 heißt eins nach dem anderen (empfohlen). Mehr hilft nur, wenn vor allem KI-Arbeit wartet, die kaum Rechenzeit braucht. Zusätzlich gilt je Art die Zahl in der Tabelle oben.",
  zeitlimit: "Zeitlimit (Minuten)",
  standard: (n: number) => `Standard ${n}`,
  zeitlimitHilfe:
    "Braucht ein Job länger, wird er abgebrochen (laufende Programme wie ffmpeg werden beendet) und als Fehler „Zeitlimit überschritten“ markiert – ohne weiteren Versuch. Mit „Nochmal“ lässt er sich neu starten.",
  speichern: "Speichern",
  nochmal: "Nochmal",
  abbrechen: "Abbrechen",
};

const en: typeof de = {
  titel: "Background",
  status: { wartet: "waiting", laeuft: "running", fertig: "done", fehler: "Error", abgebrochen: "cancelled" },
  arten: {
    ki_seite: "AI page building",
    stoff_bau: "Material upload (AI makes topics)",
    stoff_chat: "Material upload (chat with the AI)",
    mitschrift_text: "Transcribe notes",
    gleich_dazu: "Flashcards, exercises, audio version",
    transkript: "Video transcript",
    pdf_auszug: "Prepare PDF",
    podcast: "Podcast",
    bedeutung: "Search by meaning (index)",
    verkleinern: "Shrink videos and photos",
  },
  hilfe:
    "Transcripts, PDF preparation, AI page building, podcasts and the like run here one after another in the background. The queue is stored in the database: if the server restarts, nothing is lost, and running work starts again afterwards. If the AI or ElevenLabs is briefly overloaded, Prepped tries again after 1, 5 and 15 minutes.",
  worker: "Worker:",
  still1: "As long as it isn't running, work stays here. On the server:",
  still2: ", restart with",
  art: "Type",
  gleichzeitig: "at once",
  fehlerSpalte: "Errors",
  letzte30: "Numbers for the last 30 days. Completed jobs are deleted after 30 days, failed ones after 90.",
  wieViel: "How much at once, how long",
  letzten100: "The last 100",
  nochNichts: "Nothing has run in the background yet.",
  statusSpalte: "Status",
  versuche: "Attempts",
  eingereiht: "Queued",
  dauer: "Duration",
  meldung: "Message",
  ab: (d) => `from ${d}`,
  gleichzeitigHoechstens: "At most at once",
  vorgabe: (n) => `Default (${n})`,
  jobs: (n) => `${n} ${n === 1 ? "job" : "jobs"}`,
  gleichzeitigHilfe:
    "The server has only one CPU: 1 means one after another (recommended). More only helps if mostly AI work is waiting, which needs hardly any computing time. In addition, the number per type in the table above applies.",
  zeitlimit: "Time limit (minutes)",
  standard: (n) => `Default ${n}`,
  zeitlimitHilfe:
    "If a job takes longer, it is cancelled (running programs like ffmpeg are stopped) and marked as the error \"Zeitlimit überschritten\" (time limit exceeded), without another attempt. You can restart it with \"Retry\".",
  speichern: "Save",
  nochmal: "Retry",
  abbrechen: "Cancel",
};

export const TEXTE: Sprachdatei<typeof de> = { de, en };
