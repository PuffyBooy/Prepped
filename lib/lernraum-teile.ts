/**
 * „Gemeinsam lernen“ (Schalter „gemeinsam_lernen“): Formen und Regeln, die Server (lib/lernraum.ts, lib/lernraum-ki.ts)
 * und Browser (app/r/[code]/…) gleich brauchen. Ohne Server-Code.
 */

export const MODI = ["kopf", "fehler", "team", "probe"] as const;
export type Modus = (typeof MODI)[number];
export const istModus = (m: unknown): m is Modus => typeof m === "string" && (MODI as readonly string[]).includes(m);

/** Höchstens so viele Personen im Raum (mit dem Ersteller) */
export const MAX_PERSONEN = 4;
/** Ein Raum gilt so lange … */
export const GUELTIG_STUNDEN = 24;
/** … und wird so lange danach samt Antworten gelöscht (lib/aufraeumen.ts) */
export const LOESCHEN_NACH_STUNDEN = 24;
/** Eigene Duell-Ergebnisse (für das Startniveau) höchstens so lange */
export const ERGEBNIS_TAGE = 30;
/** Abfrage im Browser (ohne WebSockets): alle 2,5 Sekunden, nur bei sichtbarem Tab */
export const TAKT_MS = 2500;

/* ------------------------------ Code ------------------------------ */

/** Gut lesbar: ohne 0/O und 1/I */
export const CODE_ZEICHEN = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const CODE_LAENGE = 6;

/** „K7Q42F“ → „K7Q-42F“ */
export function codeAnzeige(code: string): string {
  return `${code.slice(0, 3)}-${code.slice(3)}`;
}

/** Eingabe („k7q 42f“, „K7Q-42F“) → „K7Q42F“ oder null, wenn es kein gültiger Code sein kann */
export function codeNormalisieren(eingabe: unknown): string | null {
  if (typeof eingabe !== "string" || eingabe.length > 40) return null;
  const c = eingabe.toUpperCase().replace(/[\s\-–_.]/g, "");
  if (c.length !== CODE_LAENGE) return null;
  for (const z of c) if (!CODE_ZEICHEN.includes(z)) return null;
  return c;
}

/* ------------------------------ Kopf an Kopf ------------------------------ */

/** Niveau 1–5: 1–2 ankreuzen, 3 kurze Antwort (ohne KI geprüft), 4–5 freie Antwort / Umformung / Rechnung (KI) */
export const NIVEAUS = [1, 2, 3, 4, 5] as const;
/** Wer die KI nicht nutzen darf, spielt höchstens auf diesem Niveau (geschlossene Formate, ohne KI bewertet) */
export const NIVEAU_OHNE_KI = 3;
/** So viele Fragen hat eine Runde */
export const RUNDE_FRAGEN = 8;
/** Punkte für eine richtige Antwort: schwerere Fragen zählen mehr */
export const punkteFuer = (niveau: number) => 3 * Math.max(1, Math.min(5, Math.round(niveau)));
/** Wer so oft gewinnt, steigt ein Niveau auf */
export const SIEGE_FUER_AUFSTIEG = 2;

export type KopfArt = "wahl" | "kurz" | "frei";
export type KopfFrage = {
  niveau: number;
  art: KopfArt;
  frage: string;
  /** Zusatz unter der Frage (z. B. der Satz zum Umformen) */
  zusatz: string;
  /** nur „wahl“ */
  optionen: string[];
  richtig: number;
  /** „kurz“ und „frei“: Antworten, die sicher stimmen (ohne KI verglichen) */
  akzeptiert: string[];
  /** Musterlösung (für „Fehler gemeinsam durchgehen“) */
  muster: string;
  erklaerung: string;
};
export type KopfSlot = { thema: string; fragen: KopfFrage[] };
export type KopfInhalt = { slots: KopfSlot[] };

export const kopfArt = (niveau: number): KopfArt => (niveau <= 2 ? "wahl" : niveau === 3 ? "kurz" : "frei");

/** Niveau-Name: in Sprach-Fächern wie im Referenzrahmen (A1 … C1), sonst „Stufe 1 … 5“ */
export function niveauName(niveau: number, sprache: boolean, stufe = "Stufe"): string {
  const n = Math.max(1, Math.min(5, niveau));
  return sprache ? ["A1", "A2", "B1", "B2", "C1"][n - 1] : `${stufe} ${n}`;
}

/** Kurze Antworten ohne KI vergleichen: Groß/klein, Leerzeichen, Satzzeichen am Rand und Anführungszeichen egal */
export function antwortGleich(a: string, b: string): boolean {
  const n = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFC")
      .replace(/[„“"'’`´]/g, "")
      .replace(/\s+/g, " ")
      .replace(/^[\s.,;:!?]+|[\s.,;:!?]+$/g, "")
      .replace(/\s*([=+\-*/:·×])\s*/g, "$1")
      .replace(/,(?=\d)/g, ".");
  return n(a) !== "" && n(a) === n(b);
}

/* ------------------------------ Fehler finden ------------------------------ */

/** Begründungen – fachneutral */
export const FEHLER_ARTEN = ["vertauscht", "ort_zeit", "zahl", "teilweise"] as const;
export type FehlerArt = (typeof FEHLER_ARTEN)[number];
export const istFehlerArt = (a: unknown): a is FehlerArt => typeof a === "string" && (FEHLER_ARTEN as readonly string[]).includes(a);
/** Wertung: Fehler gefunden, Begründung richtig, eigener Fehler bleibt unentdeckt */
export const WERTUNG = { gefunden: 3, begruendung: 2, unentdeckt: 3 } as const;
export const FEHLER_MIN = 2;
export const FEHLER_MAX = 3;
/** So viele eigene Fehlertexte („Jetzt du“) je Person */
export const EIGENE_TEXTE_MAX = 2;

export type FehlerSatz = { text: string; fehler: null | { art: FehlerArt; richtig: string } };
export type FehlerText = { id: string; /** Mitglied, das den Text gebaut hat (null = Prepped) */ von: number | null; quelle: string; saetze: FehlerSatz[] };
export type FehlerInhalt = { texte: FehlerText[] };

/* ------------------------------ Teamaufgabe ------------------------------ */

export type TeamArt = "kette" | "zuordnung" | "zahl";
export type TeamQuelle = { titel: string; herkunft: string; text: string; /** vorgegebener Kernsatz zum Teilen */ kernsatz: string };
export type TeamAufgabe = {
  id: string;
  frage: string;
  einleitung: string;
  art: TeamArt;
  quellen: TeamQuelle[];
  /** kette: Schritte in der richtigen Reihenfolge */
  schritte: string[];
  /** zuordnung: richtige Paare */
  paare: { links: string; rechts: string }[];
  /** zahl */
  wert: number;
  einheit: string;
  toleranz: number;
  hinweise: string[];
  erklaerung: string;
};
export type TeamInhalt = { aufgaben: TeamAufgabe[] };
export const HINWEISE_MAX = 1;

/* ------------------------------ Probetest zu zweit ------------------------------ */

export type ProbeRasterPunkt = { punkt: string; punkte: number };
export type ProbeAufgabeZ = { id: string; frage: string; raster: ProbeRasterPunkt[]; muster: string };
export type ProbeInhalt = { titel: string; aufgaben: ProbeAufgabeZ[] };
export const probeMax = (a: ProbeAufgabeZ) => a.raster.reduce((s, r) => s + r.punkte, 0);

/* ------------------------------ Was der Browser bekommt ------------------------------ */

export type MitgliedSicht = {
  nr: number;
  vorname: string;
  status: string;
  ersteller: boolean;
  ich: boolean;
  niveau: number;
  punkte: number;
  siege: number;
  /** darf die KI meine Antworten bewerten? (nur für die Person selbst gesetzt) */
  ki: boolean;
  /** nur für den Ersteller und die Person selbst: user.id (für Melden/Blockieren) */
  uid?: string;
  blockiert?: boolean;
};

export type RaumSicht = {
  code: string;
  modus: Modus;
  status: "warten" | "laeuft" | "fertig";
  abgelaufen: boolean;
  gueltigBis: string;
  version: number;
  thema: { id: string; titel: string; fach: string; fachName: string; sprache: boolean };
  ersteller: boolean;
  ich: MitgliedSicht | null;
  mitglieder: MitgliedSicht[];
  /** nur für den Ersteller */
  klopfende: MitgliedSicht[];
  /** Stand der KI für den gewählten Modus */
  inhalt: { status: "baut" | "fertig" | "fehler" | "fehlt"; fehler?: string };
  /** darf ich selbst KI nutzen (Fehlertext bauen, freie Antworten)? */
  kiIch: boolean;
  spiel: unknown;
};
