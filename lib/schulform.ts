/**
 * Schulform (Schalter „schulform“, 15.12.2026): Prepped sortiert je nach Schulform vor – es nimmt NIE etwas weg.
 *   HTL/HAK: Informatik-Fächer und Programmieraufgaben (Baustein `code`) zuerst, die KI baut eher Code-Aufgaben ein.
 *   AHS (und andere höhere Schulen): Matura-Themen zuerst. Mittelschule: Matura nach hinten.
 *   Ohne Schulform („weiß nicht“): alles neutral wie bisher.
 * Woher: hat die Person eine Hauptschule, kommt die Schulform automatisch aus dem Schulverzeichnis (schulformAusSchule);
 * sonst wählt sie sie einmal bei der Registrierung bzw. unter Mein Konto → Schule (user.schulform). Eine eigene Wahl
 * gilt vor der Schule. Diese Datei läuft im Browser und am Server.
 */

export const SCHULFORMEN = ["ahs", "htl", "hak", "bhs", "ms", "andere"] as const;
export type Schulform = (typeof SCHULFORMEN)[number];

export function istSchulform(s: unknown): s is Schulform {
  return typeof s === "string" && (SCHULFORMEN as readonly string[]).includes(s);
}

export const SCHULFORM_NAME: Record<"de" | "en", Record<Schulform, string>> = {
  de: {
    ahs: "AHS (Gymnasium)",
    htl: "HTL",
    hak: "HAK / HAS",
    bhs: "Andere BHS (z. B. HLW, BAfEP)",
    ms: "Mittelschule",
    andere: "Andere Schule",
  },
  en: {
    ahs: "AHS (academic secondary school)",
    htl: "HTL (technical college)",
    hak: "HAK / HAS (business school)",
    bhs: "Other BHS (e.g. HLW, BAfEP)",
    ms: "Mittelschule (middle school)",
    andere: "Other school",
  },
};

/** Kurzname für Hinweise („aus deiner Schule: HTL“) */
export const SCHULFORM_KURZ: Record<Schulform, string> = {
  ahs: "AHS",
  htl: "HTL",
  hak: "HAK",
  bhs: "BHS",
  ms: "Mittelschule",
  andere: "andere Schule",
};

/** Informatik & Programmieren zuerst */
export function technikZuerst(f: Schulform | null | undefined): boolean {
  return f === "htl" || f === "hak";
}

/** Schulformen mit Matura (Matura-Themen bleiben vorn) – Mittelschule nicht */
export function mitMatura(f: Schulform | null | undefined): boolean {
  return f === "ahs" || f === "htl" || f === "hak" || f === "bhs";
}

/**
 * Schulform aus einer Schule (Tabelle schule): schultyp AHS/MS/BHS aus dem Verzeichnis; bei BHS entscheidet die Schulart
 * (lib/schulverzeichnis.ts TYP_TEXT: „Technik, Gewerbe, Kunst“ = HTL, „HAK/HAS“ = HAK) oder der Name (inoffizielle Schulen).
 * null = unbekannt.
 */
export function schulformAusSchule(s: { schultyp?: string | null; schulart?: string | null; name?: string | null } | null | undefined): Schulform | null {
  if (!s) return null;
  const typ = (s.schultyp ?? "").trim().toUpperCase();
  const art = (s.schulart ?? "").toLowerCase();
  const name = ` ${(s.name ?? "").toLowerCase()} `;
  const htlName = /\b(htl|htbl\w*|htlu?va|höhere technische|technische lehranstalt)\b/.test(name);
  const hakName = /\b(hak|has|bhak|bhas|handelsakademie|handelsschule)\b/.test(name);
  if (typ === "AHS") return "ahs";
  if (typ === "MS") return "ms";
  if (typ === "BHS") {
    if (art.includes("technik") || htlName) return "htl";
    if (art.includes("hak") || hakName) return "hak";
    return "bhs";
  }
  // ohne Typ (inoffiziell, von Hand angelegt): nur am Namen
  if (htlName) return "htl";
  if (hakName) return "hak";
  if (/\b(gymnasium|brg|bg|borg|ahs|realgymnasium)\b/.test(name)) return "ahs";
  if (/\b(mittelschule|nms|ms)\b/.test(name)) return "ms";
  return null;
}

/** Wirksame Schulform: eigene Wahl vor der Schule */
export function schulformWirksam(gewaehlt: Schulform | null | undefined, ausSchule: Schulform | null | undefined): Schulform | null {
  return gewaehlt ?? ausSchule ?? null;
}

/**
 * Stabile Vorsortierung: was `vorne` erfüllt, kommt zuerst – sonst bleibt die Reihenfolge, wie sie war.
 * Nimmt nichts weg.
 */
export function vorneZuerst<T>(liste: readonly T[], vorne: (x: T) => boolean): T[] {
  const a: T[] = [];
  const b: T[] = [];
  for (const x of liste) (vorne(x) ? a : b).push(x);
  return [...a, ...b];
}

/**
 * Eine Zeile für KI-Aufträge (Lernseite bauen, Übungen, Tutor): wer lernt hier? Leer ohne Schulform.
 * Absichtlich kurz und als Vorliebe formuliert – die KI soll nichts weglassen, nur Beispiele und Aufgaben passend wählen.
 */
export function schulformKiZeile(f: Schulform | null | undefined): string {
  switch (f) {
    case "htl":
      return "Die Person geht in eine HTL (höhere technische Lehranstalt). Wähle Beispiele gern aus Technik und IT; in Informatik-/Programmier-Themen sind praktische Programmieraufgaben besonders willkommen.";
    case "hak":
      return "Die Person geht in eine HAK/HAS (Handelsakademie). Wähle Beispiele gern aus Wirtschaft, Unternehmen und Wirtschaftsinformatik; in Informatik-Themen sind praktische Programmier- und Datenaufgaben besonders willkommen.";
    case "ahs":
      return "Die Person geht in eine AHS (Gymnasium). Richte dich nach dem AHS-Lehrplan; wo es passt, zeige den Bezug zur (Zentral-)Matura.";
    case "bhs":
      return "Die Person geht in eine berufsbildende höhere Schule (BHS, z. B. HLW oder BAfEP). Wähle Beispiele gern aus Beruf und Praxis; wo es passt, zeige den Bezug zur Reife- und Diplomprüfung.";
    case "ms":
      return "Die Person geht in eine Mittelschule (10–14 Jahre). Erkläre besonders einfach und mit Alltagsbeispielen; keine Matura-Bezüge.";
    default:
      return "";
  }
}
