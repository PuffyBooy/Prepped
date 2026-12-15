/**
 * Lernseiten-Baustein „sql“ (Schalter sql_uebung, Datenbanken Etappe 2): SQL gegen eine Beispiel-Datenbank schreiben,
 * ausführen und mit der Musterlösung vergleichen. Die Datenbank (PGlite, echtes Postgres) läuft nur im Browser
 * (lib/code/ausfuehren.ts sqlAusfuehren → abgeschotteter Rahmen). Verglichen wird in lib/code/sql-vergleich.ts.
 *
 * Schema (lib/bloecke.ts nimmt es in blockSchema auf), leerer Baustein, Säubern, KI-Schema und KI-Übernahme sowie der
 * Text-Ersatz (Tutor, Suche, Export, Anzeige bei Schalter aus). Ohne Abhängigkeit von lib/bloecke.ts.
 *
 *   schema     Beispiel-Datenbank als SQL (CREATE TABLE + INSERT), läuft vor jedem Lauf in einer frischen Datenbank
 *   start      SQL, das am Anfang im Feld steht
 *   loesung    Musterlösung (Pflicht für die KI); ihr Ergebnis ist der Maßstab beim Prüfen
 *   pruefung   optional: SELECT, das nach dem Code läuft (für UPDATE/INSERT/DELETE/CREATE-Aufgaben) – dann wird
 *              dessen Ergebnis verglichen statt der letzten Ergebnistabelle
 *   reihenfolge true = die Reihenfolge der Zeilen zählt (ORDER BY verlangt); sonst als Menge (mit Vielfachheit)
 */
import { z } from "zod";
import { codeZaun, MAX_TIPPS } from "./baustein";

const id = z.string().min(1).max(40);
const kurz = z.string().max(300);
const md = z.string().max(30_000);

export const MAX_SQL = 20_000;
export const MAX_SQL_SCHEMA = 60_000;
export const MAX_SQL_PRUEFUNG = 4000;

export const sqlBlockSchema = z.object({
  id,
  typ: z.literal("sql"),
  titel: kurz,
  text: md,
  schema: z.string().max(MAX_SQL_SCHEMA),
  start: z.string().max(MAX_SQL),
  loesung: z.string().max(MAX_SQL),
  pruefung: z.string().max(MAX_SQL_PRUEFUNG),
  reihenfolge: z.boolean(),
  tipps: z.array(z.string().max(1000)).max(MAX_TIPPS),
});
export type SqlBlock = z.infer<typeof sqlBlockSchema>;

/** Beispiel-Datenbank einer Schule (Klassen, Schüler:innen, Noten) – Vorlage im Baukasten */
export const SCHUL_DB = `CREATE TABLE klasse (
  id        INTEGER PRIMARY KEY,
  name      VARCHAR(10) NOT NULL,
  vorstand  VARCHAR(40)
);

CREATE TABLE schueler (
  id        INTEGER PRIMARY KEY,
  vorname   VARCHAR(30) NOT NULL,
  nachname  VARCHAR(30) NOT NULL,
  klasse_id INTEGER REFERENCES klasse(id)
);

CREATE TABLE note (
  schueler_id INTEGER REFERENCES schueler(id),
  fach        VARCHAR(20) NOT NULL,
  note        INTEGER CHECK (note BETWEEN 1 AND 5)
);

INSERT INTO klasse VALUES
  (1, '3AHIT', 'Huber'),
  (2, '3BHIT', 'Gruber'),
  (3, '4AHIT', 'Wagner');

INSERT INTO schueler VALUES
  (1, 'Lena', 'Berger', 1),
  (2, 'Jonas', 'Fischer', 1),
  (3, 'Mia', 'Hofer', 1),
  (4, 'Paul', 'Moser', 2),
  (5, 'Sara', 'Leitner', 2),
  (6, 'Elias', 'Pichler', 3),
  (7, 'Anna', 'Steiner', 3),
  (8, 'David', 'Wimmer', 3),
  (9, 'Laura', 'Auer', 3);

INSERT INTO note VALUES
  (1, 'Mathematik', 2), (1, 'Deutsch', 1), (2, 'Mathematik', 4), (2, 'Deutsch', 3),
  (3, 'Mathematik', 1), (4, 'Mathematik', 3), (5, 'Deutsch', 2), (6, 'Mathematik', 5),
  (7, 'Deutsch', 2), (8, 'Mathematik', 2), (9, 'Deutsch', 1);
`;

export function leereSql(blockId: string): SqlBlock {
  return {
    id: blockId,
    typ: "sql",
    titel: "Schüler:innen pro Klasse",
    text: "Wie viele Schüler:innen sind in jeder Klasse? Gib den **Klassennamen** und die **Anzahl** aus, sortiert nach dem Klassennamen.",
    schema: SCHUL_DB,
    start: "SELECT *\nFROM schueler;\n",
    loesung: "SELECT k.name, COUNT(*) AS anzahl\nFROM klasse k\nJOIN schueler s ON s.klasse_id = k.id\nGROUP BY k.name\nORDER BY k.name;\n",
    pruefung: "",
    reihenfolge: true,
    tipps: [
      "Du brauchst Daten aus zwei Tabellen: Verbinde `schueler` und `klasse` mit `JOIN` über `klasse_id`.",
      "Mit `GROUP BY k.name` bekommst du eine Zeile pro Klasse – `COUNT(*)` zählt die Zeilen jeder Gruppe.",
      "Zum Schluss sortieren: `ORDER BY k.name`.",
    ],
  };
}

/** Zeilenenden vereinheitlichen, Tabs → 4 Leerzeichen, Länge begrenzen */
export function sqlNormal(s: string, max = MAX_SQL): string {
  return (s ?? "").replace(/\r\n?/g, "\n").replace(/\t/g, "    ").slice(0, max);
}

/** Säubern (KI, Baukasten): leere Tipps weg; ohne Start- und Lösungs-SQL → null */
export function sqlSaeubern(b: SqlBlock): SqlBlock | null {
  const start = sqlNormal(b.start ?? "");
  const loesung = sqlNormal(b.loesung ?? "");
  if (!start.trim() && !loesung.trim()) return null;
  return {
    ...b,
    titel: (b.titel ?? "").trim().slice(0, 300),
    text: (b.text ?? "").slice(0, 30_000),
    schema: sqlNormal(b.schema ?? "", MAX_SQL_SCHEMA),
    start,
    loesung,
    pruefung: sqlNormal(b.pruefung ?? "", MAX_SQL_PRUEFUNG).trim(),
    reihenfolge: b.reihenfolge === true,
    tipps: (b.tipps ?? []).map((t) => (t ?? "").trim().slice(0, 1000)).filter(Boolean).slice(0, MAX_TIPPS),
  };
}

/* ------------------------ Tabellen aus dem Schema (ohne Datenbank) ------------------------ */

export type SchemaTabelle = { name: string; spalten: string[] };

/** Kommentare (-- … und /* … *\/) weg, Texte in '…' bleiben unangetastet */
function ohneKommentare(sql: string): string {
  return sql.replace(/('(?:''|[^'])*')|--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/g, (m, text: string | undefined) => text ?? " ");
}

/**
 * Tabellen und Spalten aus den CREATE TABLE-Anweisungen lesen – für den Text-Ersatz und den Tutor (kein Parser, nur
 * fürs Lesen; die Seite fragt die echte Datenbank über information_schema).
 */
export function sqlTabellenAusSchema(schema: string): SchemaTabelle[] {
  const s = ohneKommentare(schema ?? "");
  const aus: SchemaTabelle[] = [];
  const re = /create\s+(?:temp(?:orary)?\s+)?table\s+(?:if\s+not\s+exists\s+)?((?:"[^"]+"|[\w$]+)(?:\.(?:"[^"]+"|[\w$]+))?)\s*\(/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    // Körper bis zur passenden Klammer
    let tiefe = 1;
    let i = re.lastIndex;
    let inText = false;
    for (; i < s.length && tiefe > 0; i++) {
      const c = s[i];
      if (c === "'") inText = !inText;
      else if (!inText && c === "(") tiefe++;
      else if (!inText && c === ")") tiefe--;
    }
    const koerper = s.slice(re.lastIndex, i - 1);
    re.lastIndex = i;
    const teile: string[] = [];
    let t = 0;
    let anfang = 0;
    inText = false;
    for (let j = 0; j < koerper.length; j++) {
      const c = koerper[j];
      if (c === "'") inText = !inText;
      else if (!inText && c === "(") t++;
      else if (!inText && c === ")") t--;
      else if (!inText && c === "," && t === 0) {
        teile.push(koerper.slice(anfang, j));
        anfang = j + 1;
      }
    }
    teile.push(koerper.slice(anfang));
    const spalten = teile
      .map((x) => x.trim())
      .filter((x) => x && !/^(constraint|primary|foreign|unique|check|exclude|like)\b/i.test(x))
      .map((x) => (/^("[^"]+"|[\w$]+)/.exec(x)?.[1] ?? "").replace(/"/g, ""))
      .filter(Boolean);
    const name = m[1].split(".").pop()!.replace(/"/g, "");
    aus.push({ name, spalten });
  }
  return aus;
}

/** Text-Ersatz: Aufgabe, Tabellen der Beispiel-Datenbank, Startcode, Tipps, Musterlösung */
export function sqlText(b: SqlBlock): string {
  const zeilen = [`**SQL-Übung${b.titel?.trim() ? `: ${b.titel.trim()}` : ""}**`];
  if (b.text?.trim()) zeilen.push("", b.text.trim());
  const tabellen = sqlTabellenAusSchema(b.schema ?? "");
  if (tabellen.length) zeilen.push("", "Tabellen der Beispiel-Datenbank:", ...tabellen.map((t) => `- \`${t.name}\` (${t.spalten.join(", ")})`));
  if (b.start?.trim() && b.start.trim() !== b.loesung?.trim()) zeilen.push("", "Start:", "", codeZaun(b.start, "sql"));
  if (b.tipps?.length) zeilen.push("", "Tipps:", ...b.tipps.map((t, i) => `${i + 1}. ${t}`));
  if (b.loesung?.trim()) zeilen.push("", "Musterlösung:", "", codeZaun(b.loesung, "sql"));
  return zeilen.join("\n").trim();
}

/* ------------------------------ KI ------------------------------ */

/** KI-Schema (lib/ki-bau.ts SQL_TEXT) */
export const sqlKiSchema = z.object({
  typ: z.literal("sql"),
  titel: z.string(),
  text: z.string(),
  schema: z.string(),
  start: z.string(),
  loesung: z.string(),
  pruefung: z.string(),
  reihenfolge: z.boolean(),
  tipps: z.array(z.string()),
});

/**
 * KI-Baustein übernehmen: nur mit Musterlösung und Beispiel-Datenbank. Ob die Musterlösung läuft, prüft erst der
 * Browser (der Server führt kein SQL der KI aus); läuft sie nicht, sagt die Seite beim Prüfen Bescheid.
 */
export function sqlAusKi(k: z.infer<typeof sqlKiSchema>, blockId: string): SqlBlock | null {
  if (!k.loesung?.trim() || !k.schema?.trim()) return null;
  const b = sqlSaeubern({ id: blockId, typ: "sql", titel: k.titel, text: k.text, schema: k.schema, start: k.start ?? "", loesung: k.loesung, pruefung: k.pruefung ?? "", reihenfolge: !!k.reihenfolge, tipps: k.tipps ?? [] });
  if (!b) return null;
  const g = sqlBlockSchema.safeParse(b);
  return g.success ? g.data : null;
}
