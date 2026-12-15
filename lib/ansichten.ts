import { bloeckeFlach, istLayout, type Block, type LayoutBlock, type SeitenBlock } from "@/lib/bloecke";
import type { FachTyp } from "@/lib/fach-typ";

/**
 * Etappe 10: Ansichten einer Lernseite (Schalter lernseiten_ansichten). Alle Ansichten zeigen dieselben gespeicherten
 * Bausteine, nur anders angeordnet:
 *   spickzettel – kompakt: ein Kärtchen pro Abschnitt, Text als Stichpunkte, Merkkästen
 *   kapitel     – Lesefluss mit Inhaltsverzeichnis (wie bisher, alle Bausteine)
 *   zeitstrahl  – Abschnitte mit Datum/Jahreszahl auf einer senkrechten Achse
 * Wo die Struktur fehlt (z. B. keine Jahreszahlen), ist die Ansicht nicht wählbar (ausgegraut).
 * Diese Datei läuft im Browser und am Server.
 */

export const ANSICHTEN = ["spickzettel", "kapitel", "zeitstrahl"] as const;
export type Ansicht = (typeof ANSICHTEN)[number];

export const ANSICHT_NAME: Record<Ansicht, string> = { spickzettel: "Spickzettel", kapitel: "Kapitel", zeitstrahl: "Zeitstrahl" };

export function istAnsicht(s: unknown): s is Ansicht {
  return typeof s === "string" && (ANSICHTEN as readonly string[]).includes(s);
}

/** Standard-Ansicht je Fach-Typ (wenn weder die Person gewählt noch die KI etwas vorgeschlagen hat) */
export const FACH_TYP_ANSICHT: Record<FachTyp, Ansicht> = {
  sprache: "kapitel",
  mathe_naturwiss: "spickzettel",
  informatik: "kapitel",
  text_gesellschaft: "zeitstrahl",
  sonstiges: "kapitel",
};

/** Ein Abschnitt der Seite: alles unter einer Überschrift (oder ein Abschnitt-Layout-Block) */
export type Abschnitt = {
  /** Überschrift (leer beim Anfang vor der ersten Überschrift) */
  titel: string;
  /** woher der Titel kommt: Überschrift-Block, Abschnitt-Layout oder keiner (Anfang) */
  kopf: "ueberschrift" | "abschnitt" | null;
  /** Inhalt ohne die Überschrift selbst; bei kopf „abschnitt“ die Kinder des Layout-Blocks */
  bloecke: SeitenBlock[];
  /** der Layout-Block selbst (nur bei kopf „abschnitt“) */
  layout: LayoutBlock | null;
  /** Datum oder Jahreszahl („28.6.1914“, „1917“, „19. Jh.“) – aus dem Titel oder dem Anfang des ersten Texts */
  datum: string | null;
  /** Titel ohne das Datum */
  kurzTitel: string;
};

/** Die Seite in Abschnitte teilen: an Überschriften und Abschnitt-Layouts der obersten Ebene */
export function abschnitteAus(bloecke: SeitenBlock[]): Abschnitt[] {
  const aus: Abschnitt[] = [];
  let akt: Abschnitt | null = null;
  const neu = (titel: string, kopf: Abschnitt["kopf"], layout: LayoutBlock | null = null): Abschnitt => ({ titel, kopf, bloecke: [], layout, datum: null, kurzTitel: titel });
  for (const b of bloecke) {
    if (b.typ === "ueberschrift") {
      akt = neu(b.text, "ueberschrift");
      aus.push(akt);
    } else if (istLayout(b) && b.typ === "abschnitt") {
      const a = neu(b.titel, "abschnitt", b);
      a.bloecke = b.bloecke;
      aus.push(a);
      akt = null;
    } else {
      if (!akt) {
        akt = neu("", null);
        aus.push(akt);
      }
      akt.bloecke.push(b);
    }
  }
  for (const a of aus) {
    const imTitel = datumAus(a.titel);
    if (imTitel) {
      a.datum = imTitel.datum;
      a.kurzTitel = imTitel.rest || a.titel;
      continue;
    }
    // sonst: Jahreszahl ganz am Anfang des ersten Texts („1917 treten die USA …“)
    const text = bloeckeFlach(a.bloecke).find((x) => x.typ === "text");
    const anfang = text && text.typ === "text" ? text.md.trim().slice(0, 60) : "";
    const imText = datumAus(anfang);
    if (a.titel && imText && imText.stelle <= 12) a.datum = imText.datum;
  }
  return aus;
}

const MONAT = "(?:Jän(?:ner)?|Jan(?:uar)?|Feb(?:ruar)?|März|Mär|Apr(?:il)?|Mai|Juni?|Juli?|Aug(?:ust)?|Sept?(?:ember)?|Okt(?:ober)?|Nov(?:ember)?|Dez(?:ember)?)\\.?";
const JAHR = "(?:1\\d{3}|20\\d{2})";
const CHR = "(?:\\s?(?:v\\.|n\\.)\\s?Chr\\.?)";
const DATUM_MUSTER = [
  // 28.6.1914, 28. 6. 1914
  new RegExp(`\\b\\d{1,2}\\.\\s?\\d{1,2}\\.\\s?${JAHR}\\b`),
  // 28. Juni 1914, Sept. 1914
  new RegExp(`(?:\\b\\d{1,2}\\.\\s?)?\\b${MONAT}\\s${JAHR}\\b`),
  // 19. Jahrhundert, 19. Jh.
  /\b\d{1,2}\.\s?(?:Jahrhundert|Jhdt\.?|Jh\.)/,
  // 44 v. Chr., 800 n. Chr.
  new RegExp(`\\b\\d{1,4}${CHR}`),
  // 1914–1918, 1917
  new RegExp(`\\b${JAHR}(?:\\s?[–-]\\s?(?:${JAHR}|\\d{2}))?(?!\\d|\\s?(?:km|m|kg|g|€|%|cm|mm|l)\\b)`),
];

/** Datum/Jahreszahl in einem Text finden: { datum, rest (Text ohne Datum), stelle (Position) } */
export function datumAus(text: string): { datum: string; rest: string; stelle: number } | null {
  for (const m of DATUM_MUSTER) {
    const r = m.exec(text);
    if (!r) continue;
    const rest = (text.slice(0, r.index) + text.slice(r.index + r[0].length))
      .replace(/\(\s*\)/g, "")
      .replace(/^[\s:–—,.-]+|[\s:–—,(-]+$/g, "")
      .replace(/\s{2,}/g, " ")
      .trim();
    return { datum: r[0].trim(), rest, stelle: r.index };
  }
  return null;
}

/** Bausteine, die Spickzettel und Zeitstrahl kompakt zeigen; alles andere (Übungen, Medien) kommt in „Üben & Material“ */
export function istKurz(b: Block): boolean {
  return b.typ === "text" || b.typ === "kasten" || b.typ === "ueberschrift";
}

export type Verfuegbar = Record<Ansicht, { an: boolean; grund: string }>;

/** Welche Ansichten passen zu dieser Seite? Kapitel geht immer. */
export function ansichtenPruefen(bloecke: SeitenBlock[]): Verfuegbar & { datiert: number; abschnitte: number } {
  const abschnitte = abschnitteAus(bloecke);
  const flach = bloeckeFlach(bloecke);
  const datiert = abschnitte.filter((a) => a.datum).length;
  const kurz = flach.filter((b) => b.typ === "text" || b.typ === "kasten").length;
  return {
    kapitel: { an: true, grund: "" },
    spickzettel: { an: kurz > 0, grund: kurz > 0 ? "" : "Auf dieser Seite gibt es keinen Text für einen Spickzettel." },
    zeitstrahl: { an: datiert >= 3, grund: datiert >= 3 ? "" : "Für den Zeitstrahl braucht die Seite mindestens drei Abschnitte mit Jahreszahl oder Datum." },
    datiert,
    abschnitte: abschnitte.filter((a) => a.titel).length,
  };
}

/**
 * Vorschlag ohne KI (wenn die KI keinen gemacht hat): viele Jahreszahlen → Zeitstrahl; viele kurze Regeln/Kästen
 * oder Mathe/Naturwissenschaften → Spickzettel; sonst Kapitel.
 */
export function ansichtVorschlagen(bloecke: SeitenBlock[], typ: FachTyp | null = null): Ansicht {
  const p = ansichtenPruefen(bloecke);
  if (p.zeitstrahl.an && p.datiert * 2 >= p.abschnitte) return "zeitstrahl";
  const flach = bloeckeFlach(bloecke);
  const texte = flach.filter((b): b is Extract<Block, { typ: "text" }> => b.typ === "text");
  const kaesten = flach.filter((b) => b.typ === "kasten").length;
  const schnitt = texte.length ? texte.reduce((s, t) => s + t.md.length, 0) / texte.length : 0;
  if (p.spickzettel.an && (typ === "mathe_naturwiss" || (kaesten >= 3 && schnitt < 400))) return "spickzettel";
  return "kapitel";
}

/** Mit welcher Ansicht startet die Seite? Gewählt → KI-Vorschlag → Standard des Fach-Typs → Kapitel (jeweils nur, wenn möglich) */
export function startAnsicht(o: { gewaehlt: string | null; vorschlag: string | null; typ: FachTyp; verfuegbar: Verfuegbar }): Ansicht {
  for (const a of [o.gewaehlt, o.vorschlag, FACH_TYP_ANSICHT[o.typ]]) if (istAnsicht(a) && o.verfuegbar[a].an) return a;
  return "kapitel";
}

/* ------------------------------ Stichpunkte ------------------------------ */

export type Stichpunkt = { art: "punkt" | "block"; md: string };

/** Abkürzungen, nach denen kein Satz endet */
const ABKUERZUNG = new Set(["z", "b", "d", "h", "u", "a", "o", "s", "v", "n", "bzw", "usw", "vgl", "ca", "nr", "chr", "etc", "ggf", "evtl", "jh", "jhdt", "bspw", "bsp", "inkl", "sog", "st", "dr", "mio", "mrd", "abb", "zb", "dh"]);

function saetze(text: string): string[] {
  const aus: string[] = [];
  let start = 0;
  const re = /[.!?]\s+(?=[A-ZÄÖÜ„"(])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const vorher = text.slice(start, m.index + 1);
    const wort = /([A-Za-zÄÖÜäöüß]+)\.$/.exec(vorher)?.[1]?.toLowerCase();
    // nicht nach Abkürzungen und nicht mitten in einer Formel ($…$)
    if ((wort && ABKUERZUNG.has(wort)) || (vorher.split("$").length - 1) % 2 === 1 || /\d\.$/.test(vorher)) continue;
    aus.push(vorher.trim());
    start = m.index + m[0].length;
  }
  const rest = text.slice(start).trim();
  if (rest) aus.push(rest);
  return aus;
}

/** Markdown-Text als Stichpunkte: Listen bleiben Listen, Absätze werden in Sätze geteilt; Formeln/Tabellen bleiben ganz */
export function stichpunkte(md: string): Stichpunkt[] {
  const aus: Stichpunkt[] = [];
  for (const absatz of md.split(/\n\s*\n/)) {
    const a = absatz.trim();
    if (!a) continue;
    if (/\$\$|^\s*\||^\s*```|^\s*>/m.test(a)) {
      aus.push({ art: "block", md: a });
      continue;
    }
    let fliess: string[] = [];
    const fliessWeg = () => {
      if (fliess.length) for (const s of saetze(fliess.join(" "))) aus.push({ art: "punkt", md: s });
      fliess = [];
    };
    for (const zeile of a.split("\n")) {
      const liste = /^\s*(?:[-*+]|\d+[.)])\s+(.*)$/.exec(zeile);
      const titel = /^\s*#{1,6}\s+(.*)$/.exec(zeile);
      if (liste) {
        fliessWeg();
        aus.push({ art: "punkt", md: liste[1] });
      } else if (titel) {
        fliessWeg();
        aus.push({ art: "punkt", md: `**${titel[1].replace(/\*\*/g, "")}**` });
      } else fliess.push(zeile.trim());
    }
    fliessWeg();
  }
  return aus;
}
