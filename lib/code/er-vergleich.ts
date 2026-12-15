/**
 * ER-Diagramm (Schalter er_diagramm), Übungsmodus „tabellen“: die CREATE TABLE-Anweisungen der Schüler:innen mit dem
 * Relationenmodell vergleichen (lib/code/er-baustein.ts relationenModell). Die Seite führt das SQL in einer frischen
 * Datenbank im Browser aus (lib/code/ausfuehren.ts sqlAusfuehren) und liest danach mit ER_ABFRAGEN Tabellen, Spalten,
 * Primär-, Fremdschlüssel und UNIQUE aus (information_schema, pg_catalog). Alles hier sind reine Funktionen.
 *
 * Namen: Groß/klein egal, ä = ae usw., Unterstriche egal (erNameSchluessel). Datentypen nur grob (ganze Zahl, Text,
 * Kommazahl, Datum …) – ein anderer Typ ist ein Hinweis, kein Fehler.
 */
import { erNameSchluessel, type ModellTabelle, type RelationenModell } from "./er-baustein";

/** Nach dem SQL der Schüler:innen: [0] Spalten, [1] Schlüssel (p = Primärschlüssel, f = Fremdschlüssel, u = UNIQUE) */
export const ER_ABFRAGEN = [
  `select table_name, column_name, data_type from information_schema.columns where table_schema = 'public' order by table_name, ordinal_position`,
  `select c.contype::text as art, cl.relname as tabelle,
     to_json(array(select a.attname from unnest(c.conkey) with ordinality k(n, o) join pg_attribute a on a.attrelid = c.conrelid and a.attnum = k.n order by k.o))::text as spalten,
     coalesce(fc.relname, '') as ziel,
     coalesce(to_json(array(select a.attname from unnest(c.confkey) with ordinality k(n, o) join pg_attribute a on a.attrelid = c.confrelid and a.attnum = k.n order by k.o))::text, '[]') as zielspalten
   from pg_constraint c join pg_class cl on cl.oid = c.conrelid join pg_namespace ns on ns.oid = cl.relnamespace left join pg_class fc on fc.oid = c.confrelid
   where ns.nspname = 'public' and c.contype in ('p', 'f', 'u') order by 2, 1, 3`,
];

export type IstFk = { spalten: string[]; ziel: string; zielSpalten: string[] };
export type IstTabelle = { name: string; spalten: { name: string; typ: string }[]; pk: string[]; fks: IstFk[]; unique: string[][] };
type Zeilen = { zeilen: (string | null)[][] } | { fehler: unknown } | undefined;

function liste(s: string | null): string[] {
  try {
    const v = JSON.parse(s ?? "[]");
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

/** Ergebnis der ER_ABFRAGEN → Tabellen der Schüler:innen */
export function istAusAbfragen(spalten: Zeilen, schluessel: Zeilen): IstTabelle[] {
  const tab = new Map<string, IstTabelle>();
  const hole = (name: string) => {
    let t = tab.get(name);
    if (!t) tab.set(name, (t = { name, spalten: [], pk: [], fks: [], unique: [] }));
    return t;
  };
  if (spalten && "zeilen" in spalten) for (const [t, s, typ] of spalten.zeilen) if (t && s) hole(t).spalten.push({ name: s, typ: typ ?? "" });
  if (schluessel && "zeilen" in schluessel)
    for (const [art, t, sp, ziel, zsp] of schluessel.zeilen) {
      if (!t) continue;
      const x = hole(t);
      if (art === "p") x.pk = liste(sp);
      else if (art === "u") x.unique.push(liste(sp));
      else if (art === "f") x.fks.push({ spalten: liste(sp), ziel: ziel ?? "", zielSpalten: liste(zsp) });
    }
  return [...tab.values()];
}

/** grobe Typ-Familie: integer ≈ int ≈ serial, text ≈ varchar, numeric ≈ decimal ≈ real … */
export function typFamilie(typ: string): string {
  const t = (typ ?? "").toLowerCase();
  if (/^(integer|int|int[248]|smallint|bigint|serial|bigserial|smallserial|serial[248])\b/.test(t)) return "ganz";
  if (/^(text|varchar|character varying|char|character|bpchar|uuid)\b/.test(t)) return "text";
  if (/^(numeric|decimal|real|double precision|float|float[48]|money)\b/.test(t)) return "komma";
  if (/^date\b/.test(t)) return "datum";
  if (/^(timestamp|time)\b/.test(t)) return "zeit";
  if (/^(boolean|bool)\b/.test(t)) return "wahr";
  return t;
}
const FAMILIE_NAME: Record<string, string> = { ganz: "ganze Zahl", text: "Text", komma: "Kommazahl", datum: "Datum", zeit: "Zeit", wahr: "Wahrheitswert" };

export type ErMeldung = { text: string; schwer: boolean };
export type ErTabellenErgebnis = { name: string; status: "ok" | "fehler" | "fehlt"; meldungen: ErMeldung[] };
export type ErVergleich = { tabellen: ErTabellenErgebnis[]; zusaetzlich: string[]; alleOk: boolean };

const gleich = (a: string, b: string) => erNameSchluessel(a) === erNameSchluessel(b);
const mengeGleich = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.some((y) => gleich(x, y)));
const klammer = (l: string[]) => `(${l.join(", ")})`;

/** Eine erwartete Tabelle mit der passenden der Schüler:innen vergleichen */
function tabelleVergleichen(soll: ModellTabelle, ist: IstTabelle): ErMeldung[] {
  const m: ErMeldung[] = [];
  const T = soll.name;
  // Fremdschlüssel zuerst zuordnen: gleiche Spalten, sonst gleiches Ziel (dann heißt die Spalte bei dir anders)
  const istFks = [...ist.fks];
  const umbenannt = new Map<string, string>(); // Soll-Spalte → Ist-Spalte
  const fkPaare: { soll: ModellTabelle["fks"][number]; ist: IstFk | null }[] = [];
  for (const f of soll.fks) {
    let i = istFks.findIndex((x) => gleich(x.ziel, f.ziel) && mengeGleich(x.spalten, f.spalten));
    if (i < 0) i = istFks.findIndex((x) => gleich(x.ziel, f.ziel) && x.spalten.length === f.spalten.length && x.spalten.every((s) => !soll.spalten.some((ss) => gleich(ss.name, s) && !f.spalten.includes(ss.name))));
    const ist1 = i >= 0 ? istFks.splice(i, 1)[0] : null;
    if (ist1 && !mengeGleich(ist1.spalten, f.spalten)) f.spalten.forEach((s, k) => umbenannt.set(s, ist1.spalten[k]));
    fkPaare.push({ soll: f, ist: ist1 });
  }
  const istName = (s: string) => umbenannt.get(s) ?? s;

  // Spalten
  for (const s of soll.spalten) {
    const da = ist.spalten.find((x) => gleich(x.name, istName(s.name)));
    if (!da) {
      m.push({ text: `Spalte „${s.name}“ fehlt in „${T}“.`, schwer: true });
      continue;
    }
    if (umbenannt.has(s.name)) m.push({ text: `Fremdschlüssel-Spalte „${da.name}“ in „${T}“ heißt im Modell „${s.name}“ – passt auch.`, schwer: false });
    if (typFamilie(da.typ) !== typFamilie(s.typ)) m.push({ text: `Typ von „${T}.${s.name}“: im Modell ${s.typ.toUpperCase()} (${FAMILIE_NAME[typFamilie(s.typ)] ?? s.typ}), bei dir ${da.typ.toUpperCase()}.`, schwer: false });
  }
  for (const x of ist.spalten) if (!soll.spalten.some((s) => gleich(istName(s.name), x.name))) m.push({ text: `Spalte „${x.name}“ in „${T}“ kommt im Modell nicht vor.`, schwer: true });

  // Primärschlüssel
  const sollPk = soll.pk.map(istName);
  if (!ist.pk.length) m.push({ text: `„${T}“ hat keinen Primärschlüssel – er sollte ${klammer(soll.pk)} sein.`, schwer: true });
  else if (!mengeGleich(ist.pk, sollPk)) m.push({ text: `Primärschlüssel von „${T}“ sollte ${klammer(soll.pk)} sein, bei dir ist er ${klammer(ist.pk)}.`, schwer: true });

  // Fremdschlüssel
  for (const { soll: f, ist: x } of fkPaare) {
    const name = `${T}.${f.spalten.length === 1 ? f.spalten[0] : klammer(f.spalten)} → ${f.ziel}`;
    if (!x) {
      const spalteDa = f.spalten.every((s) => ist.spalten.some((c) => gleich(c.name, s)));
      m.push({ text: `Fremdschlüssel „${name}“ fehlt${spalteDa ? " (die Spalte ist da, aber REFERENCES fehlt)" : ""}.`, schwer: true });
      continue;
    }
    if (f.unique) {
      const sp = x.spalten;
      const eindeutig = ist.unique.some((u) => mengeGleich(u, sp)) || mengeGleich(ist.pk, sp);
      if (!eindeutig) m.push({ text: `„${T}.${sp.join(", ")}“ sollte UNIQUE sein (1:1-Beziehung „${f.beziehung || f.ziel}“).`, schwer: true });
    }
  }
  for (const x of istFks) m.push({ text: `Fremdschlüssel „${T}.${x.spalten.join(", ")} → ${x.ziel}“ kommt im Modell nicht vor.`, schwer: true });
  return m;
}

/** Modell (Soll) mit den Tabellen der Schüler:innen (Ist) vergleichen – Meldungen je Tabelle */
export function erVergleichen(modell: RelationenModell, ist: IstTabelle[]): ErVergleich {
  const uebrig = [...ist];
  const tabellen: ErTabellenErgebnis[] = modell.tabellen.map((soll) => {
    const i = uebrig.findIndex((t) => gleich(t.name, soll.name));
    if (i < 0) return { name: soll.name, status: "fehlt", meldungen: [{ text: `Tabelle „${soll.name}“ fehlt.`, schwer: true }] };
    const [t] = uebrig.splice(i, 1);
    // Soll-Fremdschlüssel zeigen auf Soll-Namen; Ist-Ziele werden über erNameSchluessel verglichen
    const meldungen = tabelleVergleichen(soll, t);
    return { name: soll.name, status: meldungen.some((x) => x.schwer) ? "fehler" : "ok", meldungen };
  });
  const zusaetzlich = uebrig.map((t) => t.name);
  return { tabellen, zusaetzlich, alleOk: tabellen.every((t) => t.status === "ok") && !zusaetzlich.length };
}
