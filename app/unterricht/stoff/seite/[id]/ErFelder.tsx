"use client";
/**
 * Schalter er_diagramm: Felder des Bausteins „ER-Diagramm“ im alten Editor (eingebunden in UebungFelder.tsx).
 * Entitäten mit Attributen (Name, Datentyp, Primärschlüssel), Beziehungen (Von, Kardinalität, Nach, Attribute), Modus,
 * Tipps. Positionen setzt nur der neue Baukasten; hier ordnet Prepped automatisch an.
 */
import type { ReactNode } from "react";
import Auswahl from "@/components/Auswahl";
import type { Block } from "@/lib/bloecke";
import { ER_KARDINALITAETEN, ER_MODI, erWarnungen, MAX_ATTRIBUTE, MAX_BEZIEHUNG_ATTRIBUTE, MAX_BEZIEHUNGEN, MAX_ENTITAETEN, MAX_ER_TIPPS, type ErAttribut, type ErBlock, type ErKardinalitaet, type ErModus } from "@/lib/code/er-baustein";
import { useSprache } from "@/components/SprachKontext";
import type { Sprachdatei } from "@/lib/sprache";
import { listeAendern, ListenKnoepfe, Textfeld, Zeile } from "./EditorTeile";

const DE = {
  aufgabe: "Aufgabe (Markdown)",
  modus: "Modus",
  modi: { zeigen: "Zeigen (Diagramm, Relationenmodell, CREATE TABLE)", tabellen: "Üben: Schüler:innen schreiben CREATE TABLE, Prepped prüft" } as Record<ErModus, string>,
  entitaeten: "Entitäten (Fremdschlüssel nicht eintragen – Prepped leitet sie aus den Beziehungen ab; PK = Primärschlüssel)",
  entitaet: (i: number) => `Entität ${i}: Name`,
  attrName: "Name",
  attrTyp: "Datentyp",
  attribut: "Attribut",
  neueEntitaet: "Entität",
  beziehungen: "Beziehungen (1:n: Von = 1-Seite, Nach = n-Seite mit dem Fremdschlüssel; n:m wird eine eigene Tabelle)",
  bezName: (i: number) => `Beziehung ${i}: Name (Verb)`,
  von: "Von",
  nach: "Nach",
  kardinalitaet: "Kardinalität",
  bezAttribute: "Attribute der Beziehung (z. B. Note)",
  neueBeziehung: "Beziehung",
  waehlen: "– wählen –",
  tipps: "Gestufte Tipps (höchstens 3, nur beim Üben)",
  tipp: "Tipp",
};
const TEXTE: Sprachdatei<typeof DE> = {
  de: DE,
  en: {
    aufgabe: "Task (Markdown)",
    modus: "Mode",
    modi: { zeigen: "Show (diagram, relational model, CREATE TABLE)", tabellen: "Practice: students write CREATE TABLE, Prepped checks" },
    entitaeten: "Entities (do not add foreign keys – Prepped derives them from the relationships; PK = primary key)",
    entitaet: (i) => `Entity ${i}: name`,
    attrName: "Name",
    attrTyp: "Data type",
    attribut: "Attribute",
    neueEntitaet: "Entity",
    beziehungen: "Relationships (1:n: From = 1 side, To = n side with the foreign key; n:m becomes its own table)",
    bezName: (i) => `Relationship ${i}: name (verb)`,
    von: "From",
    nach: "To",
    kardinalitaet: "Cardinality",
    bezAttribute: "Attributes of the relationship (e.g. grade)",
    neueBeziehung: "Relationship",
    waehlen: "– choose –",
    tipps: "Graded hints (at most 3, practice only)",
    tipp: "Hint",
  },
};

function Plus({ text, onClick }: { text: string; onClick: () => void }) {
  return (
    <button type="button" className="knopf geist klein" style={{ justifySelf: "start" }} onClick={onClick}>
      + {text}
    </button>
  );
}

function Attribute({ liste, setze, mitPk, max }: { liste: ErAttribut[]; setze: (l: ErAttribut[]) => void; mitPk: boolean; max: number }) {
  const t = TEXTE[useSprache()];
  const aendern = (i: number, neu: Partial<ErAttribut>) => setze(liste.map((x, j) => (j === i ? { ...x, ...neu } : x)));
  return (
    <div className="stapel" style={{ gap: 4 }}>
      {liste.map((a, i) => (
        <div key={i} className="reihe" style={{ gap: 6, flexWrap: "wrap" }}>
          <input className="eingabe klein-eingabe" value={a.name} maxLength={60} aria-label={`${t.attribut} ${i + 1}: ${t.attrName}`} placeholder={t.attrName} onChange={(e) => aendern(i, { name: e.target.value })} />
          <input className="eingabe klein-eingabe mono" value={a.typ} maxLength={40} aria-label={`${t.attribut} ${i + 1}: ${t.attrTyp}`} placeholder="integer" onChange={(e) => aendern(i, { typ: e.target.value })} />
          {mitPk && (
            <label className="haken">
              <input type="checkbox" checked={a.pk} onChange={(e) => aendern(i, { pk: e.target.checked })} /> PK
            </label>
          )}
          <button type="button" className="symbol-knopf" onClick={() => setze(liste.filter((_, j) => j !== i))}>
            ✕
          </button>
        </div>
      ))}
      {liste.length < max && <Plus text={t.attribut} onClick={() => setze([...liste, { name: "", typ: liste.length || !mitPk ? "varchar(50)" : "integer", pk: mitPk && !liste.length }])} />}
    </div>
  );
}

export default function ErFelder({ b, setze, titel }: { b: ErBlock; setze: (b: Block) => void; titel: ReactNode }) {
  const t = TEXTE[useSprache()];
  const warnungen = erWarnungen(b);
  const neueId = (pre: string, da: string[]) => {
    let n = da.length + 1;
    while (da.includes(`${pre}${n}`)) n++;
    return `${pre}${n}`;
  };
  const ent = (i: number, neu: Partial<ErBlock["entitaeten"][number]>) => setze({ ...b, entitaeten: b.entitaeten.map((x, j) => (j === i ? { ...x, ...neu } : x)) });
  const bez = (i: number, neu: Partial<ErBlock["beziehungen"][number]>) => setze({ ...b, beziehungen: b.beziehungen.map((x, j) => (j === i ? { ...x, ...neu } : x)) });
  const wahl = (wert: string, aendern: (id: string) => void, label: string) => (
    <label className="feld">
      <span className="hilfe">{label}</span>
      <Auswahl className="eingabe" value={wert} onChange={(e) => aendern(e.target.value)}>
        <option value="">{t.waehlen}</option>
        {b.entitaeten.map((e) => (
          <option key={e.id} value={e.id}>
            {e.name || e.id}
          </option>
        ))}
      </Auswahl>
    </label>
  );
  return (
    <>
      {titel}
      <Textfeld label={t.aufgabe} wert={b.text} setze={(text) => setze({ ...b, text })} />
      <label className="feld">
        <span className="hilfe">{t.modus}</span>
        <Auswahl className="eingabe" value={b.modus} onChange={(e) => setze({ ...b, modus: e.target.value as ErModus })}>
          {ER_MODI.map((m) => (
            <option key={m} value={m}>
              {t.modi[m]}
            </option>
          ))}
        </Auswahl>
      </label>
      <span className="hilfe">{t.entitaeten}</span>
      {b.entitaeten.map((e, i) => (
        <div key={e.id} className="bk-unterteil">
          <ListenKnoepfe i={i} n={b.entitaeten.length} setze={(a) => setze({ ...b, entitaeten: listeAendern(b.entitaeten, i, a) })} />
          <Zeile label={t.entitaet(i + 1)} wert={e.name} setze={(name) => ent(i, { name })} />
          <Attribute liste={e.attribute} setze={(attribute) => ent(i, { attribute })} mitPk max={MAX_ATTRIBUTE} />
        </div>
      ))}
      {b.entitaeten.length < MAX_ENTITAETEN && (
        <Plus
          text={t.neueEntitaet}
          onClick={() =>
            setze({
              ...b,
              // neue Entität: automatische Anordnung (eigene Positionen gelten nur, wenn alle eine haben)
              entitaeten: [...b.entitaeten.map((x) => ({ id: x.id, name: x.name, attribute: x.attribute })), { id: neueId("e", b.entitaeten.map((x) => x.id)), name: "", attribute: [{ name: "", typ: "integer", pk: true }] }],
            })
          }
        />
      )}
      <span className="hilfe">{t.beziehungen}</span>
      {b.beziehungen.map((r, i) => (
        <div key={r.id} className="bk-unterteil">
          <ListenKnoepfe i={i} n={b.beziehungen.length} setze={(a) => setze({ ...b, beziehungen: listeAendern(b.beziehungen, i, a) })} />
          <Zeile label={t.bezName(i + 1)} wert={r.name} setze={(name) => bez(i, { name })} />
          <div className="formular-raster">
            {wahl(r.von, (von) => bez(i, { von }), t.von)}
            <label className="feld">
              <span className="hilfe">{t.kardinalitaet}</span>
              <Auswahl className="eingabe" value={r.kardinalitaet} onChange={(e) => bez(i, { kardinalitaet: e.target.value as ErKardinalitaet })}>
                {ER_KARDINALITAETEN.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </Auswahl>
            </label>
            {wahl(r.nach, (nach) => bez(i, { nach }), t.nach)}
          </div>
          <span className="hilfe">{t.bezAttribute}</span>
          <Attribute liste={r.attribute ?? []} setze={(attribute) => bez(i, { attribute })} mitPk={false} max={MAX_BEZIEHUNG_ATTRIBUTE} />
        </div>
      ))}
      {b.beziehungen.length < MAX_BEZIEHUNGEN && (
        <Plus text={t.neueBeziehung} onClick={() => setze({ ...b, beziehungen: [...b.beziehungen, { id: neueId("b", [...b.beziehungen.map((x) => x.id), ...b.entitaeten.map((x) => x.id)]), name: "", von: "", nach: "", kardinalitaet: "1:n" }] })} />
      )}
      {warnungen.map((w, i) => (
        <span key={i} className="meldung fehler klein">
          {w}
        </span>
      ))}
      {b.modus === "tabellen" && (
        <>
          <span className="hilfe">{t.tipps}</span>
          <div className="stapel" style={{ gap: 6 }}>
            {b.tipps.map((x, k) => (
              <div key={k} className="reihe" style={{ gap: 6 }}>
                <input className="eingabe klein-eingabe" value={x} aria-label={`${t.tipp} ${k + 1}`} onChange={(e) => setze({ ...b, tipps: b.tipps.map((y, m) => (m === k ? e.target.value : y)) })} />
                <button type="button" className="symbol-knopf" onClick={() => setze({ ...b, tipps: b.tipps.filter((_, m) => m !== k) })}>
                  ✕
                </button>
              </div>
            ))}
            {b.tipps.length < MAX_ER_TIPPS && <Plus text={t.tipp} onClick={() => setze({ ...b, tipps: [...b.tipps, ""] })} />}
          </div>
        </>
      )}
    </>
  );
}
