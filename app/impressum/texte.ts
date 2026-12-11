/**
 * Sprachdatei (lib/sprache.ts) für das Impressum: Titel, Inhaltsverzeichnis, Metadaten. Der Text selbst steht pro
 * Sprache eigens (Deutsch in page.tsx, Englisch in englisch.tsx) – verbindlich ist nur die deutsche Fassung.
 */
import type { Sprachdatei } from "@/lib/sprache";

export type AbschnittId = "betreiber" | "offenlegung" | "haftung" | "links" | "urheberrecht" | "dsa" | "quellen" | "hosting";

const de = {
  meta: {
    titel: "Impressum · Prepped",
    beschreibung: "Impressum und Offenlegung von Prepped: wer die Lernplattform betreibt und wie man den Betreiber erreicht.",
  },
  titel: "Impressum",
  lead: "Angaben nach § 5 E-Commerce-Gesetz und Offenlegung nach § 25 Mediengesetz.",
  inhalt: {
    betreiber: "Medieninhaber und Betreiber",
    offenlegung: "Offenlegung nach § 25 Mediengesetz",
    haftung: "Haftung für Inhalte",
    links: "Links zu anderen Seiten",
    urheberrecht: "Urheberrecht",
    dsa: "Kontaktstelle und Meldungen",
    quellen: "Quellen und Lizenzen",
    hosting: "Hosting",
  } as Record<AbschnittId, string>,
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    meta: {
      titel: "Imprint · Prepped",
      beschreibung: "Imprint and disclosure for Prepped: who runs the learning platform and how to reach the operator.",
    },
    titel: "Imprint",
    lead: "Information under § 5 E-Commerce-Gesetz (Austrian E-Commerce Act) and disclosure under § 25 Mediengesetz (Austrian Media Act).",
    inhalt: {
      betreiber: "Media owner and operator",
      offenlegung: "Disclosure under § 25 Mediengesetz",
      haftung: "Liability for content",
      links: "Links to other websites",
      urheberrecht: "Copyright",
      dsa: "Point of contact and reports",
      quellen: "Sources and licences",
      hosting: "Hosting",
    },
  },
};
