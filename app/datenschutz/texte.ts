/**
 * Sprachdatei (lib/sprache.ts) für die Datenschutzerklärung: Titel, Inhaltsverzeichnis, Tabellenköpfe, Metadaten. Der
 * Text selbst steht pro Sprache eigens (Deutsch in page.tsx, Englisch in englisch.tsx) – verbindlich ist nur die
 * deutsche Fassung.
 */
import type { Sprachdatei } from "@/lib/sprache";

/** Die nummerierten Abschnitte – „Kurz gesagt“ steht davor ohne Nummer. Die Nummer ergibt sich aus der Reihenfolge hier. */
export const IDS = [
  "verantwortlich",
  "schule",
  "daten",
  "sichtbar",
  "ki",
  "teams",
  "google-apple",
  "cookies",
  "empfaenger",
  "pflicht",
  "automatisch",
  "sicherheit",
  "rechte",
  "kinder",
  "aenderungen",
] as const;
export type AbschnittId = (typeof IDS)[number];

const de = {
  meta: {
    titel: "Datenschutz · Prepped",
    beschreibung: "Welche Daten Prepped verarbeitet, wofür und wie lange – mit Rechtsgrundlagen, Auftragsverarbeitern und euren Rechten nach der DSGVO.",
  },
  titel: "Datenschutzerklärung",
  lead: "Was Prepped speichert, wofür, wie lange – und was du tun kannst.",
  /** Spalten der Tabellen „Welche Daten, wofür und wie lange?“ */
  spalten: ["Daten", "Wofür", "Rechtsgrundlage", "Wie lange"] as [string, string, string, string],
  inhalt: {
    verantwortlich: "Wer ist verantwortlich?",
    schule: "Wenn du Prepped über deine Schule nutzt",
    daten: "Welche Daten, wofür und wie lange?",
    sichtbar: "Wer sieht was?",
    ki: "KI-Funktionen",
    teams: "Microsoft Teams",
    "google-apple": "Anmelden mit Google oder Apple",
    cookies: "Cookies und Speicher im Browser",
    empfaenger: "Empfänger und Auftragsverarbeiter",
    pflicht: "Musst du Daten angeben?",
    automatisch: "Automatisierte Entscheidungen",
    sicherheit: "Sicherheit",
    rechte: "Deine Rechte",
    kinder: "Kinder und Jugendliche",
    aenderungen: "Änderungen",
  } as Record<AbschnittId, string>,
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    meta: {
      titel: "Privacy policy · Prepped",
      beschreibung:
        "What data Prepped processes, what for and for how long, with legal bases, processors and your rights under the GDPR.",
    },
    titel: "Privacy policy",
    lead: "What Prepped stores, what for, for how long, and what you can do about it.",
    spalten: ["Data", "What for", "Legal basis", "How long"],
    inhalt: {
      verantwortlich: "Who is responsible?",
      schule: "If you use Prepped through your school",
      daten: "What data, what for and for how long?",
      sichtbar: "Who sees what?",
      ki: "AI features",
      teams: "Microsoft Teams",
      "google-apple": "Signing in with Google or Apple",
      cookies: "Cookies and storage in your browser",
      empfaenger: "Recipients and processors",
      pflicht: "Do you have to provide data?",
      automatisch: "Automated decisions",
      sicherheit: "Security",
      rechte: "Your rights",
      kinder: "Children and young people",
      aenderungen: "Changes",
    },
  },
};
