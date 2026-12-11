/**
 * Sprachdatei (lib/sprache.ts) für die Nutzungsbedingungen: Titel, Inhaltsverzeichnis, Metadaten. Der Text selbst steht
 * pro Sprache eigens (Deutsch in page.tsx, Englisch in englisch.tsx) – verbindlich ist nur die deutsche Fassung.
 */
import type { Sprachdatei } from "@/lib/sprache";

/** Die nummerierten Abschnitte – die Nummer ergibt sich aus der Reihenfolge hier */
export const IDS = [
  "geltung",
  "konto",
  "leistung",
  "ki",
  "inhalte",
  "regeln",
  "melden",
  "kontakt",
  "plan",
  "haftung",
  "ende",
  "aenderungen",
  "recht",
] as const;
export type AbschnittId = (typeof IDS)[number];

const de = {
  meta: {
    titel: "Nutzungsbedingungen · Prepped",
    beschreibung: "Die Regeln für Prepped: Konto, KI-Funktionen, eigene Inhalte, Melden von Inhalten, Plan und Plus, Haftung.",
  },
  titel: "Nutzungsbedingungen",
  lead: "Die Regeln, damit Prepped für alle ein guter Ort zum Lernen bleibt.",
  platzhalter: null as string | null,
  inhalt: {
    geltung: "Worum es geht",
    konto: "Dein Konto",
    leistung: "Was Prepped ist – und was nicht",
    ki: "KI-Funktionen",
    inhalte: "Deine Inhalte",
    regeln: "Regeln für alle",
    melden: "Inhalte melden und was wir tun",
    kontakt: "Kontaktstelle",
    plan: "Plan und Plus",
    haftung: "Haftung",
    ende: "Konto beenden und sperren",
    aenderungen: "Änderungen",
    recht: "Anwendbares Recht",
  } satisfies Record<AbschnittId, string> as Record<AbschnittId, string>,
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    meta: {
      titel: "Terms of use · Prepped",
      beschreibung: "The rules for Prepped: your account, AI features, your own content, reporting content, plan and Plus, liability.",
    },
    titel: "Terms of use",
    lead: "The rules that keep Prepped a good place to learn for everyone.",
    platzhalter: "[missing: please add in the admin area]",
    inhalt: {
      geltung: "What these terms cover",
      konto: "Your account",
      leistung: "What Prepped is, and what it is not",
      ki: "AI features",
      inhalte: "Your content",
      regeln: "Rules for everyone",
      melden: "Reporting content and what we do",
      kontakt: "Point of contact",
      plan: "Plan and Plus",
      haftung: "Liability",
      ende: "Ending and suspending accounts",
      aenderungen: "Changes",
      recht: "Applicable law",
    },
  },
};
