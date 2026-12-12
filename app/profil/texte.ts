/** Sprachdatei (lib/sprache.ts) für das Mini-Profil (/profil/[benutzername]) */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  titel: "Profil",
  bildVon: (name: string) => `Profilbild von ${name}`,
  klasseSchule: "Klasse und Schule",
  serie: "Tage Serie",
  lerntage: (n: number) => `${n === 1 ? "Lerntag" : "Lerntage"} (30 Tage)`,
  ichSelbst: "So sehen dich Leute aus deinen Gruppen. Profilbild und Name änderst du im ",
  konto: "Konto",
  gemeinsam: "Gemeinsam",
  fuss: "Profile sehen nur Leute aus gemeinsamen Gruppen und Klassen. Keine Noten, keine Ergebnisse.",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    titel: "Profile",
    bildVon: (name) => `Profile picture of ${name}`,
    klasseSchule: "Class and school",
    serie: "day streak",
    lerntage: (n) => `${n === 1 ? "study day" : "study days"} (30 days)`,
    ichSelbst: "This is how people in your groups see you. You can change your profile picture and name in your ",
    konto: "account",
    gemeinsam: "In common",
    fuss: "Only people in shared groups and classes can see profiles. No grades, no results.",
  },
};
