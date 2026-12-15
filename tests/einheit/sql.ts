/**
 * SQL-Übung (Schalter sql_uebung): Baustein-Schema, Säubern, KI-Übernahme, Text-Ersatz (lib/code/sql-baustein.ts),
 * Ergebnis-Vergleich und Bewertung (lib/code/sql-vergleich.ts), Hinweistexte, SQL-Farben.
 *
 *   npx tsx tests/einheit/sql.ts
 */
import assert from "node:assert/strict";
import { leereSql, sqlAusKi, sqlSaeubern, sqlTabellenAusSchema, sqlText, SCHUL_DB } from "@/lib/code/sql-baustein";
import { sqlBewerten, sqlVergleichen, zelleNormal, zielTabelle, type VergleichTabelle } from "@/lib/code/sql-vergleich";
import type { SqlErgebnis, SqlTabelle } from "@/lib/code/ausfuehren";
import { codeStuecke } from "@/lib/code/farben";
import { blockSchema, bloeckeZuText, kiBloeckeUebernehmen, leererBlock } from "@/lib/bloecke";
import { SQL_TEXTE } from "@/components/bloecke/sql-texte";

let fehler = 0;
let anzahl = 0;
function pruefe(beschreibung: string, f: () => void) {
  anzahl++;
  try {
    f();
  } catch (e) {
    fehler++;
    console.error(`✗ ${beschreibung}\n  ${(e as Error).message}`);
  }
}
const de = SQL_TEXTE.de;
const tab = (spalten: string[], zeilen: (string | null)[][]): VergleichTabelle => ({ spalten, zeilen });
const sqlTab = (spalten: string[], zeilen: (string | null)[][]): SqlTabelle => ({ spalten, zeilen, anzahl: zeilen.length, betroffen: null });
type Nachher = Extract<SqlErgebnis, { art: "ok" }>["nachher"];
const ok = (ergebnisse: SqlTabelle[], nachher: Nachher = []): SqlErgebnis => ({ art: "ok", schemaFehler: null, fehler: null, ergebnisse, nachher });

/* ------------------------------ Schema ------------------------------ */

pruefe("leerer Baustein passt zum Schema (auch über leererBlock)", () => {
  assert.ok(blockSchema.safeParse(leereSql("s1")).success);
  const b = leererBlock("sql");
  assert.equal(b.typ, "sql");
  assert.ok(blockSchema.safeParse(b).success);
});

pruefe("Schema: Pflichtfelder und Grenzen", () => {
  const b = leereSql("s1");
  assert.ok(!blockSchema.safeParse({ ...b, reihenfolge: undefined }).success, "reihenfolge fehlt");
  assert.ok(!blockSchema.safeParse({ ...b, schema: "x".repeat(60_001) }).success, "schema zu lang");
  assert.ok(blockSchema.safeParse({ ...b, schema: "x".repeat(60_000) }).success, "schema 60000 erlaubt");
  assert.ok(!blockSchema.safeParse({ ...b, tipps: ["a", "b", "c", "d"] }).success, "höchstens 3 Tipps");
});

pruefe("Vorlage: Schul-Datenbank mit GROUP BY", () => {
  const b = leereSql("s");
  assert.equal(b.schema, SCHUL_DB);
  assert.match(b.loesung, /GROUP BY/);
  assert.equal(b.reihenfolge, true);
  assert.equal(b.tipps.length, 3);
});

pruefe("säubern: CRLF und Tabs, leere Tipps weg, Prüf-Abfrage getrimmt", () => {
  const b = sqlSaeubern({ ...leereSql("x"), start: "SELECT\r\n\t1;", tipps: ["", " a ", "  "], pruefung: "  SELECT * FROM klasse \n" })!;
  assert.equal(b.start, "SELECT\n    1;");
  assert.deepEqual(b.tipps, ["a"]);
  assert.equal(b.pruefung, "SELECT * FROM klasse");
});

pruefe("säubern: ohne Start und Lösung → null", () => {
  assert.equal(sqlSaeubern({ ...leereSql("x"), start: " ", loesung: "" }), null);
});

pruefe("KI: ohne Lösung oder ohne Datenbank kein Baustein, sonst gültig", () => {
  const k = { typ: "sql" as const, titel: "T", text: "A", schema: "CREATE TABLE t (a int);", start: "", loesung: "SELECT * FROM t;", pruefung: "", reihenfolge: false, tipps: ["x"] };
  assert.equal(sqlAusKi({ ...k, loesung: " " }, "a"), null);
  assert.equal(sqlAusKi({ ...k, schema: "" }, "a"), null);
  const b = sqlAusKi(k, "a")!;
  assert.ok(blockSchema.safeParse(b).success);
  const aus = kiBloeckeUebernehmen([k], []);
  assert.equal(aus.length, 1);
  assert.equal(aus[0].typ, "sql");
});

/* ------------------------------ Text-Fassung ------------------------------ */

pruefe("Tabellen aus dem Schema lesen (Kommentare, Constraints, Klammern in CHECK, Anführungszeichen)", () => {
  const t = sqlTabellenAusSchema(SCHUL_DB);
  assert.deepEqual(t, [
    { name: "klasse", spalten: ["id", "name", "vorstand"] },
    { name: "schueler", spalten: ["id", "vorname", "nachname", "klasse_id"] },
    { name: "note", spalten: ["schueler_id", "fach", "note"] },
  ]);
  const x = sqlTabellenAusSchema(`-- CREATE TABLE falsch (a int);
create table if not exists public."Buch" ( "ISBN" char(13), preis numeric(6,2) default 0, titel text check (titel <> '('), /* x, y */
  primary key ("ISBN"), constraint p check (preis >= 0), foreign key (x) references y(z) );`);
  assert.deepEqual(x, [{ name: "Buch", spalten: ["ISBN", "preis", "titel"] }]);
});

pruefe("Text-Ersatz: Aufgabe, Tabellen, Tipps, Lösung im sql-Zaun", () => {
  const txt = sqlText(leereSql("s"));
  assert.match(txt, /^\*\*SQL-Übung: Schüler:innen pro Klasse\*\*/);
  assert.match(txt, /- `klasse` \(id, name, vorstand\)/);
  assert.match(txt, /- `schueler` \(id, vorname, nachname, klasse_id\)/);
  assert.match(txt, /Tipps:\n1\. /);
  assert.match(txt, /Musterlösung:\n\n```sql\nSELECT k\.name, COUNT\(\*\) AS anzahl/);
  assert.ok(!txt.includes("INSERT INTO"), "keine Beispiel-Daten im Text");
  assert.match(bloeckeZuText([leereSql("s")]), /SQL-Übung/);
});

/* ------------------------------ Vergleich ------------------------------ */

const SOLL = tab(["name", "anzahl"], [["3AHIT", "3"], ["3BHIT", "2"], ["4AHIT", "4"]]);

pruefe("gleich (Spaltennamen egal) → ok", () => {
  assert.deepEqual(sqlVergleichen(tab(["klasse", "count"], SOLL.zeilen), SOLL, true), { ok: true, hinweise: [] });
});

pruefe("Zahlen normalisiert: 2 = 2.0 = 2.000, 2.3333333333 ≈ 2.33333333333333", () => {
  assert.equal(zelleNormal("2"), zelleNormal("2.0"));
  assert.equal(zelleNormal("2"), zelleNormal("2.000"));
  assert.equal(zelleNormal("2.3333333333333333"), zelleNormal("2.33333333333"));
  assert.notEqual(zelleNormal("2.33"), zelleNormal("2.3333333333"));
  assert.notEqual(zelleNormal("2"), zelleNormal(null));
  assert.notEqual(zelleNormal("NULL"), zelleNormal(null));
  assert.equal(zelleNormal("ab  "), zelleNormal("ab"));
  assert.ok(sqlVergleichen(tab(["a"], [["2.0"], ["-0.0"]]), tab(["a"], [["2"], ["0"]])).ok);
});

pruefe("falsche Spaltenanzahl", () => {
  const v = sqlVergleichen(tab(["name"], [["3AHIT"], ["3BHIT"], ["4AHIT"]]), SOLL);
  assert.equal(v.ok, false);
  assert.deepEqual(v.hinweise, [{ art: "spalten", ich: 1, soll: 2, namen: ["name", "anzahl"] }]);
  assert.equal(de.hinweis(v.hinweise[0]), "Dein Ergebnis hat 1 Spalte, erwartet sind 2 Spalten (z. B. name, anzahl).");
});

pruefe("zu wenig Zeilen: „3 statt 5 Zeilen“ und fehlende Zeilen (höchstens 3 gezeigt)", () => {
  const soll = tab(["n"], [["1"], ["2"], ["3"], ["4"], ["5"]]);
  const v = sqlVergleichen(tab(["n"], [["1"], ["2"], ["3"]]), soll);
  assert.equal(de.hinweis(v.hinweise[0]), "3 statt 5 Zeilen.");
  assert.equal(de.hinweis(v.hinweise[1]), "Es fehlen Zeilen, z. B. (4), (5).");
  const v2 = sqlVergleichen(tab(["n"], []), soll);
  assert.equal(de.hinweis(v2.hinweise[1]), "Es fehlen Zeilen, z. B. (1), (2), (3) und 2 weitere.");
});

pruefe("zu viele bzw. falsche Zeilen", () => {
  const v = sqlVergleichen(tab(["name", "anzahl"], [["3AHIT", "3"], ["3BHIT", "2"], ["4AHIT", "4"], ["5AHIT", null]]), SOLL);
  assert.deepEqual(v.hinweise.map((h) => de.hinweis(h)), ["4 statt 3 Zeilen.", "Diese Zeilen gehören nicht ins Ergebnis: (5AHIT, NULL)."]);
  const w = sqlVergleichen(tab(["name", "anzahl"], [["3AHIT", "3"], ["3BHIT", "5"], ["4AHIT", "4"]]), SOLL);
  assert.deepEqual(w.hinweise.map((h) => h.art), ["fehlen", "zuviel"]);
  assert.match(de.hinweis(w.hinweise[0]), /\(3BHIT, 2\)/);
});

pruefe("Vielfachheit zählt (Duplikat = andere Zeile)", () => {
  const v = sqlVergleichen(tab(["a"], [["1"], ["1"], ["2"]]), tab(["a"], [["1"], ["2"], ["2"]]));
  assert.equal(v.ok, false);
  assert.deepEqual(v.hinweise.map((h) => h.art), ["fehlen", "zuviel"]);
});

pruefe("Reihenfolge: ohne reihenfolge egal, mit reihenfolge „fehlt ORDER BY?“", () => {
  const umgedreht = tab(["x", "y"], [...SOLL.zeilen].reverse());
  assert.ok(sqlVergleichen(umgedreht, SOLL, false).ok);
  const v = sqlVergleichen(umgedreht, SOLL, true);
  assert.deepEqual(v, { ok: false, hinweise: [{ art: "reihenfolge" }] });
  assert.equal(de.hinweis(v.hinweise[0]), "Reihenfolge stimmt nicht – fehlt ORDER BY?");
});

pruefe("Zeilenanzahl aus anzahl (mehr als die gelieferten Zeilen)", () => {
  const v = sqlVergleichen({ spalten: ["a"], zeilen: [["1"]], anzahl: 500 }, { spalten: ["a"], zeilen: [["1"]], anzahl: 400 });
  assert.equal(de.hinweis(v.hinweise[0]), "500 statt 400 Zeilen.");
});

/* ------------------------------ Bewerten ------------------------------ */

pruefe("Zieltabelle: letzte mit Spalten bzw. Prüf-Abfrage", () => {
  const a = sqlTab(["a"], [["1"]]);
  const upd: SqlTabelle = { spalten: [], zeilen: [], anzahl: 0, betroffen: 2 };
  const e = ok([a, upd], [sqlTab(["b"], [["9"]])]) as Extract<SqlErgebnis, { art: "ok" }>;
  assert.equal(zielTabelle(e, false), a);
  assert.deepEqual(zielTabelle(e, true), sqlTab(["b"], [["9"]]));
  assert.equal(zielTabelle(ok([upd]) as Extract<SqlErgebnis, { art: "ok" }>, false), null);
});

pruefe("Bewerten: richtig, falsch, Fehler, keine Tabelle, Musterlösung kaputt, Zeit", () => {
  const soll = ok([sqlTab(["n"], [["1"], ["2"]])]);
  assert.deepEqual(sqlBewerten(ok([sqlTab(["m"], [["2"], ["1.0"]])]), soll, false, false), { art: "vergleich", ok: true, hinweise: [] });
  assert.equal((sqlBewerten(ok([sqlTab(["m"], [["2"]])]), soll, false, false) as { ok: boolean }).ok, false);
  const fe = { art: "SQL 42703", text: 'column "x" does not exist', zeile: 2 };
  assert.deepEqual(sqlBewerten({ art: "ok", schemaFehler: null, fehler: fe, ergebnisse: [], nachher: [] }, soll, false, false), { art: "fehler", fehler: fe });
  assert.deepEqual(sqlBewerten(ok([{ spalten: [], zeilen: [], anzahl: 0, betroffen: 1 }]), soll, false, false), { art: "keineTabelle" });
  assert.equal(sqlBewerten(ok([]), { art: "ok", schemaFehler: null, fehler: fe, ergebnisse: [], nachher: [] }, false, false).art, "musterKaputt");
  assert.equal(sqlBewerten({ art: "zeit" }, soll, false, false).art, "zeit");
});

pruefe("Bewerten mit Prüf-Abfrage (UPDATE-Aufgabe)", () => {
  const upd: SqlTabelle = { spalten: [], zeilen: [], anzahl: 0, betroffen: 1 };
  const soll = ok([upd], [sqlTab(["id", "name"], [["1", "3AHIT"], ["2", "4BHIT"]])]);
  assert.deepEqual(sqlBewerten(ok([upd], [sqlTab(["id", "name"], [["1", "3AHIT"], ["2", "4BHIT"]])]), soll, true, false), { art: "vergleich", ok: true, hinweise: [] });
  const falsch = sqlBewerten(ok([upd], [sqlTab(["id", "name"], [["1", "4BHIT"], ["2", "4BHIT"]])]), soll, true, false);
  assert.equal(falsch.art === "vergleich" && falsch.ok, false);
  const fe = { art: "SQL", text: "kaputt", zeile: null };
  assert.equal(sqlBewerten(ok([upd], [{ fehler: fe }]), soll, true, false).art, "fehler");
});

/* ------------------------------ Farben ------------------------------ */

pruefe("SQL-Farben: Schlüsselwörter ohne Groß-/Kleinschreibung, Text, Zahl, Kommentar, Funktion", () => {
  const s = codeStuecke("select COUNT(*) From t -- hi\nWHERE n = 'O''Brien' AND x > 2.5", "sql");
  const art = (w: string) => s.find((x) => x.text === w)?.art;
  assert.equal(art("select"), "kw");
  assert.equal(art("From"), "kw");
  assert.equal(art("WHERE"), "kw");
  assert.equal(art("COUNT"), "ein");
  assert.equal(art("-- hi"), "kom");
  assert.equal(art("'O''Brien'"), "str");
  assert.equal(art("2.5"), "zahl");
  assert.equal(s.map((x) => x.text).join(""), "select COUNT(*) From t -- hi\nWHERE n = 'O''Brien' AND x > 2.5");
});

console.log(`${anzahl - fehler} von ${anzahl} ok`);
process.exit(fehler ? 1 : 0);
