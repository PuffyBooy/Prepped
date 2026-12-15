/**
 * Lernseiten-Baustein „er“ (Schalter er_diagramm): Entity-Relationship-Diagramm für Datenbanken (HTL/HAK).
 *
 * Lehrkraft oder KI beschreiben Entitäten (mit Attributen, Primärschlüssel markiert) und Beziehungen mit Kardinalität
 * (1:1, 1:n, n:m). Prepped leitet daraus ab (alles hier, reine Funktionen, ohne Abhängigkeit von lib/bloecke.ts):
 *   - das Relationenmodell (relationenModell): eine Tabelle je Entität; 1:n → Fremdschlüssel auf der n-Seite (`nach`),
 *     1:1 → Fremdschlüssel mit UNIQUE auf der `nach`-Seite, n:m → Zwischentabelle (Name der Beziehung) mit beiden
 *     Fremdschlüsseln als zusammengesetztem Primärschlüssel plus den Attributen der Beziehung,
 *   - CREATE TABLE (createTable), die Anordnung im Diagramm (erLayout, wenn keine Positionen gesetzt sind),
 *   - den Text-Ersatz (erText) für Tutor, Suche, Export und als Anzeige, wenn der Schalter aus ist.
 *
 * Kardinalität „1:n“ heißt: `von` steht auf der 1-Seite, `nach` auf der n-Seite (Chen-Notation: 1 bei `von`, n bei `nach`;
 * bei n:m steht n bei `von` und m bei `nach`).
 */
import { z } from "zod";

const id = z.string().min(1).max(40);
const kurz = z.string().max(300);
const md = z.string().max(30_000);

export const MAX_ENTITAETEN = 12;
export const MAX_BEZIEHUNGEN = 15;
export const MAX_ATTRIBUTE = 20;
export const MAX_BEZIEHUNG_ATTRIBUTE = 8;
export const MAX_ER_TIPPS = 3;
export const MAX_ER_SQL = 20_000;

export const ER_KARDINALITAETEN = ["1:1", "1:n", "n:m"] as const;
export type ErKardinalitaet = (typeof ER_KARDINALITAETEN)[number];
export const ER_MODI = ["zeigen", "tabellen"] as const;
export type ErModus = (typeof ER_MODI)[number];
export const ER_MODUS_NAME: Record<ErModus, string> = { zeigen: "Zeigen (Diagramm, Relationenmodell, CREATE TABLE)", tabellen: "Üben: Schüler:innen schreiben CREATE TABLE, Prepped prüft" };

const attribut = z.object({ name: z.string().max(60), typ: z.string().max(40), pk: z.boolean() });
export type ErAttribut = z.infer<typeof attribut>;
const position = z.number().min(-5000).max(5000).nullable().optional();

const entitaet = z.object({
  id,
  name: z.string().max(60),
  attribute: z.array(attribut).max(MAX_ATTRIBUTE),
  /** Mitte des Kastens im Diagramm (Einheiten wie die Zeichnung, etwa 0–1200); nur wenn ALLE Entitäten x und y haben, gilt die eigene Anordnung */
  x: position,
  y: position,
});
export type ErEntitaet = z.infer<typeof entitaet>;

const beziehung = z.object({
  id,
  name: z.string().max(60),
  von: z.string().max(40),
  nach: z.string().max(40),
  kardinalitaet: z.enum(ER_KARDINALITAETEN),
  attribute: z.array(attribut).max(MAX_BEZIEHUNG_ATTRIBUTE).optional(),
});
export type ErBeziehung = z.infer<typeof beziehung>;

export const erBlockSchema = z.object({
  id,
  typ: z.literal("er"),
  titel: kurz,
  text: md,
  entitaeten: z.array(entitaet).max(MAX_ENTITAETEN),
  beziehungen: z.array(beziehung).max(MAX_BEZIEHUNGEN),
  modus: z.enum(ER_MODI),
  tipps: z.array(z.string().max(1000)).max(MAX_ER_TIPPS),
});
export type ErBlock = z.infer<typeof erBlockSchema>;

/** Beispiel Schule: Schüler:in n:1 Klasse, Schüler:in n:m Fach (belegt, mit Note) */
export function leererEr(blockId: string): ErBlock {
  return {
    id: blockId,
    typ: "er",
    titel: "Schule",
    text: "Eine Schule verwaltet Klassen, Schüler:innen und Fächer. Jede Schülerin und jeder Schüler besucht genau eine Klasse und belegt mehrere Fächer, für jedes Fach gibt es eine Note.\n\nSchreib die `CREATE TABLE`-Anweisungen für das Relationenmodell – mit Primär- und Fremdschlüsseln.",
    entitaeten: [
      { id: "klasse", name: "Klasse", attribute: [{ name: "KlasseID", typ: "integer", pk: true }, { name: "Bezeichnung", typ: "varchar(10)", pk: false }, { name: "Raum", typ: "varchar(10)", pk: false }] },
      { id: "schueler", name: "Schueler", attribute: [{ name: "SchuelerID", typ: "integer", pk: true }, { name: "Vorname", typ: "varchar(50)", pk: false }, { name: "Nachname", typ: "varchar(50)", pk: false }, { name: "Geburtsdatum", typ: "date", pk: false }] },
      { id: "fach", name: "Fach", attribute: [{ name: "FachID", typ: "integer", pk: true }, { name: "Bezeichnung", typ: "varchar(50)", pk: false }] },
    ],
    beziehungen: [
      { id: "besucht", name: "besucht", von: "klasse", nach: "schueler", kardinalitaet: "1:n" },
      { id: "belegt", name: "belegt", von: "schueler", nach: "fach", kardinalitaet: "n:m", attribute: [{ name: "Note", typ: "integer", pk: false }] },
    ],
    modus: "tabellen",
    tipps: [
      "Jede Entität wird eine Tabelle. Bei einer 1:n-Beziehung bekommt die Tabelle auf der n-Seite einen Fremdschlüssel.",
      "Schueler bekommt die Spalte `KlasseID integer REFERENCES Klasse(KlasseID)`.",
      "Die n:m-Beziehung „belegt“ wird eine eigene Tabelle `Belegt` mit `SchuelerID`, `FachID` und `Note`; der Primärschlüssel ist `PRIMARY KEY (SchuelerID, FachID)`.",
    ],
  };
}

/* ------------------------------ Datentypen und Namen ------------------------------ */

const TYP_MUSTER =
  /^(integer|int|int2|int4|int8|smallint|bigint|serial|bigserial|smallserial|text|varchar|varchar\(\d{1,5}\)|character varying\(\d{1,5}\)|char\(\d{1,4}\)|char|date|time|timestamp|timestamptz|numeric|numeric\(\d{1,2}(, ?\d{1,2})?\)|decimal|decimal\(\d{1,2}(, ?\d{1,2})?\)|boolean|bool|real|double precision|float|money|uuid)$/;

/** Datentyp vereinheitlichen (Kleinschrift, Leerzeichen); Unbekanntes → text, leer → integer bei Schlüsseln, sonst text */
export function erTypNormal(typ: string | undefined, pk = false): string {
  const t = (typ ?? "").trim().toLowerCase().replace(/\s+/g, " ").replace(/\s*\(\s*/g, "(").replace(/\s*\)/g, ")").replace(/\s*,\s*/g, ",");
  if (!t) return pk ? "integer" : "text";
  return TYP_MUSTER.test(t) ? t : "text";
}

/** Typ einer Fremdschlüssel-Spalte: wie der Primärschlüssel, aber serial → integer */
function fkTyp(typ: string): string {
  if (typ === "serial" || typ === "smallserial") return typ === "serial" ? "integer" : "smallint";
  if (typ === "bigserial") return "bigint";
  return typ;
}

/** Namen vergleichen: Groß/klein egal, ä = ae, ö = oe, ü = ue, ß = ss, Unterstriche, Leerzeichen und Bindestriche egal */
export function erNameSchluessel(name: string): string {
  return (name ?? "")
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[\s_\-"]+/g, "");
}

/** Bezeichner für SQL: Buchstaben, Ziffern und _ (Umlaute erlaubt, Postgres kann sie); nie mit einer Ziffer am Anfang */
export function erBezeichner(name: string): string {
  const s = (name ?? "").trim().replace(/[^\p{L}\p{N}_]+/gu, "_").replace(/^_+|_+$/g, "");
  if (!s) return "x";
  return /^\p{N}/u.test(s) ? `_${s}` : s;
}

const RESERVIERT = new Set(
  "all analyse analyze and any array as asc asymmetric both case cast check collate column constraint create current_catalog current_date current_role current_time current_timestamp current_user default deferrable desc distinct do else end except false fetch for foreign from grant group having in initially intersect into lateral leading limit localtime localtimestamp not null offset on only or order placing primary references returning select session_user some symmetric table then to trailing true union unique user using variadic when where window with".split(
    " ",
  ),
);

/** Bezeichner, wie er im SQL steht – reservierte Wörter (User, Order, Group …) in Anführungszeichen */
export function erSqlName(name: string): string {
  const b = erBezeichner(name);
  return RESERVIERT.has(b.toLowerCase()) ? `"${b}"` : b;
}

function gross(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

/* ------------------------------ Relationenmodell ------------------------------ */

export type ModellSpalte = { name: string; typ: string; pk: boolean; fk: boolean; unique: boolean };
export type ModellFk = { spalten: string[]; ziel: string; zielSpalten: string[]; beziehung: string; unique: boolean };
export type ModellTabelle = { name: string; art: "entitaet" | "beziehung"; quelle: string; spalten: ModellSpalte[]; pk: string[]; fks: ModellFk[] };
export type RelationenModell = { tabellen: ModellTabelle[] };

/** Attribute einer Entität, wie sie das Diagramm und das Modell nutzen: ohne Namen weg; ohne Primärschlüssel kommt „<Name>ID“ dazu */
export function erAttribute(e: Pick<ErEntitaet, "name" | "attribute">): ErAttribut[] {
  const liste = (e.attribute ?? []).filter((a) => (a.name ?? "").trim());
  if (liste.some((a) => a.pk)) return liste;
  return [{ name: `${erBezeichner(e.name)}ID`, typ: "integer", pk: true }, ...liste];
}

/**
 * Relationenmodell aus dem Diagramm. Name der Fremdschlüssel-Spalte: der Name des Primärschlüssels, wenn er den
 * Entitätsnamen schon enthält (KlasseID), sonst Entität + Schlüssel (Klasse + ID → KlasseID, Klasse + Nr → KlasseNr).
 * Gibt es den Namen in der Tabelle schon (zwei Beziehungen zur selben Entität, Beziehung einer Entität mit sich selbst),
 * kommt der Name der Beziehung dazu (MitarbeiterID_leitet).
 */
export function relationenModell(b: Pick<ErBlock, "entitaeten" | "beziehungen">): RelationenModell {
  const entitaeten = (b.entitaeten ?? []).filter((e) => (e.name ?? "").trim());
  const nachId = new Map(entitaeten.map((e) => [e.id, e]));
  const tabellen: ModellTabelle[] = entitaeten.map((e) => {
    const attr = erAttribute(e);
    const spalten = attr.map((a) => ({ name: erBezeichner(a.name), typ: erTypNormal(a.typ, a.pk), pk: a.pk, fk: false, unique: false }));
    return { name: erBezeichner(e.name), art: "entitaet", quelle: e.id, spalten: eindeutig(spalten), pk: spalten.filter((s) => s.pk).map((s) => s.name), fks: [] };
  });
  const tabelleVon = new Map(tabellen.map((t) => [t.quelle, t]));
  const vergeben = new Set(tabellen.map((t) => erNameSchluessel(t.name)));

  /** Fremdschlüssel-Spalten, die auf `ziel` zeigen, in `tab` anlegen (Namen eindeutig in tab) */
  const fkSpalten = (tab: ModellTabelle, ziel: ModellTabelle, zielName: string, bezName: string, pk: boolean, unique: boolean): ModellFk => {
    const spalten: string[] = [];
    for (const zs of ziel.pk) {
      const zSp = ziel.spalten.find((s) => s.name === zs)!;
      let name = erNameSchluessel(zs).includes(erNameSchluessel(zielName)) ? zs : `${erBezeichner(zielName)}${gross(zs)}`;
      if (tab.spalten.some((s) => erNameSchluessel(s.name) === erNameSchluessel(name))) name = `${name}_${erBezeichner(bezName || "2")}`;
      let n = 2;
      const basis = name;
      while (tab.spalten.some((s) => erNameSchluessel(s.name) === erNameSchluessel(name))) name = `${basis}${n++}`;
      tab.spalten.push({ name, typ: fkTyp(zSp.typ), pk, fk: true, unique: unique && ziel.pk.length === 1 });
      spalten.push(name);
    }
    if (pk) tab.pk.push(...spalten);
    const fk: ModellFk = { spalten, ziel: ziel.name, zielSpalten: [...ziel.pk], beziehung: bezName, unique };
    tab.fks.push(fk);
    return fk;
  };
  const attributeDazu = (tab: ModellTabelle, attr: ErAttribut[] | undefined) => {
    for (const a of (attr ?? []).filter((x) => (x.name ?? "").trim())) {
      let name = erBezeichner(a.name);
      let n = 2;
      const basis = name;
      while (tab.spalten.some((s) => erNameSchluessel(s.name) === erNameSchluessel(name))) name = `${basis}${n++}`;
      tab.spalten.push({ name, typ: erTypNormal(a.typ), pk: false, fk: false, unique: false });
    }
  };

  for (const r of b.beziehungen ?? []) {
    const von = nachId.get(r.von);
    const nach = nachId.get(r.nach);
    if (!von || !nach) continue;
    const tVon = tabelleVon.get(von.id)!;
    const tNach = tabelleVon.get(nach.id)!;
    if (r.kardinalitaet === "n:m") {
      let name = gross(erBezeichner(r.name || `${von.name}_${nach.name}`));
      let n = 2;
      const basis = name;
      while (vergeben.has(erNameSchluessel(name))) name = `${basis}${n++}`;
      vergeben.add(erNameSchluessel(name));
      const zw: ModellTabelle = { name, art: "beziehung", quelle: r.id, spalten: [], pk: [], fks: [] };
      fkSpalten(zw, tVon, von.name, r.name, true, false);
      fkSpalten(zw, tNach, nach.name, r.name, true, false);
      attributeDazu(zw, r.attribute);
      tabellen.push(zw);
    } else {
      // 1:n und 1:1: Fremdschlüssel in der Tabelle von `nach` (n-Seite bzw. bei 1:1 mit UNIQUE), Beziehungs-Attribute dazu
      fkSpalten(tNach, tVon, von.name, r.name, false, r.kardinalitaet === "1:1");
      attributeDazu(tNach, r.attribute);
    }
  }
  return { tabellen };
}

/** doppelte Spaltennamen (nach erNameSchluessel) einer Entität: der zweite bekommt eine Zahl */
function eindeutig(spalten: ModellSpalte[]): ModellSpalte[] {
  const da = new Set<string>();
  return spalten.map((s) => {
    let name = s.name;
    let n = 2;
    while (da.has(erNameSchluessel(name))) name = `${s.name}${n++}`;
    da.add(erNameSchluessel(name));
    return { ...s, name };
  });
}

/** Relationenmodell als eine Zeile je Tabelle: Schueler(SchuelerID, Name, #KlasseID) – pk = Primärschlüssel (unterstrichen) */
export function modellZeile(t: ModellTabelle): { name: string; teile: { name: string; pk: boolean; fk: boolean }[] } {
  return { name: t.name, teile: t.spalten.map((s) => ({ name: s.name, pk: t.pk.includes(s.name), fk: s.fk })) };
}

/** Text-Fassung des Relationenmodells (Markdown): Primärschlüssel fett, Fremdschlüssel mit # */
export function modellText(m: RelationenModell): string {
  return m.tabellen.map((t) => `${t.name}(${t.spalten.map((s) => `${s.fk ? "#" : ""}${t.pk.includes(s.name) ? `**${s.name}**` : s.name}`).join(", ")})`).join("\n");
}

/* ------------------------------ CREATE TABLE ------------------------------ */

/** Reihenfolge: Tabellen, auf die andere zeigen, zuerst; Fremdschlüssel in einem Kreis kommen danach per ALTER TABLE */
export function createTable(b: Pick<ErBlock, "entitaeten" | "beziehungen">): string {
  const m = relationenModell(b);
  const fertig = new Set<string>();
  const reihe: ModellTabelle[] = [];
  const spaeter: { tab: ModellTabelle; fk: ModellFk }[] = [];
  const offen = [...m.tabellen];
  while (offen.length) {
    let i = offen.findIndex((t) => t.fks.every((f) => f.ziel === t.name || fertig.has(f.ziel)));
    if (i < 0) {
      // Kreis: die erste offene Tabelle nehmen, ihre noch offenen Fremdschlüssel später per ALTER TABLE
      i = 0;
      const t = offen[0];
      for (const f of t.fks) if (f.ziel !== t.name && !fertig.has(f.ziel)) spaeter.push({ tab: t, fk: f });
    }
    const [t] = offen.splice(i, 1);
    fertig.add(t.name);
    reihe.push(t);
  }
  const fkZeile = (f: ModellFk) => `FOREIGN KEY (${f.spalten.map(erSqlName).join(", ")}) REFERENCES ${erSqlName(f.ziel)}(${f.zielSpalten.map(erSqlName).join(", ")})`;
  const teile = reihe.map((t) => {
    const breite = Math.max(...t.spalten.map((s) => erSqlName(s.name).length), 4);
    const zeilen: string[] = [];
    const einzelPk = t.pk.length === 1;
    for (const s of t.spalten) {
      const fkEinzeln = t.fks.find((f) => f.spalten.length === 1 && f.spalten[0] === s.name && !spaeter.some((x) => x.fk === f));
      let z = `${erSqlName(s.name).padEnd(breite)} ${s.typ.toUpperCase()}`;
      if (einzelPk && t.pk[0] === s.name) z += " PRIMARY KEY";
      else if (s.unique) z += " UNIQUE";
      if (fkEinzeln) z += ` REFERENCES ${erSqlName(fkEinzeln.ziel)}(${erSqlName(fkEinzeln.zielSpalten[0])})`;
      zeilen.push(z);
    }
    if (t.pk.length > 1) zeilen.push(`PRIMARY KEY (${t.pk.map(erSqlName).join(", ")})`);
    for (const f of t.fks) {
      if (f.spalten.length === 1 || spaeter.some((x) => x.fk === f)) continue;
      zeilen.push(fkZeile(f));
      if (f.unique) zeilen.push(`UNIQUE (${f.spalten.map(erSqlName).join(", ")})`);
    }
    return `CREATE TABLE ${erSqlName(t.name)} (\n${zeilen.map((z) => `  ${z}`).join(",\n")}\n);`;
  });
  for (const { tab, fk } of spaeter) {
    teile.push(`ALTER TABLE ${erSqlName(tab.name)} ADD ${fkZeile(fk)};`);
    if (fk.unique && fk.spalten.length > 1) teile.push(`ALTER TABLE ${erSqlName(tab.name)} ADD UNIQUE (${fk.spalten.map(erSqlName).join(", ")});`);
  }
  return teile.join("\n\n") + (teile.length ? "\n" : "");
}

/* ------------------------------ Anordnung ------------------------------ */

export type ErKasten = { id: string; x: number; y: number; b: number; h: number };
export type ErRaute = { id: string; x: number; y: number; b: number; h: number; selbst: boolean; attr: { x: number; y: number; b: number; h: number } | null };
export type ErAnordnung = { kaesten: Map<string, ErKasten>; rauten: Map<string, ErRaute>; breite: number; hoehe: number; links: number; oben: number; fest: boolean };

/** Maße in Zeichnungs-Einheiten (Schrift 13 px, Attribute in Monospace ≈ 7,4 je Zeichen) */
export const ER_MASS = { kopf: 30, zeile: 19, zeichen: 7.4, rand: 12, rauteH: 46 };

export function kastenMass(e: Pick<ErEntitaet, "name" | "attribute">): { b: number; h: number } {
  const attr = erAttribute(e);
  const zeichen = Math.max((e.name ?? "").length * 1.15, ...attr.map((a) => a.name.length + erTypNormal(a.typ, a.pk).length + 2));
  return { b: Math.max(130, Math.round(zeichen * ER_MASS.zeichen + 2 * ER_MASS.rand)), h: ER_MASS.kopf + attr.length * ER_MASS.zeile + 10 };
}

export function rautenMass(r: Pick<ErBeziehung, "name">): { b: number; h: number } {
  return { b: Math.max(84, Math.round((r.name ?? "").length * 8 + 44)), h: ER_MASS.rauteH };
}

function attrMass(r: Pick<ErBeziehung, "attribute">): { b: number; h: number } | null {
  const a = (r.attribute ?? []).filter((x) => (x.name ?? "").trim());
  if (!a.length) return null;
  return { b: Math.max(70, Math.round(Math.max(...a.map((x) => x.name.length + erTypNormal(x.typ).length + 2)) * ER_MASS.zeichen + 16)), h: a.length * ER_MASS.zeile + 10 };
}

function raster(n: number): { sp: number; ze: number } {
  if (n <= 3) return { sp: Math.max(1, n), ze: 1 };
  if (n === 4) return { sp: 2, ze: 2 };
  if (n <= 6) return { sp: 3, ze: 2 };
  if (n <= 9) return { sp: 3, ze: 3 };
  return { sp: 4, ze: 3 };
}

/**
 * Anordnung: eigene Positionen nur, wenn ALLE Entitäten x und y haben; sonst ein Raster – die Entität mit den meisten
 * Beziehungen in die Mitte, dann der Reihe nach (Breitensuche) jede auf den freien Platz, der ihren schon gesetzten
 * Nachbarn am nächsten liegt. Rauten in der Mitte zwischen den beiden Entitäten (mehrere zwischen denselben versetzt),
 * eine Beziehung einer Entität mit sich selbst rechts oberhalb des Kastens.
 */
export function erLayout(b: Pick<ErBlock, "entitaeten" | "beziehungen">): ErAnordnung {
  const ents = (b.entitaeten ?? []).filter((e) => (e.name ?? "").trim());
  const masse = new Map(ents.map((e) => [e.id, kastenMass(e)]));
  const bez = (b.beziehungen ?? []).filter((r) => masse.has(r.von) && masse.has(r.nach));
  const fest = ents.length > 0 && ents.every((e) => typeof e.x === "number" && typeof e.y === "number" && Number.isFinite(e.x) && Number.isFinite(e.y));
  const mitte = new Map<string, { x: number; y: number }>();
  if (fest) {
    for (const e of ents) mitte.set(e.id, { x: e.x as number, y: e.y as number });
  } else if (ents.length) {
    const { sp, ze } = raster(ents.length);
    const maxB = Math.max(...[...masse.values()].map((m) => m.b));
    const maxH = Math.max(...[...masse.values()].map((m) => m.h));
    const zellB = maxB + 150;
    const zellH = maxH + 120;
    const nachbarn = new Map(ents.map((e) => [e.id, new Set<string>()]));
    for (const r of bez) {
      if (r.von === r.nach) continue;
      nachbarn.get(r.von)!.add(r.nach);
      nachbarn.get(r.nach)!.add(r.von);
    }
    // Reihenfolge: Breitensuche ab der Entität mit den meisten Nachbarn (bei Gleichstand die erste)
    const reihe: string[] = [];
    const rest = [...ents.map((e) => e.id)];
    while (rest.length) {
      let start = rest[0];
      for (const x of rest) if (nachbarn.get(x)!.size > nachbarn.get(start)!.size) start = x;
      const schlange = [start];
      rest.splice(rest.indexOf(start), 1);
      while (schlange.length) {
        const k = schlange.shift()!;
        reihe.push(k);
        for (const n of ents.map((e) => e.id)) {
          if (nachbarn.get(k)!.has(n) && rest.includes(n)) {
            rest.splice(rest.indexOf(n), 1);
            schlange.push(n);
          }
        }
      }
    }
    const frei: { s: number; z: number }[] = [];
    for (let z = 0; z < ze; z++) for (let s = 0; s < sp; s++) frei.push({ s, z });
    const platz = new Map<string, { s: number; z: number }>();
    const mitteS = (sp - 1) / 2;
    const mitteZ = (ze - 1) / 2;
    for (const k of reihe) {
      const gesetzt = [...nachbarn.get(k)!].map((n) => platz.get(n)).filter((p): p is { s: number; z: number } => !!p);
      let best = 0;
      let wert = Infinity;
      frei.forEach((f, i) => {
        const w = gesetzt.length ? gesetzt.reduce((a, p) => a + Math.abs(p.s - f.s) + Math.abs(p.z - f.z) * 1.1, 0) : Math.abs(f.s - mitteS) + Math.abs(f.z - mitteZ);
        if (w < wert - 1e-9) {
          wert = w;
          best = i;
        }
      });
      const [f] = frei.splice(best, 1);
      platz.set(k, f);
    }
    for (const e of ents) {
      const p = platz.get(e.id)!;
      mitte.set(e.id, { x: p.s * zellB + zellB / 2, y: p.z * zellH + zellH / 2 });
    }
  }
  const kaesten = new Map<string, ErKasten>();
  for (const e of ents) {
    const m = masse.get(e.id)!;
    const p = mitte.get(e.id)!;
    kaesten.set(e.id, { id: e.id, x: p.x, y: p.y, b: m.b, h: m.h });
  }
  // Rauten: mehrere Beziehungen zwischen denselben Entitäten versetzt
  const paare = new Map<string, string[]>();
  for (const r of bez) {
    const k = [r.von, r.nach].sort().join("|");
    paare.set(k, [...(paare.get(k) ?? []), r.id]);
  }
  const rauten = new Map<string, ErRaute>();
  for (const r of bez) {
    const m = rautenMass(r);
    const a = kaesten.get(r.von)!;
    const z = kaesten.get(r.nach)!;
    const am = attrMass(r);
    let x: number;
    let y: number;
    if (r.von === r.nach) {
      const nr = paare.get(`${r.von}|${r.nach}`)!.indexOf(r.id);
      x = a.x + a.b / 2 + m.b / 2 + 30;
      y = a.y - a.h / 2 - m.h / 2 - 14 - nr * (m.h + 12);
    } else {
      const liste = paare.get([r.von, r.nach].sort().join("|"))!;
      const nr = liste.indexOf(r.id);
      const versatz = (nr - (liste.length - 1) / 2) * (m.h + 22);
      const dx = z.x - a.x;
      const dy = z.y - a.y;
      const l = Math.hypot(dx, dy) || 1;
      x = (a.x + z.x) / 2 + (-dy / l) * versatz;
      y = (a.y + z.y) / 2 + (dx / l) * versatz;
    }
    rauten.set(r.id, { id: r.id, x, y, b: m.b, h: m.h, selbst: r.von === r.nach, attr: am ? { x, y: y + m.h / 2 + 18 + am.h / 2, b: am.b, h: am.h } : null });
  }
  // Rahmen um alles
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const dazu = (x: number, y: number, b: number, h: number) => {
    x0 = Math.min(x0, x - b / 2);
    x1 = Math.max(x1, x + b / 2);
    y0 = Math.min(y0, y - h / 2);
    y1 = Math.max(y1, y + h / 2);
  };
  for (const k of kaesten.values()) dazu(k.x, k.y, k.b, k.h);
  for (const r of rauten.values()) {
    dazu(r.x, r.y, r.b, r.h);
    if (r.attr) dazu(r.attr.x, r.attr.y, r.attr.b, r.attr.h);
  }
  if (!Number.isFinite(x0)) return { kaesten, rauten, breite: 200, hoehe: 80, links: 0, oben: 0, fest };
  const luft = 24;
  return { kaesten, rauten, breite: Math.round(x1 - x0 + 2 * luft), hoehe: Math.round(y1 - y0 + 2 * luft), links: Math.round(x0 - luft), oben: Math.round(y0 - luft), fest };
}

/** Punkt auf dem Rand eines Kastens (Mitte m, Breite b, Höhe h) in Richtung `zu` */
export function kastenRand(m: { x: number; y: number }, zu: { x: number; y: number }, b: number, h: number): { x: number; y: number } {
  const dx = zu.x - m.x;
  const dy = zu.y - m.y;
  if (!dx && !dy) return m;
  const t = Math.min(dx ? b / 2 / Math.abs(dx) : Infinity, dy ? h / 2 / Math.abs(dy) : Infinity);
  return { x: m.x + dx * t, y: m.y + dy * t };
}

/** Punkt auf dem Rand einer Raute (Halbachsen b/2, h/2) in Richtung `zu` */
export function rautenRand(m: { x: number; y: number }, zu: { x: number; y: number }, b: number, h: number): { x: number; y: number } {
  const dx = zu.x - m.x;
  const dy = zu.y - m.y;
  const n = Math.abs(dx) / (b / 2) + Math.abs(dy) / (h / 2);
  if (!n) return m;
  return { x: m.x + dx / n, y: m.y + dy / n };
}

/** Beschriftung an den Enden (Chen): 1:1 → 1/1, 1:n → 1/n, n:m → n/m */
export function kardinalitaetEnden(k: ErKardinalitaet): [string, string] {
  return k === "1:1" ? ["1", "1"] : k === "1:n" ? ["1", "n"] : ["n", "m"];
}

/* ------------------------------ Säubern ------------------------------ */

function attributeSaeubern(liste: ErAttribut[] | undefined, max: number, mitPk: boolean): ErAttribut[] {
  const da = new Set<string>();
  const aus: ErAttribut[] = [];
  for (const a of liste ?? []) {
    const name = (a?.name ?? "").trim().slice(0, 60);
    if (!name || da.has(erNameSchluessel(name))) continue;
    da.add(erNameSchluessel(name));
    const pk = mitPk && a.pk === true;
    aus.push({ name, typ: erTypNormal(a.typ, pk), pk });
    if (aus.length >= max) break;
  }
  return aus;
}

/** Säubern (KI, Baukasten): Namen getrimmt und eindeutig, Typen vereinheitlicht, Beziehungen nur zwischen vorhandenen Entitäten; ohne Entität → null */
export function erSaeubern(b: ErBlock): ErBlock | null {
  const namen = new Set<string>();
  const ids = new Set<string>();
  const idUmbenannt = new Map<string, string>();
  const entitaeten: ErEntitaet[] = [];
  for (const e of b.entitaeten ?? []) {
    const name = (e?.name ?? "").trim().slice(0, 60);
    if (!name || namen.has(erNameSchluessel(name))) continue;
    let eid = String(e.id ?? "").trim().slice(0, 40) || `e${entitaeten.length + 1}`;
    while (ids.has(eid)) eid = `${eid.slice(0, 36)}_${entitaeten.length + 1}`;
    namen.add(erNameSchluessel(name));
    ids.add(eid);
    const neu: ErEntitaet = { id: eid, name, attribute: attributeSaeubern(e.attribute, MAX_ATTRIBUTE, true) };
    if (typeof e.x === "number" && Number.isFinite(e.x)) neu.x = Math.round(Math.min(5000, Math.max(-5000, e.x)));
    if (typeof e.y === "number" && Number.isFinite(e.y)) neu.y = Math.round(Math.min(5000, Math.max(-5000, e.y)));
    // die alte id merken, damit Beziehungen sie noch finden
    if (eid !== e.id) idUmbenannt.set(e.id, eid);
    entitaeten.push(neu);
    if (entitaeten.length >= MAX_ENTITAETEN) break;
  }
  if (!entitaeten.length) return null;
  const da = new Set(entitaeten.map((e) => e.id));
  const bIds = new Set<string>();
  const beziehungen: ErBeziehung[] = [];
  for (const r of b.beziehungen ?? []) {
    const von = idUmbenannt.get(r?.von) ?? r?.von;
    const nach = idUmbenannt.get(r?.nach) ?? r?.nach;
    if (!da.has(von) || !da.has(nach)) continue;
    let rid = String(r.id ?? "").trim().slice(0, 40) || `b${beziehungen.length + 1}`;
    while (bIds.has(rid) || da.has(rid)) rid = `${rid.slice(0, 36)}_${beziehungen.length + 1}`;
    bIds.add(rid);
    const kardinalitaet = (ER_KARDINALITAETEN as readonly string[]).includes(r.kardinalitaet) ? r.kardinalitaet : "1:n";
    const attribute = attributeSaeubern(r.attribute, MAX_BEZIEHUNG_ATTRIBUTE, false);
    beziehungen.push({ id: rid, name: (r.name ?? "").trim().slice(0, 60), von, nach, kardinalitaet, ...(attribute.length ? { attribute } : {}) });
    if (beziehungen.length >= MAX_BEZIEHUNGEN) break;
  }
  const tipps = (b.tipps ?? []).map((t) => (t ?? "").trim().slice(0, 1000)).filter(Boolean).slice(0, MAX_ER_TIPPS);
  const modus: ErModus = b.modus === "zeigen" ? "zeigen" : "tabellen";
  return { id: b.id, typ: "er", titel: (b.titel ?? "").trim().slice(0, 300), text: (b.text ?? "").slice(0, 30_000), entitaeten, beziehungen, modus, tipps };
}

/** Hinweise für den Baukasten: was am Diagramm nicht passt (Beziehungen ohne Entität, Entitäten ohne Primärschlüssel …) */
export function erWarnungen(b: Pick<ErBlock, "entitaeten" | "beziehungen">): string[] {
  const aus: string[] = [];
  const ents = b.entitaeten ?? [];
  const ids = new Set(ents.map((e) => e.id));
  const namen = new Map<string, number>();
  for (const e of ents) {
    if (!(e.name ?? "").trim()) {
      aus.push("Eine Entität hat keinen Namen.");
      continue;
    }
    namen.set(erNameSchluessel(e.name), (namen.get(erNameSchluessel(e.name)) ?? 0) + 1);
    if (!(e.attribute ?? []).some((a) => a.pk && (a.name ?? "").trim())) aus.push(`„${e.name}“ hat keinen Primärschlüssel – Prepped ergänzt „${erBezeichner(e.name)}ID“.`);
  }
  for (const [n, k] of namen) if (k > 1) aus.push(`Den Namen „${ents.find((e) => erNameSchluessel(e.name) === n)?.name}“ gibt es ${k}-mal.`);
  for (const r of b.beziehungen ?? []) if (!ids.has(r.von) || !ids.has(r.nach)) aus.push(`Beziehung „${r.name || "?"}“: Von bzw. Nach fehlt.`);
  return aus;
}

/* ------------------------------ Text-Ersatz ------------------------------ */

/** Code als Markdown-Block (Backticks im Code verlängern den Zaun) */
function zaun(code: string, sprache: string): string {
  const laengste = Math.max(2, ...[...code.matchAll(/`+/g)].map((m) => m[0].length));
  const z = "`".repeat(laengste + 1);
  return `${z}${sprache}\n${code.replace(/\n+$/, "")}\n${z}`;
}

/** Text-Ersatz: Aufgabe, Entitäten mit Attributen, Beziehungen mit Kardinalität, Relationenmodell, CREATE TABLE */
export function erText(b: ErBlock): string {
  const zeilen = [`**ER-Diagramm${b.titel?.trim() ? `: ${b.titel.trim()}` : ""}**`];
  if (b.text?.trim()) zeilen.push("", b.text.trim());
  const ents = (b.entitaeten ?? []).filter((e) => (e.name ?? "").trim());
  const name = new Map(ents.map((e) => [e.id, e.name]));
  if (ents.length) zeilen.push("", "Entitäten (Primärschlüssel fett):", ...ents.map((e) => `- ${e.name}: ${erAttribute(e).map((a) => (a.pk ? `**${a.name}**` : a.name)).join(", ")}`));
  const bez = (b.beziehungen ?? []).filter((r) => name.has(r.von) && name.has(r.nach));
  if (bez.length)
    zeilen.push(
      "",
      "Beziehungen:",
      ...bez.map((r) => {
        const [l, rr] = kardinalitaetEnden(r.kardinalitaet);
        const attr = (r.attribute ?? []).filter((a) => a.name.trim());
        return `- ${name.get(r.von)} (${l}) – ${r.name || "…"} – (${rr}) ${name.get(r.nach)}${attr.length ? ` · Attribute: ${attr.map((a) => a.name).join(", ")}` : ""}`;
      }),
    );
  if (b.tipps?.length && b.modus === "tabellen") zeilen.push("", "Tipps:", ...b.tipps.map((t, i) => `${i + 1}. ${t}`));
  if (ents.length) {
    zeilen.push("", "Relationenmodell (Primärschlüssel fett, Fremdschlüssel mit #):", "", ...modellText(relationenModell(b)).split("\n").map((z) => `- ${z}`));
    zeilen.push("", b.modus === "tabellen" ? "Lösung (CREATE TABLE):" : "CREATE TABLE:", "", zaun(createTable(b), "sql"));
  }
  return zeilen.join("\n").trim();
}

/* ------------------------------ KI ------------------------------ */

const kiAttribut = z.object({ name: z.string(), typ: z.string(), pk: z.boolean() });

/** KI-Schema (lib/ki-bau.ts ER_TEXT): Entitäten über ihren Namen verbunden, Positionen macht der Browser */
export const erKiSchema = z.object({
  typ: z.literal("er"),
  titel: z.string(),
  text: z.string(),
  entitaeten: z.array(z.object({ name: z.string(), attribute: z.array(kiAttribut) })),
  beziehungen: z.array(z.object({ name: z.string(), von: z.string(), nach: z.string(), kardinalitaet: z.enum(ER_KARDINALITAETEN), attribute: z.array(kiAttribut) })),
  modus: z.enum(ER_MODI),
  tipps: z.array(z.string()),
});

/**
 * KI-Baustein übernehmen: von/nach sind Namen von Entitäten (Groß/klein und Umlaute egal); Beziehungen zu unbekannten
 * Entitäten fallen weg. Ohne Entität kein Baustein.
 */
export function erAusKi(k: z.infer<typeof erKiSchema>, blockId: string): ErBlock | null {
  const entitaeten: ErEntitaet[] = [];
  const nachName = new Map<string, string>();
  for (const e of k.entitaeten ?? []) {
    const name = (e.name ?? "").trim();
    if (!name || nachName.has(erNameSchluessel(name))) continue;
    const eid = `e${entitaeten.length + 1}`;
    nachName.set(erNameSchluessel(name), eid);
    entitaeten.push({ id: eid, name, attribute: e.attribute ?? [] });
  }
  const beziehungen: ErBeziehung[] = [];
  for (const r of k.beziehungen ?? []) {
    const von = nachName.get(erNameSchluessel(r.von ?? ""));
    const nach = nachName.get(erNameSchluessel(r.nach ?? ""));
    if (!von || !nach) continue;
    beziehungen.push({ id: `b${beziehungen.length + 1}`, name: r.name ?? "", von, nach, kardinalitaet: r.kardinalitaet, attribute: (r.attribute ?? []).map((a) => ({ ...a, pk: false })) });
  }
  const b = erSaeubern({ id: blockId, typ: "er", titel: k.titel ?? "", text: k.text ?? "", entitaeten, beziehungen, modus: k.modus, tipps: k.tipps ?? [] });
  if (!b) return null;
  const g = erBlockSchema.safeParse(b);
  return g.success ? g.data : null;
}
