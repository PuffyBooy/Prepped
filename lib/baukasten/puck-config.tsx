"use client";

import { useState, type ReactElement, type ReactNode } from "react";
import type { ComponentConfig, Config, CustomField, Field, Fields, SlotComponent } from "@puckeditor/core";
import { BlockAnzeige, type MaterialInfo } from "@/components/bloecke/BloeckeAnzeige";
import { BLOCK_TYPEN, KASTEN_ARTEN, KASTEN_NAME, LAYOUT_TYPEN, leererBlock, type Block, type BlockTyp } from "@/lib/bloecke";
import { LAYOUT_KOMPONENTEN } from "./umwandler";

/**
 * Puck-Konfiguration des Baukastens: alle Inhalts-Blöcke (lib/bloecke.ts) und die Layout-Blöcke.
 * Die Namen der Komponenten sind genau die Puck-Typen aus lib/baukasten/umwandler.ts.
 * Angezeigt wird mit den vorhandenen Block-Komponenten; das Aussehen der Layouts kommt später mit den Stilen.
 */

type PuckTyp = BlockTyp | (typeof LAYOUT_KOMPONENTEN)[number];
type Props = Record<string, unknown>;

/* ------------------------------ Felder ------------------------------ */

const text = (label: string): Field => ({ type: "text", label });
const lang = (label: string): Field => ({ type: "textarea", label });
const zahl = (label: string, min?: number, max?: number, step?: number): Field => ({ type: "number", label, min, max, step });
const janein = (label: string): Field => ({
  type: "radio",
  label,
  options: [
    { label: "Ja", value: true },
    { label: "Nein", value: false },
  ],
});
const liste = (label: string, arrayFields: Record<string, Field>, defaultItemProps: Props, zusammenfassung: (x: Props) => unknown): Field => ({
  type: "array",
  label,
  arrayFields,
  defaultItemProps,
  getItemSummary: (x: Props, i?: number) => String(zusammenfassung(x) || `Eintrag ${(i ?? 0) + 1}`).slice(0, 60),
});

/** Liste von Texten (Antworten, Schritte, Tipps …): je Eintrag ein Textfeld, Einträge dürfen Zeilenumbrüche haben */
function textListe(label: string, max?: number): CustomField<string[] | undefined> {
  return {
    type: "custom",
    label,
    render: ({ value, onChange, readOnly, name }): ReactElement => {
      const werte = value ?? [];
      return (
        <div className="bk-feld-liste">
          <span className="bk-feld-titel">{label}</span>
          {werte.map((w, i) => (
            <div key={i} className="reihe">
              <textarea name={`${name}.${i}`} value={w} rows={2} readOnly={readOnly} onChange={(e) => onChange(werte.map((x, j) => (j === i ? e.target.value : x)))} />
              {!readOnly && (
                <button type="button" className="knopf geist klein" aria-label="Eintrag entfernen" onClick={() => onChange(werte.filter((_, j) => j !== i))}>
                  ✕
                </button>
              )}
            </div>
          ))}
          {!readOnly && (max === undefined || werte.length < max) && (
            <button type="button" className="knopf geist klein" onClick={() => onChange([...werte, ""])}>
              + Eintrag
            </button>
          )}
        </div>
      );
    },
  };
}

const tipps = textListe("Tipps (höchstens 3)", 3);

const FELDER: Record<BlockTyp, Fields> = {
  ueberschrift: { text: text("Überschrift") },
  text: { md: lang("Text (Markdown, Formeln mit $…$)") },
  kasten: {
    art: { type: "select", label: "Art", options: KASTEN_ARTEN.map((a) => ({ label: KASTEN_NAME[a], value: a })) },
    titel: text("Titel"),
    md: lang("Text"),
  },
  lernkarten: { titel: text("Titel"), karten: liste("Karten", { vorne: lang("Vorderseite"), hinten: lang("Rückseite") }, { vorne: "", hinten: "" }, (k) => k.vorne) },
  quiz: {
    titel: text("Titel"),
    fragen: liste(
      "Fragen",
      { frage: lang("Frage"), antworten: textListe("Antworten", 10), richtig: zahl("Richtige Antwort (0 = erste)", 0, 9, 1), erklaerung: lang("Erklärung") },
      { frage: "", antworten: ["", ""], richtig: 0, erklaerung: "" },
      (f) => f.frage,
    ),
  },
  aufgaben: {
    titel: text("Titel"),
    aufgaben: liste("Aufgaben", { frage: lang("Aufgabe"), loesung: lang("Lösung"), tipps }, { frage: "", loesung: "" }, (a) => a.frage),
  },
  lueckentext: { titel: text("Titel"), text: lang("Text mit [[Lücken]]") },
  zuordnen: { titel: text("Titel"), paare: liste("Paare", { links: text("Links"), rechts: text("Rechts") }, { links: "", rechts: "" }, (p) => p.links) },
  reihenfolge: { titel: text("Titel"), schritte: textListe("Schritte in der richtigen Reihenfolge", 30) },
  richtigfalsch: {
    titel: text("Titel"),
    aussagen: liste("Aussagen", { aussage: lang("Aussage"), richtig: janein("Richtig?"), erklaerung: lang("Erklärung") }, { aussage: "", richtig: true, erklaerung: "" }, (a) => a.aussage),
  },
  rechnen: {
    titel: text("Titel"),
    aufgaben: liste(
      "Aufgaben",
      {
        frage: lang("Angabe mit {a} und {=a*b}"),
        variablen: liste("Variablen", { name: text("Name (ein Buchstabe)"), min: zahl("von"), max: zahl("bis"), schritt: zahl("Schritt", 0) }, { name: "a", min: 1, max: 10, schritt: 1 }, (v) => v.name),
        ergebnis: text("Ergebnis-Formel"),
        einheit: text("Einheit"),
        stellen: zahl("Nachkommastellen", 0, 6, 1),
        loesung: lang("Lösungsweg"),
        tipps,
      },
      { frage: "", variablen: [{ name: "a", min: 1, max: 10, schritt: 1 }], ergebnis: "", einheit: "", stellen: 2, loesung: "" },
      (a) => a.frage,
    ),
  },
  fehlersuche: {
    titel: text("Titel"),
    aufgaben: liste(
      "Aufgaben",
      { angabe: lang("Angabe"), schritte: textListe("Schritte", 20), fehler: zahl("Falscher Schritt (0 = erster)", 0, 19, 1), erklaerung: lang("Erklärung") },
      { angabe: "", schritte: ["", ""], fehler: 0, erklaerung: "" },
      (a) => a.angabe,
    ),
  },
  erklaeren: { titel: text("Titel"), fragen: liste("Fragen", { frage: lang("Frage"), muster: lang("Musterlösung") }, { frage: "", muster: "" }, (f) => f.frage) },
  vokabeln: {
    titel: text("Titel"),
    links: text("Sprache links"),
    rechts: text("Sprache rechts"),
    paare: liste("Wörter", { wort: text("Wort"), bedeutung: text("Bedeutung") }, { wort: "", bedeutung: "" }, (p) => p.wort),
  },
  schreiben: {
    titel: text("Titel"),
    auftrag: lang("Auftrag"),
    sprache: text("Sprache (leer = Deutsch)"),
    minWoerter: zahl("Mindestens Wörter", 0, 2000, 10),
    maxWoerter: zahl("Höchstens Wörter", 0, 5000, 10),
    kriterien: textListe("Kriterien", 6),
  },
  funktion: {
    titel: text("Titel"),
    text: lang("Text"),
    terme: liste("Funktionen", { term: text("Term, z. B. k*x+d"), name: text("Name") }, { term: "", name: "f" }, (t) => t.term),
    regler: liste(
      "Schieberegler",
      { name: text("Parameter"), min: zahl("von"), max: zahl("bis"), schritt: zahl("Schritt", 0), start: zahl("Start") },
      { name: "k", min: -5, max: 5, schritt: 0.5, start: 1 },
      (r) => r.name,
    ),
    xMin: zahl("x von"),
    xMax: zahl("x bis"),
    yMin: zahl("y von"),
    yMax: zahl("y bis"),
  },
  bild: { materialId: zahl("Material", 1), beschriftung: text("Beschriftung") },
  video: { materialId: zahl("Material (leer bei Link)", 1), url: text("YouTube-/Vimeo-Link"), titel: text("Titel") },
  "video-stelle": { materialId: zahl("Material", 1), start: zahl("Start (Sekunden)", 0, 36_000, 1), titel: text("Titel") },
  datei: { materialId: zahl("Material", 1), titel: text("Titel"), anzeigen: janein("PDF direkt auf der Seite zeigen?") },
  link: { url: text("Adresse"), titel: text("Titel"), text: text("Beschreibung") },
};

/* ------------------------------ Komponenten ------------------------------ */

/** Puck-Props → Block (ohne Puck-eigene Felder) */
function alsBlock(typ: BlockTyp, props: Props): Block {
  const { id, _blockId, puck: _puck, editMode: _editMode, ...rest } = props;
  void _puck;
  void _editMode;
  return { ...rest, id: typeof _blockId === "string" && _blockId ? _blockId : id, typ } as Block;
}

function inhaltsKomponente(typ: BlockTyp, materialien: Record<number, MaterialInfo>): ComponentConfig {
  const name = BLOCK_TYPEN.find((t) => t.typ === typ)!.name;
  const { id: _id, typ: _typ, ...defaultProps } = leererBlock(typ) as Props;
  void _id;
  void _typ;
  return {
    label: name,
    fields: FELDER[typ],
    defaultProps,
    render: (props) => <BlockAnzeige b={alsBlock(typ, props)} materialien={materialien} />,
  };
}

const layoutName = (typ: string) => LAYOUT_TYPEN.find((t) => t.typ === typ)!.name;
const slot: Field = { type: "slot" };

function TabsAnzeige({ tabs }: { tabs: { titel: string; inhalt: SlotComponent }[] }) {
  const [aktiv, setAktiv] = useState(0);
  return (
    <div className="bk-tabs">
      <div role="tablist" className="bk-tabs-leiste">
        {tabs.map((t, i) => (
          <button key={i} type="button" role="tab" aria-selected={i === aktiv} onClick={() => setAktiv(i)}>
            {t.titel || `Tab ${i + 1}`}
          </button>
        ))}
      </div>
      {tabs.map((t, i) => {
        const Inhalt = t.inhalt;
        return (
          <div key={i} role="tabpanel" hidden={i !== aktiv}>
            <Inhalt />
          </div>
        );
      })}
    </div>
  );
}

const spaltenStil = (n: number) => ({ display: "grid", gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, gap: 16 });

const LAYOUTS: Record<(typeof LAYOUT_KOMPONENTEN)[number], ComponentConfig> = {
  abschnitt: {
    label: layoutName("abschnitt"),
    fields: { titel: text("Titel"), inhalt: slot },
    defaultProps: { titel: "", inhalt: [] },
    render: ({ titel, inhalt: Inhalt }) => (
      <section className="bk-abschnitt">
        {titel ? <h2 className="bk-ueberschrift">{titel}</h2> : null}
        <Inhalt />
      </section>
    ),
  },
  spalten2: {
    label: `${layoutName("spalten")}: 2`,
    fields: { spalte1: slot, spalte2: slot },
    defaultProps: { spalte1: [], spalte2: [] },
    render: ({ spalte1: S1, spalte2: S2 }) => (
      <div className="bk-spalten bk-spalten-2" style={spaltenStil(2)}>
        <S1 />
        <S2 />
      </div>
    ),
  },
  spalten3: {
    label: `${layoutName("spalten")}: 3`,
    fields: { spalte1: slot, spalte2: slot, spalte3: slot },
    defaultProps: { spalte1: [], spalte2: [], spalte3: [] },
    render: ({ spalte1: S1, spalte2: S2, spalte3: S3 }) => (
      <div className="bk-spalten bk-spalten-3" style={spaltenStil(3)}>
        <S1 />
        <S2 />
        <S3 />
      </div>
    ),
  },
  raster: {
    label: layoutName("raster"),
    fields: { karten: liste("Karten", { titel: text("Titel"), inhalt: slot }, { titel: "", inhalt: [] }, (k) => k.titel) },
    defaultProps: {
      karten: [
        { titel: "", inhalt: [] },
        { titel: "", inhalt: [] },
      ],
    },
    render: ({ karten }) => (
      <div className="bk-raster" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 16 }}>
        {(karten as { titel: string; inhalt: SlotComponent }[]).map((k, i) => {
          const Inhalt = k.inhalt;
          return (
            <article key={i} className="bk-raster-karte">
              {k.titel ? <h3>{k.titel}</h3> : null}
              <Inhalt />
            </article>
          );
        })}
      </div>
    ),
  },
  tabs: {
    label: layoutName("tabs"),
    fields: { tabs: liste("Tabs", { titel: text("Titel"), inhalt: slot }, { titel: "", inhalt: [] }, (t) => t.titel) },
    defaultProps: {
      tabs: [
        { titel: "Tab 1", inhalt: [] },
        { titel: "Tab 2", inhalt: [] },
      ],
    },
    render: ({ tabs }) => <TabsAnzeige tabs={tabs as { titel: string; inhalt: SlotComponent }[]} />,
  },
  aufklappen: {
    label: layoutName("aufklappen"),
    fields: { titel: text("Titel"), offen: janein("Am Anfang offen?"), inhalt: slot },
    defaultProps: { titel: "", offen: false, inhalt: [] },
    render: ({ titel, offen, inhalt: Inhalt }) => (
      <details className="bk-aufklappen" open={Boolean(offen)}>
        <summary>{titel || "Mehr anzeigen"}</summary>
        <Inhalt />
      </details>
    ),
  },
};

const UEBUNGEN: BlockTyp[] = ["lernkarten", "quiz", "aufgaben", "lueckentext", "zuordnen", "reihenfolge", "richtigfalsch", "rechnen", "fehlersuche", "erklaeren", "vokabeln", "schreiben", "funktion"];
const MEDIEN: BlockTyp[] = ["bild", "video", "video-stelle", "datei", "link"];

/** Die Puck-Konfiguration; `materialien` wie bei BloeckeAnzeige (für Bilder, Videos, Dateien) */
export function baukastenConfig(materialien: Record<number, MaterialInfo> = {}): Config {
  const components = {} as Record<PuckTyp, ComponentConfig>;
  for (const { typ } of BLOCK_TYPEN) components[typ] = inhaltsKomponente(typ, materialien);
  Object.assign(components, LAYOUTS);
  return {
    components,
    categories: {
      layout: { title: "Layout", components: [...LAYOUT_KOMPONENTEN] },
      inhalt: { title: "Inhalt", components: ["ueberschrift", "text", "kasten"] },
      uebungen: { title: "Übungen", components: UEBUNGEN },
      medien: { title: "Medien", components: MEDIEN },
    },
    root: { render: ({ children }: { children: ReactNode }) => <div className="bk-seite">{children}</div> },
  };
}
