import type { Sprachdatei } from "@/lib/sprache";

/** Admin → Impressum & Datenschutz – Deutsch und Englisch (lib/sprache.ts) */
const de = {
  titel: "Impressum & Datenschutz",
  esFehlen: "Es fehlen noch:",
  bisDahin: ". Bis dahin zeigen",
  impressum: "Impressum",
  und: "und",
  datenschutz: "Datenschutzerklärung",
  platzhalter: "einen Platzhalter.",
  /** Namen fehlender Angaben aus lib/rechtliches.ts (fehlendeAngaben) */
  angaben: {} as Record<string, string>,
};

const en: typeof de = {
  titel: "Legal notice & privacy",
  esFehlen: "Still missing:",
  bisDahin: ". Until then, the",
  impressum: "legal notice",
  und: "and",
  datenschutz: "privacy policy",
  platzhalter: "show a placeholder.",
  angaben: {
    Name: "Name",
    Adresse: "Address",
    "E-Mail": "Email",
    Hosting: "Hosting",
    "ZVR-Zahl": "ZVR number",
    "vertretungsbefugte Person": "authorised representative",
    Unternehmensgegenstand: "business purpose",
    Schulerhalter: "school authority",
    Schulleitung: "head teacher",
  },
};

export const TEXTE: Sprachdatei<typeof de> = { de, en };
