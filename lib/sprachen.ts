/**
 * Etappe 11: Sprachen – Vokabeltrainer und Konjugation (Schalter sprachen_trainer). Diese Datei läuft im Browser und am
 * Server: Sprache aus dem Fachnamen, Liste aus eingefügtem Text lesen, tolerante Prüfung und das Leitner-System.
 * Speichern und KI: lib/sprachen-speicher.ts. Seite: app/sprachen/[fach]/[thema].
 */

export type SprachCode = "es" | "fr" | "it" | "la" | "en" | "de";

export type SprachInfo = {
  code: SprachCode;
  name: string;
  /** Sprache für die Sprachausgabe des Geräts (speechSynthesis); null = nicht vorlesen (Latein) */
  stimme: string | null;
  /** Personen der Konjugationstabelle (Zeilen); leer = keine Konjugation */
  personen: string[];
  /** Zeiten, die man beim Erzeugen wählen kann (die ersten zwei sind vorausgewählt) */
  zeiten: string[];
  /** Artikel, die beim Prüfen optional sein können (klein, mit Apostroph am Ende für l' usw.) */
  artikel: string[];
  /** Sonderzeichen-Leiste unter dem Eingabefeld */
  tasten: string[];
  /** Akzente zählen nicht (Latein: Längenzeichen ā ē ī ō ū schreibt in der Schule niemand) */
  akzenteEgal?: boolean;
};

export const SPRACHEN: Record<SprachCode, SprachInfo> = {
  es: {
    code: "es",
    name: "Spanisch",
    stimme: "es-ES",
    personen: ["yo", "tú", "él/ella/usted", "nosotros/-as", "vosotros/-as", "ellos/ellas/ustedes"],
    zeiten: ["Presente", "Indefinido", "Imperfecto", "Futuro", "Perfecto", "Subjuntivo presente"],
    artikel: ["el", "la", "los", "las", "un", "una", "unos", "unas"],
    tasten: ["á", "é", "í", "ó", "ú", "ü", "ñ", "¿", "¡"],
  },
  fr: {
    code: "fr",
    name: "Französisch",
    stimme: "fr-FR",
    personen: ["je", "tu", "il/elle/on", "nous", "vous", "ils/elles"],
    zeiten: ["Présent", "Passé composé", "Imparfait", "Futur simple", "Conditionnel", "Subjonctif"],
    artikel: ["le", "la", "les", "l'", "un", "une", "des", "du", "de la"],
    tasten: ["é", "è", "ê", "à", "â", "ç", "î", "ï", "ô", "û", "ù", "ë", "œ"],
  },
  it: {
    code: "it",
    name: "Italienisch",
    stimme: "it-IT",
    personen: ["io", "tu", "lui/lei", "noi", "voi", "loro"],
    zeiten: ["Presente", "Passato prossimo", "Imperfetto", "Futuro semplice", "Condizionale", "Congiuntivo presente"],
    artikel: ["il", "lo", "la", "l'", "i", "gli", "le", "un", "uno", "una", "un'"],
    tasten: ["à", "è", "é", "ì", "ò", "ù"],
  },
  la: {
    code: "la",
    name: "Latein",
    stimme: null,
    personen: ["1. Sg.", "2. Sg.", "3. Sg.", "1. Pl.", "2. Pl.", "3. Pl."],
    zeiten: ["Präsens", "Imperfekt", "Futur", "Perfekt", "Plusquamperfekt", "Futur II"],
    artikel: [],
    tasten: ["ā", "ē", "ī", "ō", "ū"],
    akzenteEgal: true,
  },
  en: {
    code: "en",
    name: "Englisch",
    stimme: "en-GB",
    personen: [],
    zeiten: [],
    artikel: ["the", "a", "an", "to"],
    tasten: [],
  },
  de: {
    code: "de",
    name: "Deutsch",
    stimme: "de-AT",
    personen: [],
    zeiten: [],
    artikel: ["der", "die", "das", "den", "dem", "des", "ein", "eine", "einen"],
    tasten: ["ä", "ö", "ü", "ß"],
  },
};

/** Artikel der deutschen Seite (Übersetzung) – auch die sind optional, wenn es eingestellt ist */
const ARTIKEL_DE = SPRACHEN.de.artikel;

function klein(s: string) {
  return s
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss");
}

/** Sprache aus dem Fachnamen (oder Slug): „Spanisch 2. FS“ → es. null = Sprach-Fach ohne bekannte Sprache */
export function spracheAusName(name: string): SprachInfo | null {
  const woerter = klein(name).split(/[^a-z0-9]+/).filter(Boolean);
  const tabelle: [string[], SprachCode][] = [
    [["spanisch", "spanish", "espanol"], "es"],
    [["franzoesisch", "franz", "french", "francais"], "fr"],
    [["italienisch", "italian", "italiano"], "it"],
    [["latein", "latin"], "la"],
    [["englisch", "english"], "en"],
    [["deutsch", "german"], "de"],
  ];
  for (const w of woerter) for (const [anfang, code] of tabelle) if (anfang.some((a) => (a.length <= 5 ? w === a : w.startsWith(a)))) return SPRACHEN[code];
  return null;
}

/** Hat die Sprache eine Konjugationstabelle? (Spanisch, Französisch, Italienisch, Latein) */
export function hatKonjugation(s: SprachInfo | null): s is SprachInfo {
  return Boolean(s && s.personen.length === 6);
}

/* ------------------------------ Liste einfügen ------------------------------ */

export const MAX_VOKABELN = 300;

/**
 * Eingefügten Text lesen: eine Vokabel pro Zeile, „wort – übersetzung“. Trenner: Tabulator (aus Excel/Word), Gedankenstrich,
 * „ - “, „=“ oder „:“. Leere Zeilen und Zeilen ohne Trenner zählen als übersprungen.
 */
export function vokabelnAusText(text: string): { paare: { wort: string; uebersetzung: string }[]; uebersprungen: number } {
  const paare: { wort: string; uebersetzung: string }[] = [];
  let uebersprungen = 0;
  for (const roh of text.split(/\r?\n/)) {
    const zeile = roh.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim();
    if (!zeile) continue;
    const m = /^(.+?)\s*(?:\t+|\s[–—-]\s|\s*[–—]\s*|\s*=\s*|:\s)\s*(.+)$/.exec(zeile);
    const wort = m?.[1].trim() ?? "";
    const uebersetzung = m?.[2].trim() ?? "";
    if (!wort || !uebersetzung) {
      uebersprungen++;
      continue;
    }
    if (paare.length < MAX_VOKABELN) paare.push({ wort: wort.slice(0, 200), uebersetzung: uebersetzung.slice(0, 300) });
  }
  return { paare, uebersprungen };
}

/** Liste als Text (zum Bearbeiten): eine Zeile pro Vokabel */
export function vokabelnAlsText(paare: { wort: string; uebersetzung: string }[]) {
  return paare.map((p) => `${p.wort} – ${p.uebersetzung}`).join("\n");
}

/* ------------------------------ Prüfen ------------------------------ */

export type Urteil = "richtig" | "fast" | "falsch";
export type Pruefung = { urteil: Urteil; /** die passende (oder erste) richtige Antwort */ loesung: string; hinweis: string | null };

/** Satzzeichen weg (auch ¿ ¡), Apostrophe vereinheitlichen, Leerzeichen zusammenfassen, Groß/klein egal */
export function normal(s: string) {
  return s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[.,!?¡¿;:"„“”«»…]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function ohneAkzente(s: string) {
  return s.normalize("NFD").replace(/\p{M}/gu, "").replace(/ß/g, "ss").replace(/œ/g, "oe").replace(/æ/g, "ae");
}

/** Mehrere richtige Antworten („la mochila / la cartera“, „gehen; laufen“), Klammerteile optional („(sich) freuen“) */
export function loesungen(loesung: string): string[] {
  const aus = new Set<string>();
  for (const teil of loesung.split(/[/;]/)) {
    const t = teil.trim();
    if (!t) continue;
    if (/\(.*\)/.test(t)) {
      aus.add(t.replace(/\s*\([^)]*\)\s*/g, " ").trim());
      aus.add(t.replace(/[()]/g, "").trim());
    } else aus.add(t);
  }
  return [...aus].filter(Boolean);
}

function artikelTrennen(s: string, artikel: string[]): { artikel: string; rest: string } {
  // längste zuerst („de la“ vor „de“), Apostroph-Artikel hängen direkt am Wort („l'école“)
  for (const a of [...artikel].sort((x, y) => y.length - x.length)) {
    if (a.endsWith("'")) {
      if (s.startsWith(a) && s.length > a.length) return { artikel: a, rest: s.slice(a.length).trim() };
    } else if (s.startsWith(a + " ") && s.length > a.length + 1) return { artikel: a, rest: s.slice(a.length + 1).trim() };
  }
  return { artikel: "", rest: s };
}

type Optionen = { artikelOptional: boolean; sprache: SprachInfo | null; /** prüft die deutsche Seite (Übersetzung) */ deutsch?: boolean };

/** Vergleich einer Lösung auf einer Stufe (genau bzw. ohne Akzente): null = passt nicht, sonst Hinweis-Art */
function vergleich(e: string, l: string, artikel: string[], artikelOptional: boolean): null | "ok" | "artikel_fehlt" | "artikel_falsch" {
  if (e === l) return "ok";
  const ea = artikelTrennen(e, artikel);
  const la = artikelTrennen(l, artikel);
  if (ea.rest !== la.rest || !la.rest) return null;
  if (!ea.artikel) return artikelOptional || !la.artikel ? "ok" : "artikel_fehlt";
  if (ea.artikel === la.artikel) return "ok";
  // Artikel geschrieben, aber die Lösung hat keinen („to go“ ↔ „go“): passt, wenn optional
  if (!la.artikel) return artikelOptional ? "ok" : null;
  return "artikel_falsch";
}

/**
 * Tolerante Prüfung einer getippten Antwort: Groß/klein und Satzzeichen egal, mehrere richtige Antworten (/ oder ;),
 * Artikel optional (einstellbar). Stimmt nur der Akzent nicht, ist es „fast richtig“ mit Hinweis (bei Latein: richtig).
 */
export function antwortPruefen(eingabe: string, loesung: string, o: Optionen): Pruefung {
  const alle = loesungen(loesung);
  const erste = alle[0] ?? loesung.trim();
  const e = normal(eingabe);
  if (!e) return { urteil: "falsch", loesung: erste, hinweis: null };
  const artikel = o.deutsch ? ARTIKEL_DE : (o.sprache?.artikel ?? []);
  let artikelHinweis: { art: "artikel_fehlt" | "artikel_falsch"; loesung: string } | null = null;
  // 1. genau (bis auf Groß/klein und Satzzeichen)
  for (const l of alle) {
    const v = vergleich(e, normal(l), artikel, o.artikelOptional);
    if (v === "ok") return { urteil: "richtig", loesung: l, hinweis: null };
    if (v && !artikelHinweis) artikelHinweis = { art: v, loesung: l };
  }
  // 2. ohne Akzente
  for (const l of alle) {
    const v = vergleich(ohneAkzente(e), ohneAkzente(normal(l)), artikel.map(ohneAkzente), o.artikelOptional);
    if (v === "ok") {
      if (o.sprache?.akzenteEgal && !o.deutsch) return { urteil: "richtig", loesung: l, hinweis: null };
      return { urteil: "fast", loesung: l, hinweis: `Fast richtig – achte auf die Akzente: ${l}` };
    }
    if (v && !artikelHinweis) artikelHinweis = { art: v, loesung: l };
  }
  if (artikelHinweis) {
    const art = artikelTrennen(normal(artikelHinweis.loesung), artikel).artikel;
    return {
      urteil: "falsch",
      loesung: artikelHinweis.loesung,
      hinweis: artikelHinweis.art === "artikel_fehlt" ? `Der Artikel gehört dazu: ${artikelHinweis.loesung}` : `Falscher Artikel – richtig ist „${art}“: ${artikelHinweis.loesung}`,
    };
  }
  return { urteil: "falsch", loesung: erste, hinweis: null };
}

/* ------------------------------ Leitner-System ------------------------------ */

/** Nach wie vielen Tagen ein Wort im Fach 1–5 wieder drankommt (1 T, 2 T, 4 T, 9 T, 3 Wochen) */
export const LEITNER_TAGE = [1, 2, 4, 9, 21] as const;
export const LEITNER_NAMEN = ["1 T", "2 T", "4 T", "9 T", "3 Wo"] as const;

/**
 * Nächstes Fach: richtig → eins weiter (höchstens 5), fast richtig → bleibt, falsch → zurück in Fach 1.
 * Gibt auch zurück, in wie vielen Tagen das Wort wieder fällig ist.
 */
export function leitnerSchritt(fach: number, urteil: Urteil): { fach: number; tage: number } {
  const alt = Math.min(5, Math.max(1, Math.round(fach) || 1));
  const neu = urteil === "richtig" ? Math.min(5, alt + 1) : urteil === "fast" ? alt : 1;
  return { fach: neu, tage: LEITNER_TAGE[neu - 1] };
}

export type Richtung = "hin" | "zurueck";
export const RICHTUNGEN: Richtung[] = ["hin", "zurueck"];

/** Jetzt in Millisekunden (für „fällig?“ – eigene Funktion, damit Komponenten die Zeit nur in Ereignissen lesen) */
export function zeitJetzt() {
  return Date.now();
}
