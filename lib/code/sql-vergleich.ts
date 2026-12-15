/**
 * SQL-Übung (Schalter sql_uebung): Ergebnis der Schüler:innen mit dem der Musterlösung vergleichen – rein, ohne
 * Datenbank (Einheitentest tests/einheit/sql.ts). Die Texte zu den Hinweisen stehen in components/bloecke/sql-texte.ts.
 *
 *   - Spaltennamen zählen nicht (AS anzahl oder count – egal), nur die Anzahl der Spalten.
 *   - Zahlen werden normalisiert verglichen („2“ = „2.0“ = „2.000000000001“ bis auf 9 Nachkommastellen).
 *   - Ohne `reihenfolge` als Menge mit Vielfachheit; mit `reihenfolge` zusätzlich Zeile für Zeile
 *     („Reihenfolge stimmt nicht – fehlt ORDER BY?“, wenn nur die Reihenfolge abweicht).
 */
import type { SqlErgebnis, SqlFehler, SqlTabelle } from "./ausfuehren";

export type Zelle = string | null;
export type VergleichTabelle = { spalten: string[]; zeilen: Zelle[][]; anzahl?: number };

export type SqlHinweis =
  | { art: "spalten"; ich: number; soll: number; namen: string[] }
  | { art: "zeilen"; ich: number; soll: number }
  | { art: "fehlen"; zeilen: string[]; mehr: number }
  | { art: "zuviel"; zeilen: string[]; mehr: number }
  | { art: "reihenfolge" };

export type SqlVergleich = { ok: boolean; hinweise: SqlHinweis[] };

/** höchstens so viele fehlende bzw. überzählige Zeilen zeigen */
export const MAX_BEISPIELE = 3;

const ZAHL = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

/** Zelle für den Vergleich: Zahlen kanonisch, Text ohne Leerzeichen am Ende (CHAR(n)), NULL eigen */
export function zelleNormal(z: Zelle): string {
  if (z === null || z === undefined) return "\u0000NULL";
  const t = String(z).trimEnd();
  if (ZAHL.test(t.trim())) {
    const n = Number(t.trim());
    if (Number.isFinite(n)) {
      const r = Math.round(n * 1e9) / 1e9;
      return "#" + String(Object.is(r, -0) ? 0 : r);
    }
  }
  return "s" + t;
}

function schluessel(zeile: Zelle[]): string {
  return JSON.stringify(zeile.map(zelleNormal));
}

/** Zeile zum Anzeigen: (3AHIT, 3, NULL) – lange Zellen gekürzt */
export function zeileText(zeile: Zelle[]): string {
  return `(${zeile.map((z) => (z === null ? "NULL" : z.length > 40 ? z.slice(0, 39) + "…" : z)).join(", ")})`;
}

function zaehlen(zeilen: Zelle[][]): Map<string, { n: number; zeile: Zelle[] }> {
  const m = new Map<string, { n: number; zeile: Zelle[] }>();
  for (const z of zeilen) {
    const k = schluessel(z);
    const e = m.get(k);
    if (e) e.n++;
    else m.set(k, { n: 1, zeile: z });
  }
  return m;
}

/** Zeilen aus `a`, die in `b` fehlen (mit Vielfachheit), in der Reihenfolge von `a` */
function differenz(a: Zelle[][], b: Zelle[][]): Zelle[][] {
  const rest = zaehlen(b);
  const aus: Zelle[][] = [];
  for (const z of a) {
    const e = rest.get(schluessel(z));
    if (e && e.n > 0) e.n--;
    else aus.push(z);
  }
  return aus;
}

export function sqlVergleichen(ich: VergleichTabelle, soll: VergleichTabelle, reihenfolge = false): SqlVergleich {
  const hinweise: SqlHinweis[] = [];
  const nIch = ich.anzahl ?? ich.zeilen.length;
  const nSoll = soll.anzahl ?? soll.zeilen.length;
  if (ich.spalten.length !== soll.spalten.length) {
    hinweise.push({ art: "spalten", ich: ich.spalten.length, soll: soll.spalten.length, namen: soll.spalten });
    if (nIch !== nSoll) hinweise.push({ art: "zeilen", ich: nIch, soll: nSoll });
    return { ok: false, hinweise };
  }
  if (nIch !== nSoll) hinweise.push({ art: "zeilen", ich: nIch, soll: nSoll });
  const fehlen = differenz(soll.zeilen, ich.zeilen);
  const zuviel = differenz(ich.zeilen, soll.zeilen);
  if (fehlen.length) hinweise.push({ art: "fehlen", zeilen: fehlen.slice(0, MAX_BEISPIELE).map(zeileText), mehr: Math.max(0, fehlen.length - MAX_BEISPIELE) });
  if (zuviel.length) hinweise.push({ art: "zuviel", zeilen: zuviel.slice(0, MAX_BEISPIELE).map(zeileText), mehr: Math.max(0, zuviel.length - MAX_BEISPIELE) });
  if (!hinweise.length && reihenfolge && ich.zeilen.some((z, i) => schluessel(z) !== schluessel(soll.zeilen[i] ?? []))) hinweise.push({ art: "reihenfolge" });
  return { ok: hinweise.length === 0, hinweise };
}

/* ---------------------- Lauf-Ergebnisse auswerten (Prüfen) ---------------------- */

/** Die Tabelle, die verglichen wird: mit Prüf-Abfrage deren Ergebnis, sonst die letzte Ergebnistabelle mit Spalten */
export function zielTabelle(e: Extract<SqlErgebnis, { art: "ok" }>, mitPruefung: boolean): SqlTabelle | { fehler: SqlFehler } | null {
  if (mitPruefung) return e.nachher[0] ?? null;
  for (let i = e.ergebnisse.length - 1; i >= 0; i--) if (e.ergebnisse[i].spalten.length) return e.ergebnisse[i];
  return null;
}

export type SqlUrteil =
  | { art: "vergleich"; ok: boolean; hinweise: SqlHinweis[] }
  /** eigenes SQL mit Fehler (steht schon beim Ergebnis) */
  | { art: "fehler"; fehler: SqlFehler }
  /** keine Ergebnistabelle (z. B. nur UPDATE ohne Prüf-Abfrage) */
  | { art: "keineTabelle" }
  /** Beispiel-Datenbank, Musterlösung oder Prüf-Abfrage kaputt (Sache der Lehrkraft) */
  | { art: "musterKaputt"; fehler: SqlFehler | null }
  | { art: "zeit" }
  | { art: "kaputt" };

/** Ein Prüf-Lauf: eigenes Ergebnis `ich` gegen das der Musterlösung `soll` */
export function sqlBewerten(ich: SqlErgebnis, soll: SqlErgebnis, mitPruefung: boolean, reihenfolge: boolean): SqlUrteil {
  if (ich.art === "zeit") return { art: "zeit" };
  if (ich.art === "kaputt") return { art: "kaputt" };
  if (soll.art !== "ok") return soll.art === "zeit" ? { art: "zeit" } : { art: "kaputt" };
  if (soll.schemaFehler || soll.fehler) return { art: "musterKaputt", fehler: soll.schemaFehler ?? soll.fehler };
  const sollT = zielTabelle(soll, mitPruefung);
  if (!sollT || "fehler" in sollT) return { art: "musterKaputt", fehler: sollT && "fehler" in sollT ? sollT.fehler : null };
  if (ich.schemaFehler) return { art: "musterKaputt", fehler: ich.schemaFehler };
  if (ich.fehler) return { art: "fehler", fehler: ich.fehler };
  const ichT = zielTabelle(ich, mitPruefung);
  if (!ichT) return { art: "keineTabelle" };
  if ("fehler" in ichT) return { art: "fehler", fehler: ichT.fehler };
  const v = sqlVergleichen(ichT, sollT, reihenfolge);
  return { art: "vergleich", ...v };
}
