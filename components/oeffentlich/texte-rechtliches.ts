/**
 * Sprachdatei (lib/sprache.ts) für den Rahmen der Rechtsseiten (RechtsRahmen, Drucken): Reiter, Stand, Drucken,
 * Inhaltsverzeichnis und der Hinweis auf Übersetzungen (verbindlich ist nur die deutsche Fassung).
 */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  reiterLabel: "Rechtliches",
  reiter: {
    impressum: "Impressum",
    datenschutz: "Datenschutz",
    nutzungsbedingungen: "Nutzungsbedingungen",
  },
  stand: "Stand:",
  drucken: "Drucken oder als PDF sichern",
  inhalt: "Inhalt",
  kurz: "Kurz gesagt",
  /** Hinweis oben auf übersetzten Rechtsseiten (leer = kein Hinweis, die deutsche Fassung ist das Original) */
  uebersetzung: "",
  zumOriginal: "",
};

export const RECHTS_RAHMEN: Sprachdatei<typeof de> = {
  de,
  en: {
    reiterLabel: "Legal",
    reiter: {
      impressum: "Imprint",
      datenschutz: "Privacy",
      nutzungsbedingungen: "Terms of use",
    },
    stand: "Last updated:",
    drucken: "Print or save as PDF",
    inhalt: "Contents",
    kurz: "In short",
    uebersetzung: "This is a translation for your convenience. Only the German version is legally binding.",
    zumOriginal: "Read the German version",
  },
};
