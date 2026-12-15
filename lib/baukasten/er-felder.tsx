"use client";

/**
 * Baukasten-Felder des Datenbank-Bausteins „er“ (Schalter er_diagramm), eingebunden in lib/baukasten/puck-config.tsx:
 * Titel, Aufgabe, Modus (zeigen / tabellen üben), Entitäten (Name, Attribute mit Datentyp und Primärschlüssel, optional
 * Position), Beziehungen (Von/Nach als Auswahl der aktuellen Entitäten, Kardinalität 1:1, 1:n, n:m, Attribute) und bis
 * zu 3 gestufte Tipps. Die ids der Entitäten vergibt erDaten (resolveData) selbst.
 */
import type { ReactElement } from "react";
import type { ComponentConfig, CustomField, Field, Fields } from "@puckeditor/core";
import { ER_KARDINALITAETEN, ER_MODI, ER_MODUS_NAME, erBezeichner, MAX_ATTRIBUTE, MAX_BEZIEHUNG_ATTRIBUTE, MAX_BEZIEHUNGEN, MAX_ENTITAETEN, MAX_ER_TIPPS, type ErAttribut } from "@/lib/code/er-baustein";

type Props = Record<string, unknown>;

const text = (label: string): Field => ({ type: "text", label });
const lang = (label: string): Field => ({ type: "textarea", label });
const TYP_VORSCHLAEGE = ["integer", "serial", "varchar(50)", "text", "date", "numeric(8,2)", "boolean"];

/** Attribute: je Zeile Name, Datentyp und (bei Entitäten) Primärschlüssel */
function attributFeld(label: string, mitPk: boolean, max: number): CustomField<ErAttribut[] | undefined> {
  return {
    type: "custom",
    label,
    render: ({ value, onChange, readOnly, name }): ReactElement => {
      const werte = value ?? [];
      const setze = (i: number, neu: Partial<ErAttribut>) => onChange(werte.map((x, j) => (j === i ? { ...x, ...neu } : x)));
      return (
        <div className="bk-feld-liste" data-feld={mitPk ? "er-attribute" : "er-b-attribute"}>
          <span className="bk-feld-titel">{label}</span>
          {werte.map((a, i) => (
            <div key={i} className="reihe" style={{ gap: 4, flexWrap: "wrap" }}>
              <input className="eingabe" style={{ flex: "2 1 8em" }} name={`${name}.${i}.name`} value={a.name} readOnly={readOnly} placeholder="Name" maxLength={60} onChange={(e) => setze(i, { name: e.target.value })} aria-label={`Attribut ${i + 1}: Name`} />
              <input className="eingabe mono" style={{ flex: "1 1 6em" }} name={`${name}.${i}.typ`} value={a.typ} readOnly={readOnly} placeholder="integer" maxLength={40} list="er-typen" onChange={(e) => setze(i, { typ: e.target.value })} aria-label={`Attribut ${i + 1}: Datentyp`} />
              {mitPk && (
                <label className="klein" title="Primärschlüssel">
                  <input type="checkbox" checked={a.pk} disabled={readOnly} onChange={(e) => setze(i, { pk: e.target.checked })} /> PK
                </label>
              )}
              {!readOnly && (
                <button type="button" className="knopf geist klein" aria-label="Attribut entfernen" onClick={() => onChange(werte.filter((_, j) => j !== i))}>
                  ✕
                </button>
              )}
            </div>
          ))}
          <datalist id="er-typen">
            {TYP_VORSCHLAEGE.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
          {!readOnly && werte.length < max && (
            <button type="button" className="knopf geist klein" onClick={() => onChange([...werte, { name: "", typ: werte.length || !mitPk ? "varchar(50)" : "integer", pk: mitPk && !werte.length }])}>
              + Attribut
            </button>
          )}
          {mitPk && <span className="klein leise">PK = Primärschlüssel (unterstrichen). Mehrere PK = zusammengesetzter Schlüssel. Fremdschlüssel nicht eintragen – die leitet Prepped aus den Beziehungen ab.</span>}
        </div>
      );
    },
  };
}

const tippsFeld: CustomField<string[] | undefined> = {
  type: "custom",
  label: "Tipps",
  render: ({ value, onChange, readOnly, name }): ReactElement => {
    const werte = value ?? [];
    return (
      <div className="bk-feld-liste" data-feld="er-tipps">
        <span className="bk-feld-titel">Gestufte Tipps (höchstens {MAX_ER_TIPPS}, nur beim Üben)</span>
        {werte.map((w, i) => (
          <div key={i} className="reihe">
            <textarea name={`${name}.${i}`} value={w} rows={2} readOnly={readOnly} placeholder={i === 0 ? "Erst ein Denkanstoß …" : `Tipp ${i + 1} (konkreter)`} onChange={(e) => onChange(werte.map((x, j) => (j === i ? e.target.value : x)))} />
            {!readOnly && (
              <button type="button" className="knopf geist klein" aria-label="Tipp entfernen" onClick={() => onChange(werte.filter((_, j) => j !== i))}>
                ✕
              </button>
            )}
          </div>
        ))}
        {!readOnly && werte.length < MAX_ER_TIPPS && (
          <button type="button" className="knopf geist klein" onClick={() => onChange([...werte, ""])}>
            + Tipp
          </button>
        )}
      </div>
    );
  },
};

const posFeld = (label: string): Field => ({ type: "number", label, min: -5000, max: 5000, step: 10 });

function beziehungenFeld(entitaeten: { id: string; name: string }[]): Field {
  const wahl = { type: "select" as const, options: [{ label: "– Entität wählen –", value: "" }, ...entitaeten.map((e) => ({ label: e.name || e.id, value: e.id }))] };
  const name = new Map(entitaeten.map((e) => [e.id, e.name]));
  return {
    type: "array",
    label: `Beziehungen (höchstens ${MAX_BEZIEHUNGEN}) – 1:n: Von = 1-Seite, Nach = n-Seite (bekommt den Fremdschlüssel)`,
    arrayFields: {
      name: text("Name (Verb, z. B. besucht, belegt)"),
      von: { ...wahl, label: "Von" },
      kardinalitaet: { type: "select", label: "Kardinalität", options: ER_KARDINALITAETEN.map((k) => ({ label: k === "1:1" ? "1:1 (Fremdschlüssel UNIQUE bei Nach)" : k === "1:n" ? "1:n (Fremdschlüssel bei Nach)" : "n:m (eigene Tabelle)", value: k })) },
      nach: { ...wahl, label: "Nach" },
      attribute: attributFeld(`Attribute der Beziehung (höchstens ${MAX_BEZIEHUNG_ATTRIBUTE}, z. B. Note bei „belegt“)`, false, MAX_BEZIEHUNG_ATTRIBUTE) as Field,
    },
    defaultItemProps: { id: "", name: "", von: "", nach: "", kardinalitaet: "1:n", attribute: [] },
    getItemSummary: (x: Props) => `${name.get(String(x.von)) || "?"} ${String(x.kardinalitaet ?? "")} ${name.get(String(x.nach)) || "?"}${x.name ? ` (${String(x.name)})` : ""}`.slice(0, 60),
    max: MAX_BEZIEHUNGEN,
  };
}

export const ER_FELDER: Fields = {
  titel: text("Titel"),
  text: lang("Aufgabe (Markdown) – z. B. „Eine Schule verwaltet Klassen … Schreib die CREATE TABLE-Anweisungen.“"),
  modus: { type: "select", label: "Modus", options: ER_MODI.map((m) => ({ label: ER_MODUS_NAME[m], value: m })) },
  entitaeten: {
    type: "array",
    label: `Entitäten (höchstens ${MAX_ENTITAETEN}) – Position leer = automatisch (gilt nur, wenn alle eine haben)`,
    arrayFields: {
      name: text("Name (z. B. Schueler)"),
      attribute: attributFeld(`Attribute (höchstens ${MAX_ATTRIBUTE})`, true, MAX_ATTRIBUTE) as Field,
      x: posFeld("Position x (Mitte, z. B. 150, 450, 750; leer = automatisch)"),
      y: posFeld("Position y (Mitte, z. B. 100, 350; leer = automatisch)"),
    },
    defaultItemProps: { id: "", name: "", attribute: [{ name: "", typ: "integer", pk: true }] },
    getItemSummary: (x: Props, i?: number) => String((x.name as string) || `Entität ${(i ?? 0) + 1}`).slice(0, 60),
    max: MAX_ENTITAETEN,
  },
  beziehungen: beziehungenFeld([]),
  tipps: tippsFeld as Field,
};

/** Von/Nach als Auswahl der aktuellen Entitäten */
export function erFelder(fields: Fields, props: Props): Fields {
  const ents = (Array.isArray(props.entitaeten) ? props.entitaeten : []) as { id?: string; name?: string }[];
  return { ...fields, beziehungen: beziehungenFeld(ents.filter((e) => e.id).map((e) => ({ id: String(e.id), name: String(e.name ?? "") }))) };
}

/** ids für neue Entitäten/Beziehungen (aus dem Namen, eindeutig), leere Positionen weg */
export const erDaten: NonNullable<ComponentConfig["resolveData"]> = (data) => {
  const p = (data.props ?? {}) as Props;
  const vergeben = new Set<string>();
  const neueId = (basis: string, vorher: unknown) => {
    let id = typeof vorher === "string" && vorher && !vergeben.has(vorher) ? vorher : erBezeichner(basis || "e").toLowerCase().slice(0, 30);
    let n = 2;
    const b = id;
    while (vergeben.has(id)) id = `${b}${n++}`;
    vergeben.add(id);
    return id;
  };
  let geaendert = false;
  const entitaeten = (Array.isArray(p.entitaeten) ? p.entitaeten : []).map((e: Props) => {
    const id = neueId(String(e.name ?? ""), e.id);
    const neu: Props = { ...e, id };
    for (const k of ["x", "y"] as const) if (k in neu && (typeof neu[k] !== "number" || !Number.isFinite(neu[k]))) delete neu[k];
    if (id !== e.id || Object.keys(neu).length !== Object.keys(e).length) geaendert = true;
    return neu;
  });
  const beziehungen = (Array.isArray(p.beziehungen) ? p.beziehungen : []).map((r: Props) => {
    const id = neueId(`b_${String(r.name ?? "")}`, r.id);
    if (id !== r.id) geaendert = true;
    return { ...r, id };
  });
  return geaendert ? { ...data, props: { ...p, entitaeten, beziehungen } } : data;
};
