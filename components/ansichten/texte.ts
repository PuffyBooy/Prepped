/** Sprachdatei (lib/sprache.ts) für den Umschalter Spickzettel/Kapitel/Zeitstrahl einer Lernseite */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  /** Namen der Ansichten (wie ANSICHT_NAME in lib/ansichten.ts) */
  name: { spickzettel: "Spickzettel", kapitel: "Kapitel", zeitstrahl: "Zeitstrahl" },
  vorgeschlagen: (name: string) => `${name} – vorgeschlagen für diese Seite`,
  umschalter: "Ansicht der Lernseite",
  inhalt: "Inhalt",
  uebenMaterial: "Üben und Material",
  uebenMaterialTitel: "Üben & Material",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    name: { spickzettel: "Cheat sheet", kapitel: "Chapters", zeitstrahl: "Timeline" },
    vorgeschlagen: (name) => `${name}: suggested for this page`,
    umschalter: "Study page view",
    inhalt: "Contents",
    uebenMaterial: "Practice and material",
    uebenMaterialTitel: "Practice & material",
  },
};
