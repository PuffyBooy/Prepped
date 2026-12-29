/**
 * Welche Seiten gehören zu welchem Feature-Schalter (lib/schalter.ts)? Nur Daten, ohne Server-Code – darum
 * auch für die Navigation (lib/navigation.ts) nutzbar. Damit verschwinden Links in Menüs und Schnellsuche,
 * wenn ein Schalter aus ist. Die Seiten selbst sperrt ein layout.tsx im jeweiligen Ordner (components/Abgeschaltet.tsx).
 *
 * Nie hier eintragen: Login, Registrieren, Konto, Admin, Passwort, Rechtliches, Hilfe, Einladungen, Eltern.
 */
const PFADE: [pfad: string, schalter: string][] = [
  ["/pruefungen", "pruefungen"],
  ["/uebungen", "uebungen"],
  ["/uebungen/fehlerheft", "fehlerheft"],
  ["/uebungen/fehlerheft/training", "fehler_training"],
  ["/uebungen/matura", "matura"],
  ["/uebungen/probeschularbeit", "probeschularbeit"],
  ["/uebungen/probe-matura", "probe_matura"],
  ["/uebungen/notenrechner", "notenrechner"],
  ["/uebungen/dranbleiben", "tagesziel"],
  ["/uebungen/simulationen", "simulationen"],
  ["/uebungen/genetik", "genetik"],
  ["/uebungen/schritte", "schritt_loesen"],
  ["/uebungen/erklaeren", "erklaer_zurueck"],
  ["/formelsammlung", "formelsammlung"],
  ["/merkzettel", "merkzettel"],
  ["/mitschriften", "mitschriften"],
  ["/hochladen", "selbst_bauen"],
  ["/abgaben", "abgaben"],
  ["/suche", "suche"],
  ["/tutor", "ki_tutor"],
  ["/chats", "ki_tutor"],
  ["/gruppen", "gruppen"],
  ["/kurse", "kurse"],
  ["/wuensche", "wuensche_fragen"],
  ["/fragen", "wuensche_fragen"],
  ["/unterricht/rueckmeldungen", "wuensche_fragen"],
  ["/unterricht", "unterricht"],
  ["/unterricht/stoff", "stoff"],
  ["/unterricht/material", "stoff"],
  ["/unterricht/einreichungen", "stoff"],
  ["/baukasten", "stoff"],
  ["/unterricht/termine", "termine"],
  ["/postfach", "postfach"],
  ["/demo", "demo"],
  ["/profil", "mini_profil"],
  ["/freunde", "einladen_programm"],
  ["/sprachen", "sprachen_trainer"],
  ["/wissenslandkarte", "wissenslandkarte"],
  ["/r", "gemeinsam_lernen"],
];

/** Alle Schalter, die für diese Adresse an sein müssen (z. B. /uebungen/fehlerheft → uebungen und fehlerheft) */
export function schalterFuerPfad(href: string): string[] {
  const pfad = href.split(/[?#]/)[0];
  return PFADE.filter(([p]) => pfad === p || pfad.startsWith(p + "/")).map(([, s]) => s);
}

/** Ist die Adresse erreichbar? `aktiv` = die eingeschalteten Schalter; ohne Liste ist alles erreichbar. */
export function pfadAn(href: string, aktiv: readonly string[] | undefined): boolean {
  return !aktiv || schalterFuerPfad(href).every((s) => aktiv.includes(s));
}
