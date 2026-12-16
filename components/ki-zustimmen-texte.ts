/** Sprachdatei (lib/sprache.ts) für den kurzen KI-Hinweis zum Zustimmen (components/KiZustimmen.tsx, /ki-hinweis) */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  meta: "Hinweis zur KI",
  titel: "Kurz noch: Prepped arbeitet mit KI",
  // zwei kurze Sätze – die ausführliche Erklärung steht in der Datenschutzerklärung (#ki)
  text1: "Deine Fotos, Dateien und Texte liest eine KI (Claude von Anthropic). Lade darum nur Schulstoff hoch und keine Fotos von Personen.",
  text2: "Die KI kann Fehler machen – vergleich das Ergebnis mit deinen Unterlagen.",
  mehr: "Mehr lesen",
  widerrufen: "Gilt auch für den Tutor. Widerrufen kannst du jederzeit unter „Mein Konto“.",
  einverstanden: "Einverstanden",
  laeuft: "Speichert …",
  // Link neben Meldungen „Bitte stimme zuerst … zu“
  jetzt: "Jetzt zustimmen",
  // eigene Seite /ki-hinweis
  zurueck: "Zurück",
  elternTitel: "Dafür brauchst du zuerst das OK",
  elternKonto: "Alter und Eltern im Konto",
};

const en: typeof de = {
  meta: "About the AI",
  titel: "One more thing: Prepped works with AI",
  text1: "An AI (Claude by Anthropic) reads your photos, files and texts. So only upload school material and no photos of people.",
  text2: "The AI can make mistakes – compare the result with your notes.",
  mehr: "Read more",
  widerrufen: "This also applies to the tutor. You can withdraw it any time under “My account”.",
  einverstanden: "I agree",
  laeuft: "Saving …",
  jetzt: "Agree now",
  zurueck: "Back",
  elternTitel: "You need permission first",
  elternKonto: "Age and parents in your account",
};

export const TEXTE: Sprachdatei<typeof de> = { de, en };

/**
 * Meldungen, die eine fehlende KI-Einwilligung melden („Bitte stimme zuerst im Tutor dem Hinweis zur KI zu.“ aus
 * lib/einwilligung.ts, lib/probe-matura.ts, lib/probeschularbeit.ts, app/uebungen/… – auf Deutsch und Englisch).
 */
export const KI_FEHLT_MUSTER = /stimme? zuerst (im Tutor )?dem Hinweis zu(r KI|m KI-Tutor) zu|accept the AI (tutor )?notice/i;
