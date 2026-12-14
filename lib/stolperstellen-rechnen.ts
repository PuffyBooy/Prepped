/**
 * Ausbau interaktiv · „Hinweis auf Stolperstellen“ (Schalter „stolperstellen“) – die reine Rechnung, ohne Datenbank
 * (läuft am Server, getestet in tests/einheit/stolperstellen.test.ts):
 *   - welche Aufgabe einer Lernseite welche Nummer hat („Aufgabe 4“, „Aufgabe 4b“),
 *   - aus den Antwort-Zahlen (aufgabe_antwort, ohne Namen) die Aufgaben mit vielen Fehlern – erst ab MIN_ANTWORTEN,
 *   - „meistens …“: die häufigste Fehlerart (Regeln aus lib/fehler-diagnose.ts bzw. lib/fehlerarten.ts, ohne KI).
 */
import { einzelBlock, UEBUNGS_TYPEN, type Block } from "@/lib/bloecke";
import { FEHLERARTEN } from "@/lib/fehlerarten";
import type { Sprache } from "@/lib/sprache";

/** Erst ab so vielen Antworten (verschiedene Personen) auf eine Aufgabe zeigen wir etwas – sonst wäre jemand erkennbar */
export const MIN_ANTWORTEN = 5;
/** Ab diesem Anteil falscher Antworten (beim ersten Versuch) ist eine Aufgabe eine Stolperstelle */
export const MIN_QUOTE = 0.4;
/** Höchstens so viele Stolperstellen je Kurs */
export const MAX_STELLEN = 3;

/** Namen der Fehlerarten (Schlüssel aus fehlerDiagnose bzw. fehlerartErkennen) */
const NAMEN: Record<Sprache, Record<string, string>> = {
  de: {
    leer: "leer gelassen",
    vorzeichen: "Vorzeichen",
    zehnerpotenz: "Komma und Zehnerstellen",
    kehrwert: "Bruch verkehrt (Kehrwert)",
    halb_doppelt: "halb oder doppelt",
    teilergebnis: "Zwischenergebnis statt Endergebnis",
    ziffern: "Zahlendreher",
    runden: "Runden",
    gross_klein: "Groß- und Kleinschreibung",
    umlaut: "Umlaute",
    akzent: "Akzente",
    artikel: "Artikel",
    endung: "Endungen",
    buchstaben_vertauscht: "Tippfehler",
    tippfehler: "Tippfehler",
    mischglied: "Mischglied (binomische Formel)",
    mischglied_vorzeichen: "Vorzeichen im Mischglied",
  },
  en: {
    leer: "left blank",
    vorzeichen: "sign errors",
    zehnerpotenz: "decimal point / powers of ten",
    kehrwert: "fraction upside down (reciprocal)",
    halb_doppelt: "half or double",
    teilergebnis: "intermediate result instead of final answer",
    ziffern: "swapped digits",
    runden: "rounding",
    gross_klein: "capitalisation",
    umlaut: "umlauts",
    akzent: "accents",
    artikel: "articles",
    endung: "endings",
    buchstaben_vertauscht: "typos",
    tippfehler: "typos",
    mischglied: "middle term (binomial formula)",
    mischglied_vorzeichen: "sign of the middle term",
    komma: "decimal point / powers of ten",
    faktor2: "half or double",
    rechenfehler: "calculation slips",
    endungen: "endings",
    rechtschreibung: "spelling",
    verwechslung: "mix-ups",
  },
};

/** Lesbarer Name einer Fehlerart – oder null, wenn unbekannt */
export function fehlerName(art: string | null | undefined, sprache: Sprache = "de"): string | null {
  if (!art) return null;
  const n = NAMEN[sprache][art] ?? NAMEN.de[art];
  if (n) return n;
  return art in FEHLERARTEN ? FEHLERARTEN[art as keyof typeof FEHLERARTEN].name : null;
}

/** Bausteine, deren Aufgaben gezählt werden (Übungen und die Ablese-Fragen der Grafiken) */
const ZAEHLT = new Set<string>([...UEBUNGS_TYPEN, "geometrie", "diagramm"]);

/**
 * Beschriftung einer Aufgabe auf der Seite: die n-te Übung heißt „Aufgabe n“; hat eine Übung mehrere Teile (Quiz mit
 * mehreren Fragen, Rechnen mit mehreren Aufgaben, Lücken …), bekommt der Teil einen Buchstaben („Aufgabe 4b“).
 * mehrteilig: Bausteine, bei denen Antworten mit nr > 0 vorkommen (für Lückentexte u. Ä., die als Ganzes zählen).
 */
export function aufgabenNummern(bloecke: Block[], mehrteilig: Set<string> = new Set()) {
  const nummer = new Map<string, number>();
  const teile = new Map<string, boolean>();
  let n = 0;
  for (const b of bloecke) {
    if (!ZAEHLT.has(b.typ)) continue;
    nummer.set(b.id, ++n);
    const e = einzelBlock(b, 1);
    teile.set(b.id, mehrteilig.has(b.id) || Boolean(e && !e.ganz));
  }
  return (blockId: string, nr: number): string | null => {
    const z = nummer.get(blockId);
    if (!z) return null;
    if (!teile.get(blockId) || nr < 0 || nr > 25) return String(z);
    return `${z}${String.fromCharCode(97 + nr)}`;
  };
}

/** Eine Zeile der Auswertung: so viele Antworten mit diesem Ergebnis (richtig, Fehlerart) auf diese Aufgabe */
export type AntwortZahl = { quelle: string; blockId: string; nr: number; richtig: boolean; fehlerart: string | null; anzahl: number };

export type Stelle = { quelle: string; blockId: string; nr: number; antworten: number; falsch: number; prozent: number; meistens: string | null };

/**
 * Stolperstellen aus den Zahlen: je Aufgabe Antworten und falsche zusammenzählen, nur ab minAntworten und ab minQuote,
 * die schlimmsten zuerst. „meistens“ = häufigste Fehlerart, wenn sie mindestens 2-mal und bei mindestens einem Drittel
 * der falschen Antworten vorkommt.
 */
export function stellenAuswerten(zeilen: AntwortZahl[], opt: { minAntworten?: number; minQuote?: number; max?: number } = {}): Stelle[] {
  const minAntworten = opt.minAntworten ?? MIN_ANTWORTEN;
  const minQuote = opt.minQuote ?? MIN_QUOTE;
  const max = opt.max ?? MAX_STELLEN;
  const je = new Map<string, { quelle: string; blockId: string; nr: number; antworten: number; falsch: number; arten: Map<string, number> }>();
  for (const z of zeilen) {
    const k = `${z.quelle}\u0000${z.blockId}\u0000${z.nr}`;
    const e = je.get(k) ?? { quelle: z.quelle, blockId: z.blockId, nr: z.nr, antworten: 0, falsch: 0, arten: new Map<string, number>() };
    const n = Math.max(0, Math.round(z.anzahl));
    e.antworten += n;
    if (!z.richtig) {
      e.falsch += n;
      if (z.fehlerart) e.arten.set(z.fehlerart, (e.arten.get(z.fehlerart) ?? 0) + n);
    }
    je.set(k, e);
  }
  return [...je.values()]
    .filter((e) => e.antworten >= minAntworten && e.falsch / e.antworten >= minQuote)
    .map((e) => {
      const [art, wie] = [...e.arten.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] ?? [null, 0];
      return {
        quelle: e.quelle,
        blockId: e.blockId,
        nr: e.nr,
        antworten: e.antworten,
        falsch: e.falsch,
        prozent: Math.round((e.falsch / e.antworten) * 100),
        meistens: art && wie >= 2 && wie * 3 >= e.falsch ? art : null,
      };
    })
    .sort((a, b) => b.prozent - a.prozent || b.antworten - a.antworten || a.quelle.localeCompare(b.quelle))
    .slice(0, max);
}

/**
 * Klassen-Puls (Schalter „klassen_puls“): welche Zeile zeigen wir? je Fach die Zahl der Personen, die heute geübt
 * haben. Nur wenn die Klasse/Gruppe mindestens PULS_MIN_PERSONEN (mitgezählte) Personen hat und mindestens
 * PULS_MIN_ZAHL geübt haben – sonst null (damit niemand erkennbar ist). Bei Gleichstand das Fach mit dem kleineren Namen.
 */
export const PULS_MIN_PERSONEN = 5;
export const PULS_MIN_ZAHL = 3;
export function pulsWaehlen(personen: number, jeFach: { fach: string; anzahl: number }[]): { fach: string; anzahl: number } | null {
  if (personen < PULS_MIN_PERSONEN) return null;
  const beste = [...jeFach].filter((f) => f.anzahl >= PULS_MIN_ZAHL).sort((a, b) => b.anzahl - a.anzahl || a.fach.localeCompare(b.fach))[0];
  return beste ? { fach: beste.fach, anzahl: Math.min(beste.anzahl, personen) } : null;
}
