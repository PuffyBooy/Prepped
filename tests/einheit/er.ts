/**
 * ER-Diagramm (Schalter er_diagramm): Relationenmodell für 1:1, 1:n, n:m, CREATE TABLE (läuft in PGlite, echtes
 * Postgres in Node), Vergleich mit den Tabellen der Schüler:innen, Säubern, KI-Übernahme, Text-Ersatz, Anordnung.
 *
 *   npx tsx tests/einheit/er.ts
 */
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { createTable, erAusKi, erLayout, erNameSchluessel, erSaeubern, erText, erTypNormal, erWarnungen, leererEr, modellText, relationenModell, type ErBlock } from "@/lib/code/er-baustein";
import { ER_ABFRAGEN, erVergleichen, istAusAbfragen, typFamilie } from "@/lib/code/er-vergleich";
import { erSqlStuecke } from "@/lib/code/er-farben";
import { blockSchema } from "@/lib/bloecke";

let fehler = 0;
let anzahl = 0;
async function pruefe(beschreibung: string, f: () => void | Promise<void>) {
  anzahl++;
  try {
    await f();
  } catch (e) {
    fehler++;
    console.error(`✗ ${beschreibung}\n  ${(e as Error).message}`);
  }
}

const schule = leererEr("s1");
const block = (entitaeten: ErBlock["entitaeten"], beziehungen: ErBlock["beziehungen"]): ErBlock => ({ ...schule, entitaeten, beziehungen });
const ent = (id: string, name: string, attr: [string, string, boolean?][]) => ({ id, name, attribute: attr.map(([n, t, pk]) => ({ name: n, typ: t, pk: !!pk })) });

/** SQL in einer frischen PGlite ausführen und mit ER_ABFRAGEN auslesen (wie die Seite im Browser) */
async function inPostgres(sql: string) {
  const db = new PGlite();
  await db.exec(sql);
  const roh = [];
  for (const q of ER_ABFRAGEN) {
    const r = await db.query<Record<string, unknown>>(q);
    roh.push({ zeilen: r.rows.map((z) => Object.values(z).map((v) => (v === null ? null : String(v)))) });
  }
  await db.close();
  return istAusAbfragen(roh[0], roh[1]);
}

(async () => {
  await pruefe("leerer Baustein passt zum Schema", () => {
    assert.ok(blockSchema.safeParse(schule).success);
  });

  await pruefe("Relationenmodell Schule: 1:n → FK auf der n-Seite, n:m → Zwischentabelle mit zusammengesetztem PK", () => {
    const m = relationenModell(schule);
    assert.deepEqual(m.tabellen.map((t) => t.name), ["Klasse", "Schueler", "Fach", "Belegt"]);
    const s = m.tabellen[1];
    assert.deepEqual(s.spalten.map((x) => x.name), ["SchuelerID", "Vorname", "Nachname", "Geburtsdatum", "KlasseID"]);
    assert.deepEqual(s.fks, [{ spalten: ["KlasseID"], ziel: "Klasse", zielSpalten: ["KlasseID"], beziehung: "besucht", unique: false }]);
    const b = m.tabellen[3];
    assert.deepEqual(b.pk, ["SchuelerID", "FachID"]);
    assert.deepEqual(b.spalten.map((x) => `${x.name}:${x.typ}`), ["SchuelerID:integer", "FachID:integer", "Note:integer"]);
    assert.equal(modellText(m).split("\n")[1], "Schueler(**SchuelerID**, Vorname, Nachname, Geburtsdatum, #KlasseID)");
  });

  await pruefe("1:1 → FK mit UNIQUE auf der nach-Seite; PK „ID“ → Name + ID; serial → integer", () => {
    const b = block([ent("p", "Person", [["ID", "serial", true], ["Name", "text"]]), ent("a", "Ausweis", [["Nr", "varchar(20)", true]])], [{ id: "r", name: "hat", von: "p", nach: "a", kardinalitaet: "1:1" }]);
    const a = relationenModell(b).tabellen[1];
    assert.deepEqual(a.spalten.map((x) => `${x.name}:${x.typ}:${x.unique}`), ["Nr:varchar(20):false", "PersonID:integer:true"]);
    assert.match(createTable(b), /PersonID INTEGER UNIQUE REFERENCES Person\(ID\)/);
  });

  await pruefe("zwei Beziehungen zur selben Entität und zu sich selbst: eindeutige FK-Namen", () => {
    const b = block(
      [ent("m", "Mitarbeiter", [["MitarbeiterID", "integer", true]]), ent("a", "Abteilung", [["AbtNr", "integer", true]])],
      [
        { id: "r1", name: "arbeitet_in", von: "a", nach: "m", kardinalitaet: "1:n" },
        { id: "r2", name: "leitet", von: "m", nach: "a", kardinalitaet: "1:1" },
        { id: "r3", name: "vorgesetzt", von: "m", nach: "m", kardinalitaet: "1:n" },
      ],
    );
    const m = relationenModell(b);
    assert.deepEqual(m.tabellen[0].spalten.map((x) => x.name), ["MitarbeiterID", "AbteilungAbtNr", "MitarbeiterID_vorgesetzt"]);
    assert.deepEqual(m.tabellen[1].spalten.map((x) => x.name), ["AbtNr", "MitarbeiterID"]);
  });

  await pruefe("Entität ohne Primärschlüssel bekommt <Name>ID", () => {
    const m = relationenModell(block([ent("x", "Raum", [["Bezeichnung", "text"]])], []));
    assert.deepEqual(m.tabellen[0].pk, ["RaumID"]);
    assert.equal(erWarnungen(block([ent("x", "Raum", [["Bezeichnung", "text"]])], [])).length, 1);
  });

  await pruefe("CREATE TABLE läuft in Postgres und passt genau zum Modell (Schule)", async () => {
    const sql = createTable(schule);
    const ist = await inPostgres(sql);
    const v = erVergleichen(relationenModell(schule), ist);
    assert.ok(v.alleOk, JSON.stringify(v));
    assert.ok(v.tabellen.every((t) => t.meldungen.length === 0), JSON.stringify(v));
  });

  await pruefe("CREATE TABLE mit Kreis (1:1 in beide Richtungen), Selbstbezug, reserviertem Namen und Umlauten läuft", async () => {
    const b = block(
      [ent("u", "User", [["UserID", "integer", true]]), ent("g", "Gruppe", [["GruppeID", "integer", true]]), ent("s", "Schüler", [["Kat.-Nr", "integer", true], ["Größe", "numeric(4,1)"]])],
      [
        { id: "a", name: "leitet", von: "u", nach: "g", kardinalitaet: "1:1" },
        { id: "b", name: "gehört", von: "g", nach: "u", kardinalitaet: "1:n" },
        { id: "c", name: "kennt", von: "u", nach: "u", kardinalitaet: "n:m" },
        { id: "d", name: "betreut", von: "u", nach: "s", kardinalitaet: "1:n", attribute: [{ name: "seit", typ: "date", pk: false }] },
      ],
    );
    const sql = createTable(b);
    assert.match(sql, /CREATE TABLE "User"/);
    assert.match(sql, /ALTER TABLE/);
    const v = erVergleichen(relationenModell(b), await inPostgres(sql));
    assert.ok(v.alleOk, JSON.stringify(v, null, 1) + sql);
  });

  await pruefe("Vergleich: fehlende Tabelle, Spalte, FK, falscher PK, Typ nur Hinweis, Namen locker", async () => {
    const sql = `create table klasse (klasse_id serial primary key, bezeichnung varchar(10), raum text);
create table schüler (schuelerid int primary key, vorname text, nachname text, geburtsdatum date, klasseid integer);
create table belegt (schuelerid int references schüler(schuelerid), fachid int, note text, primary key (schuelerid));`;
    const v = erVergleichen(relationenModell(schule), await inPostgres(sql));
    const text = (n: string) => v.tabellen.find((t) => t.name === n)!.meldungen.map((m) => m.text);
    assert.equal(v.alleOk, false);
    assert.deepEqual(text("Klasse"), []);
    assert.deepEqual(text("Schueler"), ["Fremdschlüssel „Schueler.KlasseID → Klasse“ fehlt (die Spalte ist da, aber REFERENCES fehlt)."]);
    assert.deepEqual(text("Fach"), ["Tabelle „Fach“ fehlt."]);
    const b = text("Belegt");
    assert.ok(b.includes("Primärschlüssel von „Belegt“ sollte (SchuelerID, FachID) sein, bei dir ist er (schuelerid)."), b.join("\n"));
    assert.ok(b.includes("Fremdschlüssel „Belegt.FachID → Fach“ fehlt (die Spalte ist da, aber REFERENCES fehlt)."), b.join("\n"));
    assert.ok(b.some((x) => x.startsWith("Typ von „Belegt.Note“")), b.join("\n"));
    assert.equal(v.tabellen.find((t) => t.name === "Belegt")!.meldungen.find((m) => m.text.startsWith("Typ"))!.schwer, false);
  });

  await pruefe("Vergleich: FK-Spalte anders benannt passt, zusätzliche Spalte/Tabelle wird gemeldet, 1:1 ohne UNIQUE", async () => {
    const b = block([ent("p", "Person", [["PersonID", "integer", true]]), ent("a", "Ausweis", [["AusweisID", "integer", true]])], [{ id: "r", name: "hat", von: "p", nach: "a", kardinalitaet: "1:1" }]);
    const v = erVergleichen(relationenModell(b), await inPostgres(`create table person (personid int primary key, extra text); create table ausweis (ausweisid int primary key, inhaber int references person); create table log (x int);`));
    const a = v.tabellen[1].meldungen;
    assert.ok(a.some((m) => !m.schwer && m.text.includes("heißt im Modell „PersonID“")), JSON.stringify(a));
    assert.ok(a.some((m) => m.schwer && m.text.includes("UNIQUE")), JSON.stringify(a));
    assert.ok(v.tabellen[0].meldungen.some((m) => m.text === "Spalte „extra“ in „Person“ kommt im Modell nicht vor."));
    assert.deepEqual(v.zusaetzlich, ["log"]);
  });

  await pruefe("Typ-Familien und Namen", () => {
    assert.equal(typFamilie("integer"), typFamilie("serial"));
    assert.equal(typFamilie("character varying"), typFamilie("text"));
    assert.equal(typFamilie("numeric(4,1)"), typFamilie("double precision"));
    assert.equal(erNameSchluessel("Schüler_ID"), erNameSchluessel("schuelerid"));
    assert.equal(erTypNormal("VARCHAR ( 20 )"), "varchar(20)");
    assert.equal(erTypNormal("drop table x"), "text");
    assert.equal(erTypNormal("", true), "integer");
  });

  await pruefe("säubern: leere/doppelte Namen weg, Beziehungen ohne Entität weg, ohne Entität → null", () => {
    const b = erSaeubern({
      ...schule,
      entitaeten: [ent("a", " A ", [["x", "INT", true], ["", "text"], ["X", "text"]]), ent("b", "a", []), ent("c", "", [])],
      beziehungen: [
        { id: "r", name: "r", von: "a", nach: "zz", kardinalitaet: "1:n" },
        { id: "s", name: " s ", von: "a", nach: "a", kardinalitaet: "x" as "1:n" },
      ],
      tipps: [" t ", "", "u", "v", "w"],
    })!;
    assert.equal(b.entitaeten.length, 1);
    assert.deepEqual(b.entitaeten[0].attribute, [{ name: "x", typ: "int", pk: true }]);
    assert.deepEqual(b.beziehungen, [{ id: "s", name: "s", von: "a", nach: "a", kardinalitaet: "1:n" }]);
    assert.deepEqual(b.tipps, ["t", "u", "v"]);
    assert.ok(blockSchema.safeParse(b).success);
    assert.equal(erSaeubern({ ...schule, entitaeten: [] }), null);
  });

  await pruefe("KI: Namen statt ids, unbekannte Entitäten fallen weg", () => {
    const b = erAusKi(
      {
        typ: "er",
        titel: "Bibliothek",
        text: "",
        modus: "zeigen",
        tipps: [],
        entitaeten: [
          { name: "Buch", attribute: [{ name: "ISBN", typ: "varchar(13)", pk: true }] },
          { name: "Leser", attribute: [{ name: "LeserID", typ: "integer", pk: true }] },
        ],
        beziehungen: [
          { name: "leiht", von: "leser", nach: "Buch", kardinalitaet: "n:m", attribute: [{ name: "Datum", typ: "date", pk: true }] },
          { name: "schreibt", von: "Autor", nach: "Buch", kardinalitaet: "1:n", attribute: [] },
        ],
      },
      "k1",
    )!;
    assert.equal(b.beziehungen.length, 1);
    assert.equal(b.beziehungen[0].von, b.entitaeten[1].id);
    assert.deepEqual(b.beziehungen[0].attribute, [{ name: "Datum", typ: "date", pk: false }]);
    assert.deepEqual(relationenModell(b).tabellen[2].pk, ["LeserID", "BuchISBN"]);
    assert.equal(erAusKi({ typ: "er", titel: "", text: "", modus: "zeigen", tipps: [], entitaeten: [], beziehungen: [] }, "k2"), null);
  });

  await pruefe("Text-Ersatz: Entitäten, Beziehungen, Relationenmodell, CREATE TABLE", () => {
    const t = erText(schule);
    assert.ok(t.includes("**ER-Diagramm: Schule**"));
    assert.ok(t.includes("- Schueler: **SchuelerID**, Vorname"));
    assert.ok(t.includes("- Klasse (1) – besucht – (n) Schueler"));
    assert.ok(t.includes("Belegt(#**SchuelerID**, #**FachID**, Note)"));
    assert.ok(t.includes("```sql\nCREATE TABLE Klasse"));
  });

  await pruefe("Anordnung: automatisch ohne Überlappung, eigene Positionen nur wenn alle gesetzt", () => {
    const a = erLayout(schule);
    assert.equal(a.fest, false);
    const k = [...a.kaesten.values()];
    for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) assert.ok(Math.abs(k[i].x - k[j].x) > (k[i].b + k[j].b) / 2 || Math.abs(k[i].y - k[j].y) > (k[i].h + k[j].h) / 2, "Kästen überlappen");
    // Schueler (2 Beziehungen) in der Mitte
    assert.ok(a.kaesten.get("schueler")!.x > a.kaesten.get("klasse")!.x && a.kaesten.get("schueler")!.x < a.kaesten.get("fach")!.x);
    const fest = erLayout({ ...schule, entitaeten: schule.entitaeten.map((e, i) => ({ ...e, x: 100 + i * 300, y: 500 })) });
    assert.equal(fest.fest, true);
    assert.equal(fest.kaesten.get("fach")!.x, 700);
    // viele Entitäten
    const viele = erLayout(block(Array.from({ length: 12 }, (_, i) => ent(`e${i}`, `E${i}`, [["id", "int", true]])), Array.from({ length: 11 }, (_, i) => ({ id: `r${i}`, name: "r", von: `e${i}`, nach: `e${i + 1}`, kardinalitaet: "1:n" as const }))));
    assert.equal(viele.kaesten.size, 12);
    assert.ok(viele.breite > 0 && viele.hoehe > 0);
  });

  await pruefe("SQL-Farben", () => {
    const s = erSqlStuecke("CREATE TABLE x (id INTEGER PRIMARY KEY, n varchar(5) -- Kommentar\n, t text default 'a');");
    assert.deepEqual(s.filter((x) => x.art === "kw").map((x) => x.text.toUpperCase()), ["CREATE", "TABLE", "PRIMARY", "KEY", "DEFAULT"]);
    assert.ok(s.some((x) => x.art === "kom" && x.text === "-- Kommentar"));
    assert.ok(s.some((x) => x.art === "str" && x.text === "'a'"));
    assert.ok(s.some((x) => x.art === "ein" && x.text === "INTEGER"));
    assert.equal(s.map((x) => x.text).join(""), "CREATE TABLE x (id INTEGER PRIMARY KEY, n varchar(5) -- Kommentar\n, t text default 'a');");
  });

  console.log(`${anzahl - fehler} von ${anzahl} ER-Tests bestanden`);
  if (fehler) process.exit(1);
})();
