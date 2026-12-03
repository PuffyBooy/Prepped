import type { SprachInfo } from "@/lib/sprachen";

/** Etappe 11: Daten, die die Seite „Vokabeln & Verben“ (app/sprachen/[fach]/[thema]) an den Browser gibt */

export type ListeDaten = {
  id: number;
  titel: string;
  geteilt: boolean;
  eigen: boolean;
  quelle: string;
  artikelOptional: boolean;
  eintraege: { id: string; wort: string; uebersetzung: string }[];
};

/** Lernstand: Schlüssel `${listeId}:${eintragId}:${richtung}` → Fach (1–5) und fällig ab (ms) */
export type StandDaten = Record<string, { fach: number; faellig: number }>;

export type VerbDaten = {
  id: number;
  verb: string;
  bedeutung: string;
  personen: string[];
  zeiten: { name: string; formen: string[]; regel?: string }[];
  geteilt: boolean;
  eigen: boolean;
  quelle: string;
};

export type SeitenDaten = {
  themaId: string;
  themaTitel: string;
  fachName: string;
  sprache: SprachInfo | null;
  listen: ListeDaten[];
  stand: StandDaten;
  verben: VerbDaten[];
  darfTeilen: boolean;
  /** KI ist eingerichtet und die Person darf sie hier nutzen (nicht Demo, nicht „Ansehen als“) */
  ki: boolean;
  /** Anlegen/Ändern möglich (nicht beim „Ansehen als“, nicht in der Demo) */
  schreiben: boolean;
  jetzt: number;
};

export function standSchluessel(listeId: number, eintragId: string, richtung: string) {
  return `${listeId}:${eintragId}:${richtung}`;
}
