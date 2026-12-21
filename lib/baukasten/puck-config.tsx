"use client";

import Auswahl from "@/components/Auswahl";
import type { ReactElement, ReactNode } from "react";
import type { ComponentConfig, Config, CustomField, Field, Fields, SlotComponent } from "@puckeditor/core";
import TextEditor from "@/components/baukasten/TextEditor";
import BildSuche from "@/components/baukasten/BildSuche";
import { AntippStellenAusPuck } from "@/components/baukasten/AntippStellenFeld";
import { UnklarAbzeichen } from "@/components/baukasten/unklar-kontext";
import { BlockAnzeige, type MaterialInfo } from "@/components/bloecke/BloeckeAnzeige";
import { LayoutAbschnitt, LayoutAufklappen, LayoutRaster, LayoutSpalten, LayoutTabs } from "@/components/bloecke/Layouts";
import { BLOCK_TYPEN, FAECHER_TYPEN, PHYSIK_TYPEN, SIMULATION_TYPEN, KASTEN_ARTEN, KASTEN_NAME, KETTEN_ARTEN, KETTEN_NAME, LAYOUT_TYPEN, leererBlock, MATHE_TYPEN, SCHEMA_FORMEN, SCHEMA_NAME, type Block, type BlockTyp, MOLEKUEL_TYPEN, REAKTION_TYPEN, CODE_TYPEN, SQL_TYPEN, ER_TYPEN, BEGRIFFSNETZ_TYPEN, KARTE_TYPEN, BILDER_TYPEN, type AntippStelle } from "@/lib/bloecke";
import { LAYOUT_KOMPONENTEN } from "./umwandler";
import { Vorhersage } from "@/components/bloecke/LernenInteraktiv";
import { SIM_FACH_NAME, SIM_MODELLE, simModell, simStartwerte, type SimModell } from "@/lib/simulationen";
import { ABSCHNITT_ARTEN, ABSCHNITT_NAME, BEWEGUNG_GRAPHEN, BEWEGUNG_GRAPHEN_NAME, KRAEFTE_VORLAGE_NAME, KRAEFTE_VORLAGEN } from "@/lib/physik";
import { MOLEKUEL_FELDER, molekuelDaten, molekuelFelderAufloesen, REAKTION_FELDER } from "./chemie-felder";
import { CODE_FELDER } from "./code-felder";
import { CodeBaustein } from "@/components/bloecke/CodeFeld";
import type { CodeBlock } from "@/lib/code/baustein";
import { SQL_FELDER } from "./sql-felder";
import { SqlBaustein } from "@/components/bloecke/SqlFeld";
import type { SqlBlock } from "@/lib/code/sql-baustein";
// Schalter er_diagramm
import { ER_FELDER, erDaten, erFelder } from "./er-felder";
import { ErBaustein } from "@/components/bloecke/ErDiagramm";
import { erWarnungen, type ErBlock } from "@/lib/code/er-baustein";
import { KARTEN_AUSSCHNITT_NAME, KARTEN_AUSSCHNITTE, KARTEN_MODI, KARTEN_MODUS_NAME } from "@/lib/karte";
import { NETZ_MODI, NETZ_MODUS_NAME, type NetzKante, type NetzKnoten, type NetzPosition } from "@/lib/begriffsnetz";
import NetzAnordnung from "@/components/baukasten/NetzAnordnung";

/**
 * Puck-Konfiguration des Baukastens: alle Inhalts-Blöcke (lib/bloecke.ts) und die Layout-Blöcke.
 * Die Namen der Komponenten sind genau die Puck-Typen aus lib/baukasten/umwandler.ts.
 * Angezeigt wird mit den vorhandenen Block-Komponenten und den Layouts der Lernseite (components/bloecke/Layouts.tsx).
 * Texte (Text, Kasten) bearbeitet der Text-Editor (Tiptap + KaTeX, speichert Markdown).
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

/** Punktnamen als eine Zeile („A B C“ oder „A, B, C“) – gespeichert als Liste */
function namenFeld(label: string): CustomField<string[] | undefined> {
  return {
    type: "custom",
    label,
    render: ({ value, onChange, readOnly, name }): ReactElement => (
      <label className="bk-feld-liste">
        <span className="bk-feld-titel">{label}</span>
        <input
          name={name}
          className="eingabe"
          defaultValue={(value ?? []).join(" ")}
          readOnly={readOnly}
          onChange={(e) => onChange(e.target.value.split(/[\s,;]+/).filter(Boolean).slice(0, 8))}
        />
      </label>
    ),
  };
}

/* Anschaulich (Paket A1): Felder der Grafik-Bausteine */
const schrittFeld = zahl("Schritt (0 = gleich sichtbar, 1, 2 … = nach „Weiter“)", 0, 12, 1);
const name = (label: string) => text(label);
/** Frage zur Grafik (für Geometrie und Diagramm gleich) */
const frageFeld: Field = {
  type: "object",
  label: "Frage zur Grafik (optional)",
  objectFields: {
    text: lang("Frage (leer = keine Frage), z. B. Wie groß ist α?"),
    antwort: text("Richtige Antwort zum Eintippen, z. B. 35 (leer bei Auswahl oder offener Frage)"),
    toleranz: zahl("Erlaubte Abweichung bei Zahlen (z. B. 1 → 34 bis 36 zählt)", 0, 10_000),
    einheit: text("Einheit hinter dem Eingabefeld (z. B. °, cm, Mio.)"),
    auswahl: textListe("ODER Antworten zum Auswählen (mind. 2)", 6),
    richtig: zahl("Richtige Auswahl (0 = erste)", 0, 5, 1),
    erklaerung: lang("Erklärung (nach dem Prüfen; bei offener Frage zum Aufdecken)"),
  },
};

/** Markdown-Feld mit Text-Editor (fett, Listen, Links, Formeln) */
function reichText(label: string): CustomField<string | undefined> {
  return {
    type: "custom",
    label,
    render: ({ value, onChange, readOnly, name }): ReactElement => (
      <div className="bk-feld-liste">
        <span className="bk-feld-titel">{label}</span>
        <TextEditor value={value ?? ""} onChange={onChange} label={label} readOnly={readOnly} name={name} />
      </div>
    ),
  };
}

const FELDER: Record<BlockTyp, Fields> = {
  ueberschrift: { text: text("Überschrift") },
  text: { md: reichText("Text") },
  kasten: {
    art: { type: "select", label: "Art", options: KASTEN_ARTEN.map((a) => ({ label: KASTEN_NAME[a], value: a })) },
    titel: text("Titel"),
    md: reichText("Text"),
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
  // Etappe 12: Mathe-Bausteine (Schalter mathe_interaktiv)
  rechenweg: {
    titel: text("Titel"),
    aufgabe: reichText("Aufgabe"),
    schritte: liste(
      "Schritte",
      {
        rechnung: lang("Rechnung (Formeln mit $…$)"),
        warum: lang("Warum? (kurze Begründung)"),
        ergebnis: text("Zwischenergebnis zum Selbst-Probieren (optional), z. B. 2x = 6"),
      },
      { rechnung: "", warum: "", ergebnis: "" },
      (x) => x.rechnung,
    ),
  },
  variante: {
    titel: text("Titel"),
    aufgabe: lang("Aufgabe mit {a}, {=a*b} und {+=a*b} (mit Vorzeichen: „+ 6“ / „− 6“)"),
    variablen: liste("Variablen", { name: text("Name (ein Buchstabe)"), min: zahl("von"), max: zahl("bis"), schritt: zahl("Schritt", 0) }, { name: "a", min: 1, max: 10, schritt: 1 }, (v) => v.name),
    ergebnisse: liste("Ergebnisse", { name: text("Name, z. B. x₁"), formel: text("Formel, z. B. a+b") }, { name: "x", formel: "" }, (e) => `${e.name} = ${e.formel}`),
    einheit: text("Einheit"),
    stellen: zahl("Nachkommastellen", 0, 6, 1),
    ganzzahlig: janein("Nur Zahlen, bei denen es glatt aufgeht?"),
    schritte: liste("Rechenweg (mit Platzhaltern)", { rechnung: lang("Rechnung"), warum: lang("Warum?") }, { rechnung: "", warum: "" }, (x) => x.rechnung),
  },
  graph: {
    titel: text("Titel"),
    text: lang("Arbeitsauftrag"),
    art: {
      type: "radio",
      label: "Funktion",
      options: [
        { label: "linear: k·x + d", value: "linear" },
        { label: "quadratisch: a·x² + b·x + c", value: "quadratisch" },
      ],
    },
    k: zahl("Start k"),
    d: zahl("Start d"),
    a: zahl("Start a"),
    b: zahl("Start b"),
    c: zahl("Start c"),
    xMin: zahl("x von"),
    xMax: zahl("x bis"),
    yMin: zahl("y von"),
    yMax: zahl("y bis"),
  },
  waage: { titel: text("Titel"), text: lang("Arbeitsauftrag (optional)"), links: text("Linke Seite, z. B. 3x + 4"), rechts: text("Rechte Seite, z. B. 10") },
  bild: { materialId: zahl("Material", 1), beschriftung: text("Beschriftung") },
  video: { materialId: zahl("Material (leer bei Link)", 1), url: text("YouTube-/Vimeo-Link"), titel: text("Titel") },
  "video-stelle": { materialId: zahl("Material", 1), start: zahl("Start (Sekunden)", 0, 36_000, 1), titel: text("Titel") },
  datei: { materialId: zahl("Material", 1), titel: text("Titel"), anzeigen: janein("PDF direkt auf der Seite zeigen?") },
  link: { url: text("Adresse"), titel: text("Titel"), text: text("Beschreibung") },
  // Etappe 13: Fach-Bausteine (Schalter faecher_bausteine)
  kette: {
    titel: text("Frage oder Titel (z. B. Wie kam es zum Ersten Weltkrieg?)"),
    glieder: liste(
      "Glieder der Kette (von oben nach unten)",
      { art: { type: "select", label: "Art", options: KETTEN_ARTEN.map((a) => ({ label: KETTEN_NAME[a], value: a })) }, titel: text("Kurz"), erklaerung: lang("Erklärung (zum Aufklappen: warum führt das weiter?)") },
      { art: "ursache", titel: "", erklaerung: "" },
      (g) => g.titel,
    ),
  },
  person: {
    name: text("Name"),
    zeit: text("Wann (Lebensdaten, Regierungszeit)"),
    rolle: text("Rolle (z. B. Kaiser, Philosophin)"),
    bekannt: lang("Wofür bekannt"),
    fakten: textListe("Merken (höchstens 6)", 6),
    zitat: lang("Zitat (optional)"),
    zitatQuelle: text("Zitat: wann/wo"),
    achtung: lang("Achtung: womit verwechselt man sie/ihn?"),
  },
  vergleich: {
    titel: text("Titel"),
    spalten: liste("Spalten (2 oder 3)", { titel: text("Überschrift (z. B. Pro, Contra, Sicht der Arbeiter)"), punkte: textListe("Punkte", 12) }, { titel: "", punkte: [""] }, (x) => x.titel),
    fazit: lang("Fazit (optional)"),
  },
  zeitquiz: {
    titel: text("Titel"),
    ereignisse: liste("Ereignisse in der RICHTIGEN Reihenfolge (werden gemischt)", { datum: text("Datum/Jahr"), text: text("Ereignis") }, { datum: "", text: "" }, (e) => e.text),
  },
  memo: { titel: text("Titel"), paare: liste("Paare", { begriff: text("Begriff"), erklaerung: lang("Erklärung") }, { begriff: "", erklaerung: "" }, (p) => p.begriff) },
  quelle: {
    titel: text("Titel (z. B. Q1 · Manifest „An meine Völker!“)"),
    text: reichText("Quellentext (gemeinfrei, gekürzt)"),
    herkunft: text("Herkunft (wer, wann, wo)"),
    fragen: liste("Leitfragen", { frage: lang("Frage (mit Operator: nenne, analysiere, beurteile …)"), muster: lang("Musterantwort") }, { frage: "", muster: "" }, (f) => f.frage),
  },
  beschriftung: {
    titel: text("Titel"),
    form: { type: "select", label: "Schema", options: SCHEMA_FORMEN.map((f) => ({ label: SCHEMA_NAME[f], value: f })) },
    mitte: text("Beschriftung in der Mitte (optional)"),
    teile: liste("Teile (Nummer = Reihenfolge)", { begriff: text("Begriff"), hinweis: text("Wo im Schema? (z. B. außen, umschließt alles)") }, { begriff: "", hinweis: "" }, (t) => t.begriff),
  },
  // Anschaulich (Paket A1)
  geometrie: {
    titel: text("Titel"),
    notiz: text("Angabe über der Skizze (z. B. a = 4 cm, b = 3 cm)"),
    punkte: liste(
      "Punkte (Koordinaten frei wählbar, die Skizze wird eingepasst)",
      { name: name("Name (A, B, C …)"), x: zahl("x"), y: zahl("y"), zeigen: janein("Punkt und Namen zeigen?"), schritt: schrittFeld },
      { name: "", x: 0, y: 0, zeigen: true, schritt: 0 },
      (p) => (p.name ? `${p.name}(${p.x}|${p.y})` : ""),
    ),
    strecken: liste(
      "Strecken",
      { von: name("von Punkt"), bis: name("bis Punkt"), label: text("Beschriftung (z. B. a = 4 cm, c = ?)"), gestrichelt: janein("gestrichelt (Hilfslinie)?"), schritt: schrittFeld },
      { von: "", bis: "", label: "", gestrichelt: false, schritt: 0 },
      (x) => `${x.von}${x.bis}${x.label ? `: ${x.label}` : ""}`,
    ),
    polygone: liste("Vielecke (Fläche)", { ecken: namenFeld("Ecken der Reihe nach, z. B. A B C"), gefuellt: janein("Fläche einfärben?"), schritt: schrittFeld }, { ecken: [], gefuellt: true, schritt: 0 }, (x) => (Array.isArray(x.ecken) ? x.ecken.join("") : "")),
    rechte_winkel: liste("Rechte Winkel", { scheitel: name("Scheitel (Punkt mit dem rechten Winkel)"), a: name("Schenkel zu Punkt"), b: name("anderer Schenkel zu Punkt"), schritt: schrittFeld }, { scheitel: "", a: "", b: "", schritt: 0 }, (x) => x.scheitel),
    winkel: liste(
      "Winkel (Bogen)",
      { scheitel: name("Scheitel"), a: name("Schenkel zu Punkt"), b: name("anderer Schenkel zu Punkt"), label: text("Beschriftung (z. B. α, 35°, ?)"), schritt: schrittFeld },
      { scheitel: "", a: "", b: "", label: "", schritt: 0 },
      (x) => `${x.scheitel}${x.label ? `: ${x.label}` : ""}`,
    ),
    kreise: liste("Kreise", { mitte: name("Mittelpunkt"), radius: zahl("Radius", 0), label: text("Beschriftung"), schritt: schrittFeld }, { mitte: "", radius: 1, label: "", schritt: 0 }, (x) => x.mitte),
    massstabsgetreu: janein("Maßstabsgetreu? (Nein = Hinweis „Skizze“)"),
    schrittTexte: textListe("Schritt für Schritt: Text je Schritt (1. Eintrag = am Anfang, 2. = nach dem ersten „Weiter“ …)", 13),
    frage: frageFeld,
  },
  diagramm: {
    art: {
      type: "select",
      label: "Art",
      options: [
        { label: "Balkendiagramm", value: "balken" },
        { label: "Kreisdiagramm (Anteile)", value: "kreis" },
        { label: "Zeitstrahl", value: "zeitstrahl" },
        { label: "Ablauf (Pfeile nach unten)", value: "ablauf" },
        { label: "Zahlenstrahl (Intervalle)", value: "zahlenstrahl" },
      ],
    },
    titel: text("Titel"),
    text: lang("Satz dazu (optional): worum geht es, worauf achten?"),
    werte: liste("Werte (Balken/Kreis)", { label: text("Beschriftung (z. B. 2020, Wien)"), wert: zahl("Wert") }, { label: "", wert: 0 }, (w) => (w.label ? `${w.label}: ${w.wert}` : "")),
    einheit: text("Einheit (z. B. Mio., %, °C)"),
    werteZeigen: janein("Zahlen an den Balken zeigen? (Nein = Skala zum Ablesen)"),
    ereignisse: liste("Ereignisse (Zeitstrahl, der Reihe nach)", { zeit: text("Wann (z. B. 1914)"), text: text("Was") }, { zeit: "", text: "" }, (e) => `${e.zeit} ${e.text}`),
    schritte: textListe("Schritte (Ablauf, der Reihe nach)", 8),
    min: zahl("Zahlenstrahl von"),
    max: zahl("Zahlenstrahl bis"),
    markierungen: liste("Punkte am Zahlenstrahl", { wert: zahl("bei"), label: text("Beschriftung") }, { wert: 0, label: "" }, (m) => `${m.wert} ${m.label}`),
    bereiche: liste(
      "Bereiche am Zahlenstrahl (Intervalle)",
      { von: zahl("von"), bis: zahl("bis"), von_offen: janein("„von“ offen (Wert gehört nicht dazu)?"), bis_offen: janein("„bis“ offen?"), label: text("Beschriftung") },
      { von: 0, bis: 1, von_offen: false, bis_offen: false, label: "" },
      (x) => `${x.von} – ${x.bis}`,
    ),
    quelle: text("Quelle der Zahlen (z. B. Statistik Austria, 2024)"),
    frage: frageFeld,
  },
  // Schalter simulationen: Startwerte und Frage hängen vom Modell ab (simulationFelder)
  simulation: {
    modell: { type: "select", label: "Modell", options: SIM_MODELLE.map((m) => ({ label: `${SIM_FACH_NAME[m.fach]}: ${m.name}`, value: m.id })) },
    titel: text("Titel (leer = Name des Modells)"),
    text: lang("Arbeitsauftrag (Markdown): Was sollen die Schüler:innen ausprobieren und beobachten?"),
    start: startFeld(SIM_MODELLE[0]),
    frage: simFrageFeld(SIM_MODELLE[0]),
  },
  // Paket C Physik (Schalter bewegung, kraefte, welle): passende Felder je Ansicht/Vorlage/Art (physikFelder)
  bewegung: {
    ansicht: {
      type: "radio",
      label: "Ansicht",
      options: [
        { label: "Ausprobieren: Auto fährt, Diagramme wachsen mit", value: "spielen" },
        { label: "Diagramm deuten: nur die Diagramme und die Frage", value: "deuten" },
      ],
    },
    titel: text("Titel"),
    text: lang("Arbeitsauftrag (Markdown): Was sollen die Schüler:innen beobachten?"),
    graphen: { type: "select", label: "Diagramme", options: BEWEGUNG_GRAPHEN.map((g) => ({ label: BEWEGUNG_GRAPHEN_NAME[g], value: g })) },
    koerper: {
      type: "radio",
      label: "Was fährt?",
      options: [
        { label: "Auto", value: "auto" },
        { label: "Kugel", value: "kugel" },
      ],
    },
    v0: zahl("Startgeschwindigkeit v₀ in m/s (0 bis 40)", 0, 40, 0.5),
    abschnitte: liste(
      "Abschnitte nacheinander (höchstens 6)",
      {
        art: { type: "select", label: "Art", options: ABSCHNITT_ARTEN.map((a) => ({ label: ABSCHNITT_NAME[a], value: a })) },
        dauer: zahl("Dauer in s (0,5 bis 60)", 0.5, 60, 0.5),
        a: zahl("Beschleunigung a in m/s² (beschleunigt: −10 bis 10, bremsen: Betrag)", -10, 10, 0.5),
      },
      { art: "gleichfoermig", dauer: 3, a: 0 },
      (x) => `${ABSCHNITT_NAME[x.art as keyof typeof ABSCHNITT_NAME] ?? ""} · ${x.dauer} s`,
    ),
    regler: janein("Regler für v₀ und a zeigen?"),
    frage: { ...frageFeld, label: "Frage (optional) – z. B. Wie weit ist das Auto nach 6 s gefahren?" } as Field,
  },
  kraefte: {
    vorlage: { type: "select", label: "Vorlage", options: KRAEFTE_VORLAGEN.map((v) => ({ label: KRAEFTE_VORLAGE_NAME[v], value: v })) },
    titel: text("Titel"),
    text: lang("Arbeitsauftrag (Markdown)"),
    masse: zahl("Masse m in kg (0 = ohne Gewichtskraft; g = 9,81 m/s²)", 0, 500),
    winkel: zahl("Neigung der Ebene in ° (0 bis 80)", 0, 80, 1),
    reibung: zahl("Reibungszahl μ (0 = ohne Reibung)", 0, 2, 0.05),
    pfeile: liste(
      "Kraftpfeile (höchstens 6; Richtung: 0° = rechts, 90° = oben, 180° = links, −90° = unten)",
      { name: text("Name (z. B. F₁, F_Z)"), betrag: zahl("Betrag in N", 0), richtung: zahl("Richtung in °", -360, 360, 1), fest: janein("Fest (nicht ziehbar)?") },
      { name: "F", betrag: 20, richtung: 0, fest: false },
      (x) => `${x.name}: ${x.betrag} N, ${x.richtung}°`,
    ),
    zerlegung: janein("Zerlegung in x/y (auf der Ebene: entlang/senkrecht) am Anfang zeigen?"),
    frage: { ...frageFeld, label: "Frage (optional) – z. B. Wie groß ist die resultierende Kraft?" } as Field,
  },
  welle: {
    art: {
      type: "radio",
      label: "Art",
      options: [
        { label: "Welle (y über dem Ort x, läuft)", value: "welle" },
        { label: "Schwingung (y über der Zeit t)", value: "schwingung" },
      ],
    },
    titel: text("Titel"),
    text: lang("Arbeitsauftrag (Markdown)"),
    A: zahl("Amplitude A in cm (0 bis 10)", 0, 10, 0.5),
    lambda: zahl("Wellenlänge λ in m (0,5 bis 10)", 0.5, 10, 0.1),
    f: zahl("Frequenz f in Hz (0,1 bis 5)", 0.1, 5, 0.1),
    phase: zahl("Phase φ in ° (−180 bis 180)", -180, 180, 5),
    bereich: zahl("Sichtbar bis x (m) bzw. t (s) (1 bis 20)", 1, 20, 0.5),
    zweite: janein("Zweite Welle am Anfang zuschalten?"),
    A2: zahl("Zweite Welle: Amplitude A₂ in cm", 0, 10, 0.5),
    phase2: zahl("Zweite Welle: Phase φ₂ in °", -180, 180, 5),
    stehend: janein("Zweite Welle läuft entgegen (stehende Welle)?"),
    frage: { ...frageFeld, label: "Frage (optional) – z. B. Wie groß ist die Periodendauer?" } as Field,
  },
  // Schalter molekuel / reaktionsgleichung (lib/baukasten/chemie-felder.tsx)
  molekuel: MOLEKUEL_FELDER,
  reaktionsgleichung: REAKTION_FELDER,
  // Schalter code_feld (lib/baukasten/code-felder.tsx)
  code: CODE_FELDER,
  // Schalter sql_uebung (lib/baukasten/sql-felder.tsx)
  sql: SQL_FELDER,
  // Schalter er_diagramm (lib/baukasten/er-felder.tsx)
  er: ER_FELDER,
  // Schalter karte: Orte mit Koordinaten (Dezimalgrad, z. B. Wien 48,21 / 16,37)
  karte: {
    titel: text("Titel"),
    text: lang("Arbeitsauftrag (Markdown)"),
    modus: { type: "select", label: "Start-Modus (die Schüler:innen können wechseln)", options: KARTEN_MODI.map((m) => ({ label: KARTEN_MODUS_NAME[m], value: m })) },
    ausschnitt: { type: "select", label: "Kartenausschnitt", options: KARTEN_AUSSCHNITTE.map((a) => ({ label: KARTEN_AUSSCHNITT_NAME[a], value: a })) },
    toleranzKm: zahl("„Setz den Pin“: richtig bis … km Abstand (Österreich ~25, Europa ~150, Welt ~500)", 1, 5000, 1),
    zeitregler: janein("Zeitregler (Orte nach Jahr einblenden, z. B. Geschichte)?"),
    orte: liste(
      "Orte (höchstens 40)",
      {
        ort: text("Ort (z. B. Wien)"),
        lat: zahl("Breite in Grad (Nord +, z. B. 48.21)", -85, 85, 0.0001),
        lon: zahl("Länge in Grad (Ost +, z. B. 16.37)", -180, 180, 0.0001),
        titel: text("Titel (z. B. Wiener Kongress)"),
        text: lang("Erklärung"),
        jahr: zahl("Jahr (optional; v. Chr. negativ)", -10000, 3000, 1),
      },
      { ort: "", lat: 48.21, lon: 16.37, titel: "", text: "", jahr: null },
      (x) => x.ort,
    ),
  },
  // Schalter begriffsnetz: Verbindungen und Anordnung hängen von den Begriffen ab (begriffsnetzFelder)
  begriffsnetz: {
    titel: text("Titel"),
    text: lang("Arbeitsauftrag (Markdown)"),
    modus: { type: "select", label: "Modus", options: NETZ_MODI.map((m) => ({ label: NETZ_MODUS_NAME[m], value: m })) },
    knoten: liste("Begriffe (höchstens 30, jeder nur einmal)", { begriff: text("Begriff"), luecke: janein("Lücke bei „Lücken-Begriffe“?") }, { begriff: "", luecke: false }, (x) => `${x.begriff}${x.luecke ? " (Lücke)" : ""}`),
    kanten: kantenFeld([]),
    ablenker: textListe("Ablenker: zusätzliche falsche Begriffe bzw. Beschriftungen (höchstens 8)", 8),
  },
  // Schalter bild_antippen: Bild-Auswahl, Alt-Text und Stellen-Editor kommen in inhaltsKomponente dazu (brauchen das Material)
  bild_antippen: {
    materialId: zahl("Bild (Material)", 0),
    alt: altFeld("Alt-Text des Bildes"),
    titel: text("Titel (z. B. Die Pflanzenzelle)"),
    text: lang("Arbeitsauftrag (optional, Markdown)"),
    modus: {
      type: "select",
      label: "Was können die Schüler:innen?",
      options: [
        { label: "Erkunden und üben", value: "beides" },
        { label: "Nur erkunden (Erklärung je Stelle)", value: "erkunden" },
        { label: "Nur üben", value: "ueben" },
      ],
    },
    uebung: {
      type: "radio",
      label: "Art der Übung",
      options: [
        { label: "„Tipp auf …“ (Stelle im Bild finden)", value: "antippen" },
        { label: "Begriffe den Nummern zuordnen", value: "zuordnen" },
      ],
    },
    stellen: stellenFeld({}),
  },
  // Schalter bilder_quiz: Bild-Felder kommen in inhaltsKomponente dazu (Auswahl aus dem Material, Bildsuche)
  bilder_quiz: {
    titel: text("Titel"),
    fragen: bilderFragenFeld([], undefined),
  },
  kreislauf: {
    titel: text("Titel"),
    kreis: janein("Kreislauf (nach dem letzten Schritt geht es von vorne los)?"),
    schritte: liste("Schritte", { titel: text("Schritt"), text: lang("Erklärung") }, { titel: "", text: "" }, (x) => x.titel),
  },
};

/* ------------------------------ Simulation ------------------------------ */

type SimFrage = { frage: string; antwort: number; toleranz: number; einheit: string };

/** Startwerte der Regler: je Parameter des Modells ein Zahlenfeld (leer = Vorgabe des Modells) */
function startFeld(m: SimModell): CustomField<Record<string, number> | undefined> {
  return {
    type: "custom",
    label: "Startwerte der Regler",
    render: ({ value, onChange, readOnly, name }): ReactElement => {
      const werte = value ?? {};
      const vorgabe = simStartwerte(m);
      return (
        <div className="bk-feld-liste" data-feld="sim-start">
          <span className="bk-feld-titel">Startwerte der Regler (leer = Vorgabe)</span>
          {m.parameter.map((q) => (
            <label key={q.name} className="bk-feld-liste">
              <span className="klein">
                {q.label}
                {q.einheit ? ` in ${q.einheit}` : ""} ({q.min} bis {q.max})
              </span>
              <input
                type="number"
                className="eingabe"
                name={`${name}.${q.name}`}
                min={q.min}
                max={q.max}
                step="any"
                placeholder={String(vorgabe[q.name])}
                readOnly={readOnly}
                value={werte[q.name] ?? ""}
                onChange={(e) => {
                  const rest = Object.fromEntries(Object.entries(werte).filter(([k]) => k !== q.name && m.parameter.some((x) => x.name === k)));
                  const n = e.target.value === "" ? NaN : Number(e.target.value);
                  onChange(Number.isFinite(n) ? { ...rest, [q.name]: n } : rest);
                }}
              />
            </label>
          ))}
        </div>
      );
    },
  };
}

/** Ablese-Frage: Frage, richtige Zahl, Toleranz, Einheit – mit Knopf „Beispiel-Frage einsetzen“ */
function simFrageFeld(m: SimModell): CustomField<SimFrage | undefined> {
  return {
    type: "custom",
    label: "Frage zur Simulation (optional)",
    render: ({ value, onChange, readOnly, name }): ReactElement => {
      const f: SimFrage = { frage: "", antwort: 0, toleranz: 0, einheit: "", ...(value ?? {}) };
      const setze = (neu: Partial<SimFrage>) => onChange({ ...f, ...neu });
      const zahlFeld = (feld: "antwort" | "toleranz", label: string) => (
        <label className="bk-feld-liste">
          <span className="klein">{label}</span>
          <input type="number" step="any" className="eingabe" name={`${name}.${feld}`} readOnly={readOnly} value={Number.isFinite(f[feld]) ? f[feld] : 0} onChange={(e) => setze({ [feld]: Number(e.target.value) || 0 })} />
        </label>
      );
      return (
        <div className="bk-feld-liste" data-feld="sim-frage">
          <span className="bk-feld-titel">Frage zur Simulation (leer = keine)</span>
          <label className="bk-feld-liste">
            <span className="klein">Frage (z. B. Bei welchem Winkel fliegt der Ball am weitesten?)</span>
            <textarea name={`${name}.frage`} rows={2} readOnly={readOnly} value={f.frage} onChange={(e) => setze({ frage: e.target.value })} />
          </label>
          {zahlFeld("antwort", "Richtige Zahl")}
          {zahlFeld("toleranz", "Erlaubte Abweichung (z. B. 1)")}
          <label className="bk-feld-liste">
            <span className="klein">Einheit (z. B. °, m, €)</span>
            <input className="eingabe" name={`${name}.einheit`} readOnly={readOnly} value={f.einheit} onChange={(e) => setze({ einheit: e.target.value })} />
          </label>
          {!readOnly && (
            <button type="button" className="knopf geist klein" onClick={() => onChange({ ...m.beispiel })}>
              Beispiel-Frage einsetzen
            </button>
          )}
        </div>
      );
    },
  };
}

/** Paket C Physik: nur die Felder, die zur gewählten Ansicht/Vorlage/Art passen */
function physikFelder(typ: BlockTyp, fields: Fields, p: Props): Fields {
  const weg = new Set<string>();
  if (typ === "bewegung" && p.ansicht === "deuten") weg.add("regler").add("koerper");
  if (typ === "kraefte") {
    if (p.vorlage !== "ebene") weg.add("winkel");
    if (p.vorlage !== "ebene" && p.vorlage !== "tisch") weg.add("reibung");
  }
  if (typ === "welle") {
    if (p.art === "schwingung") weg.add("lambda").add("stehend");
    if (!p.zweite) weg.add("A2").add("phase2").add("stehend");
  }
  return Object.fromEntries(Object.entries(fields).filter(([k]) => !weg.has(k)));
}

/* ------------------------------ Begriffsnetz ------------------------------ */

/** Verbindungen: von/nach als Auswahl aus den Begriffen */
function kantenFeld(begriffe: string[]): Field {
  const wahl = { type: "select" as const, options: [{ label: "– Begriff wählen –", value: "" }, ...begriffe.map((b) => ({ label: b, value: b }))] };
  return liste(
    "Verbindungen (Pfeile)",
    { von: { ...wahl, label: "Von" }, text: text("Beschriftung (z. B. besteht aus, führt zu)"), nach: { ...wahl, label: "Nach" }, luecke: janein("Lücke bei „Verbindung beschriften“?") },
    { von: "", nach: "", text: "", luecke: false },
    (x) => `${x.von || "?"} – ${x.text || "…"} → ${x.nach || "?"}`,
  );
}

function anordnungFeld(knoten: NetzKnoten[], kanten: NetzKante[]): CustomField<NetzPosition[] | undefined> {
  return {
    type: "custom",
    label: "Anordnung",
    render: ({ value, onChange, readOnly }): ReactElement => <NetzAnordnung knoten={knoten} kanten={kanten} value={value ?? []} onChange={onChange} readOnly={readOnly} />,
  };
}

function begriffsnetzFelder(fields: Fields, props: Props): Fields {
  const knoten = (Array.isArray(props.knoten) ? props.knoten : []) as NetzKnoten[];
  const kanten = (Array.isArray(props.kanten) ? props.kanten : []) as NetzKante[];
  const begriffe = [...new Set(knoten.map((k) => String(k.begriff ?? "").trim()).filter(Boolean))];
  return { ...fields, kanten: kantenFeld(begriffe), positionen: anordnungFeld(knoten, kanten) as Field };
}

function simulationFelder(fields: Fields, modell: string): Fields {
  const m = simModell(modell) ?? SIM_MODELLE[0];
  return { ...fields, start: startFeld(m) as Field, frage: simFrageFeld(m) as Field };
}

/* ------------------------------ Bilder-Bausteine ------------------------------ */

/** Alt-Text mit Warnung, solange er leer ist (Pflicht bei Bildern: beschreibt das Bild für Screenreader) */
function altFeld(label: string): CustomField<string | undefined> {
  return {
    type: "custom",
    label,
    render: ({ value, onChange, readOnly, name }): ReactElement => (
      <label className="bk-feld-liste">
        <span className="bk-feld-titel">{label} – Pflicht bei Bildern</span>
        <input className="eingabe" name={name} data-feld="alt" value={value ?? ""} maxLength={300} readOnly={readOnly} placeholder="Was zeigt das Bild? z. B. Mikroskopbild einer Pflanzenzelle" onChange={(e) => onChange(e.target.value)} aria-invalid={!(value ?? "").trim()} />
        {!(value ?? "").trim() && <span className="klein bap-warnung">⚠ Alt-Text fehlt (für Bilder Pflicht)</span>}
      </label>
    ),
  };
}

/** Bild aus dem Material wählen (nur Bilder), kleine Vorschau, darunter die Bildsuche (Schalter freie_bilder) */
function bildWahlFeld(label: string, alle: MaterialInfo[], suche?: BildSucheOption): CustomField<number | undefined> {
  const bilder = alle.filter((m) => m.typ.startsWith("image/"));
  return {
    type: "custom",
    label,
    render: ({ value, onChange, readOnly, name }): ReactElement => {
      const m = value ? alle.find((x) => x.id === value) : undefined;
      return (
        <div className="bk-feld-liste bap-bildwahl">
          <span className="bk-feld-titel">{label}</span>
          <Auswahl className="eingabe" data-feld="bild-wahl" name={name} value={value ?? 0} disabled={readOnly} onChange={(e) => onChange(Number(e.target.value))}>
            <option value={0}>– kein Bild –</option>
            {(m && !bilder.includes(m) ? [m, ...bilder] : bilder).map((x) => (
              <option key={x.id} value={x.id}>{`${x.titel || x.dateiname} (#${x.id})`}</option>
            ))}
          </Auswahl>
          {/* eslint-disable-next-line @next/next/no-img-element -- Datei kommt geschützt über die eigene API */}
          {m && <img src={`/api/material/${m.id}`} alt="" />}
          {!readOnly && suche && (
            <BildSuche
              seiteId={suche.seiteId}
              onGewaehlt={(neu) => {
                suche.hinzu(neu);
                onChange(neu.id);
              }}
            />
          )}
          {!bilder.length && !suche && <span className="klein leise">Noch keine Bilder im Material – lade eins unter „Material“ hoch.</span>}
        </div>
      );
    },
  };
}

/** Antippstellen: Punkte auf dem gewählten Bild setzen/verschieben, Liste zum Bearbeiten (AntippStellenFeld).
 * Das Bild holt sich das Feld selbst aus dem gewählten Baustein (materialId) – resolveFields kam hier nicht zuverlässig an. */
function stellenFeld(materialien: Record<number, MaterialInfo>): CustomField<AntippStelle[] | undefined> {
  return {
    type: "custom",
    label: "Antippstellen",
    render: ({ value, onChange, readOnly, name }): ReactElement => <AntippStellenAusPuck value={value ?? []} onChange={onChange} readOnly={readOnly} name={name} materialien={materialien} />,
  };
}

type BqAntwort = { text?: string; materialId?: number; alt?: string };
/** Fragen des Bilder-Quiz: Frage, Bild zur Frage, Antworten (Text und/oder Bild), richtige Antwort, Erklärung */
function bilderFragenFeld(alle: MaterialInfo[], suche?: BildSucheOption): Field {
  const warnung = (x: BqAntwort) => (x.materialId && !(x.alt ?? "").trim() ? "⚠ Alt-Text fehlt · " : "");
  return liste(
    "Fragen",
    {
      frage: lang("Frage (z. B. Welche Zelle ist pflanzlich?)"),
      materialId: bildWahlFeld("Bild zur Frage (optional – dann Text-Antworten)", alle, suche) as Field,
      alt: altFeld("Alt-Text des Frage-Bildes") as Field,
      antworten: liste(
        "Antworten (2 bis 6; mit Bild = Bild-Antwort, ihr Text erscheint erst nach dem Prüfen)",
        { text: text("Text (z. B. Pflanzenzelle)"), materialId: bildWahlFeld("Bild (optional)", alle, suche) as Field, alt: altFeld("Alt-Text des Bildes") as Field },
        { text: "", materialId: 0, alt: "" },
        (a) => `${warnung(a as BqAntwort)}${(a as BqAntwort).text || ((a as BqAntwort).materialId ? `Bild #${(a as BqAntwort).materialId}` : "")}`,
      ),
      richtig: zahl("Richtige Antwort (0 = erste)", 0, 5, 1),
      erklaerung: lang("Erklärung (nach dem Prüfen)"),
    },
    { frage: "", materialId: 0, alt: "", antworten: [{ text: "", materialId: 0, alt: "" }, { text: "", materialId: 0, alt: "" }], richtig: 0, erklaerung: "" },
    (f) => {
      const q = f as { frage?: string; materialId?: number; alt?: string; antworten?: BqAntwort[] };
      const fehlt = (q.materialId && !(q.alt ?? "").trim()) || (q.antworten ?? []).some((a) => a.materialId && !(a.alt ?? "").trim());
      return `${fehlt ? "⚠ Alt-Text fehlt · " : ""}${q.frage ?? ""}`;
    },
  );
}

/** Baukasten-Vorschau: welche Bilder noch keinen Alt-Text haben (Pflicht) */
function fehlendeAltTexte(b: Block): string[] {
  if (b.typ === "bild_antippen") return b.materialId && !b.alt.trim() ? ["Bild"] : [];
  if (b.typ !== "bilder_quiz") return [];
  const aus: string[] = [];
  b.fragen.forEach((f, i) => {
    if (f.materialId && !f.alt.trim()) aus.push(`Frage ${i + 1}`);
    f.antworten.forEach((a, j) => {
      if (a.materialId && !a.alt.trim()) aus.push(`Frage ${i + 1}, Antwort ${String.fromCharCode(65 + j)}`);
    });
  });
  return aus;
}

/* ------------------------------ Komponenten ------------------------------ */

/** Puck-Props → Block (ohne Puck-eigene Felder) */
function alsBlock(typ: BlockTyp, props: Props): Block {
  const { id, _blockId, puck: _puck, editMode: _editMode, ...rest } = props;
  void _puck;
  void _editMode;
  return { ...rest, id: typeof _blockId === "string" && _blockId ? _blockId : id, typ } as Block;
}

/** Schalter freie_bilder: „Bild aus dem Internet suchen“ im Bild-Baustein; hinzu = neues Material in die Liste des Baukastens */
export type BildSucheOption = { seiteId: number; hinzu: (m: MaterialInfo) => void };

/** Material-Feld des Bild-Bausteins mit Bildsuche: Auswahl wie sonst, darunter die Suche (wählt das neue Bild gleich aus) */
function bildFeld(alle: MaterialInfo[], suche: BildSucheOption): CustomField<number | undefined> {
  return {
    type: "custom",
    label: "Material",
    render: ({ value, onChange, readOnly, name }): ReactElement => (
      <div className="bk-feld-liste">
        <span className="bk-feld-titel">Material</span>
        <Auswahl className="eingabe" data-feld="bild-material" name={name} value={value ?? 0} disabled={readOnly} onChange={(e) => onChange(Number(e.target.value))}>
          <option value={0}>– bitte wählen –</option>
          {alle.map((m) => (
            <option key={m.id} value={m.id}>{`${m.titel || m.dateiname} (#${m.id})`}</option>
          ))}
        </Auswahl>
        {!readOnly && (
          <BildSuche
            seiteId={suche.seiteId}
            onGewaehlt={(m) => {
              suche.hinzu(m);
              onChange(m.id);
            }}
          />
        )}
      </div>
    ),
  };
}

/** `code`: Schalter code_feld – dann zeigt die Vorschau den Code-Baustein interaktiv (sonst als Text) */
function inhaltsKomponente(typ: BlockTyp, materialien: Record<number, MaterialInfo>, bildSuche?: BildSucheOption, code = false, sql = false, er = false): ComponentConfig {
  const name = BLOCK_TYPEN.find((t) => t.typ === typ)!.name;
  const { id: _id, typ: _typ, ...defaultProps } = leererBlock(typ) as Props;
  void _id;
  void _typ;
  // Material als Auswahl (Titel statt Nummer), wenn der Baukasten die Liste mitgibt
  const alle = Object.values(materialien);
  const fields: Fields = { ...FELDER[typ] };
  if ("materialId" in fields && alle.length)
    fields.materialId = {
      type: "select",
      label: typ === "video" ? "Material (leer bei Link)" : "Material",
      options: [{ label: "– bitte wählen –", value: 0 }, ...alle.map((m) => ({ label: `${m.titel || m.dateiname} (#${m.id})`, value: m.id }))],
    };
  if (typ === "bild" && bildSuche) fields.materialId = bildFeld(alle, bildSuche) as Field;
  // Bilder-Bausteine: nur Bilder zur Auswahl, Bildsuche (freie_bilder), Punkte auf dem gewählten Bild
  if (typ === "bild_antippen") {
    fields.materialId = bildWahlFeld("Bild", alle, bildSuche) as Field;
    // der Stellen-Editor zeigt das gewählte Bild
    fields.stellen = stellenFeld(materialien) as Field;
  }
  if (typ === "bilder_quiz") fields.fragen = bilderFragenFeld(alle, bildSuche);
  return {
    label: name,
    fields,
    defaultProps,
    // Diagramm: nur die Felder, die zur gewählten Art gehören (sonst wird es unübersichtlich)
    ...(typ === "diagramm" ? { resolveFields: (data: { props: Props }) => diagrammFelder(fields, String(data.props.art)) } : {}),
    // Simulation: Startwerte und Beispiel-Frage passend zum gewählten Modell
    ...(typ === "simulation" ? { resolveFields: (data: { props: Props }) => simulationFelder(fields, String(data.props.modell)) } : {}),
    ...(typ === "bewegung" || typ === "kraefte" || typ === "welle" ? { resolveFields: (data: { props: Props }) => physikFelder(typ, fields, data.props) } : {}),
    // Chemie: Prüfung der Summenformel mit dem aktuellen Stand; Vorlage füllt das Molekül (Gleichung: Prüfung im Feld selbst)
    ...(typ === "molekuel" ? { resolveFields: molekuelFelderAufloesen(fields), resolveData: molekuelDaten } : {}),
    // Begriffsnetz: von/nach als Auswahl der aktuellen Begriffe, Anordnung zum Ziehen
    ...(typ === "begriffsnetz" ? { resolveFields: (data: { props: Props }) => begriffsnetzFelder(fields, data.props) } : {}),
    // ER-Diagramm (Schalter er_diagramm): Von/Nach als Auswahl der Entitäten, ids vergibt erDaten
    ...(typ === "er" ? { resolveFields: (data: { props: Props }) => erFelder(fields, data.props), resolveData: erDaten } : {}),
    render: (props) => {
      const b = alsBlock(typ, props);
      const fehlt = (props.puck as { isEditing?: boolean } | undefined)?.isEditing ? [...fehlendeAltTexte(b), ...(typ === "er" ? erWarnungen(b as ErBlock) : [])] : [];
      return (
        <>
          {fehlt.length > 0 && (
            <p className="klein bap-warnung" data-alt-fehlt>
              ⚠ Alt-Text fehlt (Pflicht): {fehlt.join("; ")}
            </p>
          )}
          {/* Schalter unklar_markieren: „3× unklar“ (nur im Baukasten, components/baukasten/unklar-kontext.tsx) */}
          {(props.puck as { isEditing?: boolean } | undefined)?.isEditing && <UnklarAbzeichen blockId={b.id} />}
          {typ === "code" && code ? <CodeBaustein b={b as CodeBlock} /> : typ === "sql" && sql ? <SqlBaustein b={b as SqlBlock} /> : typ === "er" && er ? <ErBaustein b={b as ErBlock} /> : <BlockAnzeige b={b} materialien={materialien} />}
        </>
      );
    },
  };
}

const DIAGRAMM_FELDER: Record<string, string[]> = {
  balken: ["werte", "einheit", "werteZeigen", "quelle"],
  kreis: ["werte", "einheit", "quelle"],
  zeitstrahl: ["ereignisse"],
  ablauf: ["schritte"],
  zahlenstrahl: ["min", "max", "markierungen", "bereiche"],
};
const DIAGRAMM_ALLE = new Set(Object.values(DIAGRAMM_FELDER).flat());

function diagrammFelder(fields: Fields, art: string): Fields {
  const passend = new Set(DIAGRAMM_FELDER[art] ?? DIAGRAMM_FELDER.balken);
  return Object.fromEntries(Object.entries(fields).filter(([k]) => !DIAGRAMM_ALLE.has(k) || passend.has(k)));
}

const layoutName = (typ: string) => LAYOUT_TYPEN.find((t) => t.typ === typ)!.name;
const slot: Field = { type: "slot" };

type Slot = SlotComponent;
type Kind = { titel: string; inhalt: Slot }[];
const st = (S: Slot) => <S className="bk-stapel" minEmptyHeight={56} />;

const LAYOUTS: Record<(typeof LAYOUT_KOMPONENTEN)[number], ComponentConfig> = {
  abschnitt: {
    label: layoutName("abschnitt"),
    fields: { titel: text("Titel"), inhalt: slot },
    defaultProps: { titel: "Neuer Abschnitt", inhalt: [] },
    render: ({ titel, inhalt }) => <LayoutAbschnitt titel={titel}>{st(inhalt)}</LayoutAbschnitt>,
  },
  spalten2: {
    label: `${layoutName("spalten")}: 2`,
    fields: { spalte1: slot, spalte2: slot },
    defaultProps: { spalte1: [], spalte2: [] },
    render: ({ spalte1, spalte2 }) => <LayoutSpalten spalten={[<div key={1}>{st(spalte1)}</div>, <div key={2}>{st(spalte2)}</div>]} />,
  },
  spalten3: {
    label: `${layoutName("spalten")}: 3`,
    fields: { spalte1: slot, spalte2: slot, spalte3: slot },
    defaultProps: { spalte1: [], spalte2: [], spalte3: [] },
    render: ({ spalte1, spalte2, spalte3 }) => <LayoutSpalten spalten={[<div key={1}>{st(spalte1)}</div>, <div key={2}>{st(spalte2)}</div>, <div key={3}>{st(spalte3)}</div>]} />,
  },
  raster: {
    label: layoutName("raster"),
    fields: { karten: liste("Karten", { titel: text("Titel"), inhalt: slot }, { titel: "", inhalt: [] }, (k) => k.titel) },
    defaultProps: {
      karten: [
        { titel: "Karte 1", inhalt: [] },
        { titel: "Karte 2", inhalt: [] },
        { titel: "Karte 3", inhalt: [] },
      ],
    },
    render: ({ karten }) => <LayoutRaster karten={(karten as Kind).map((k) => ({ titel: k.titel, inhalt: st(k.inhalt) }))} />,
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
    // im Baukasten alle Reiter untereinander, damit man in jeden Blöcke ziehen kann
    render: ({ tabs, puck }) => <LayoutTabs alleZeigen={Boolean(puck?.isEditing)} tabs={(tabs as Kind).map((t) => ({ titel: t.titel, inhalt: st(t.inhalt) }))} />,
  },
  aufklappen: {
    label: layoutName("aufklappen"),
    fields: { titel: text("Titel"), offen: janein("Am Anfang offen?"), inhalt: slot },
    defaultProps: { titel: "Mehr anzeigen", offen: false, inhalt: [] },
    render: ({ titel, offen, inhalt, puck }) => (
      <LayoutAufklappen titel={titel} offen={Boolean(offen)} immerOffen={Boolean(puck?.isEditing)}>
        {st(inhalt)}
      </LayoutAufklappen>
    ),
  },
  // Schalter lernen_interaktiv: „Erst raten, dann aufdecken“ – im Baukasten immer offen (Frage, Antworten, Inhalt, Erklärung)
  vorhersage: {
    label: layoutName("vorhersage"),
    fields: {
      frage: lang("Frage (z. B. „Was passiert, wenn …?“)"),
      antworten: textListe("Auswahl-Antworten (leer = freie Eingabe)", 6),
      richtig: zahl("Richtige Antwort (0 = erste, −1 = keine)", -1, 5, 1),
      erklaerung: lang("Erklärung „Warum?“ (Markdown)"),
      inhalt: slot,
    },
    defaultProps: { frage: "Was passiert, wenn …?", antworten: [], richtig: -1, erklaerung: "", inhalt: [] },
    render: ({ frage, antworten, richtig, erklaerung, inhalt }) => (
      <Vorhersage immerOffen b={{ typ: "vorhersage", frage: String(frage ?? ""), antworten: (antworten as string[]) ?? [], richtig: Number(richtig ?? -1), erklaerung: String(erklaerung ?? "") }}>
        {st(inhalt)}
      </Vorhersage>
    ),
  },
};

const UEBUNGEN: BlockTyp[] = ["lernkarten", "quiz", "aufgaben", "lueckentext", "zuordnen", "reihenfolge", "richtigfalsch", "rechnen", "fehlersuche", "erklaeren", "vokabeln", "schreiben", "funktion"];
const MEDIEN: BlockTyp[] = ["bild", "video", "video-stelle", "datei", "link"];

/**
 * Die Puck-Konfiguration; `materialien` wie bei BloeckeAnzeige (für Bilder, Videos, Dateien).
 * `mathe`: Schalter mathe_interaktiv – nur dann stehen die Mathe-Bausteine in der Palette (vorhandene bleiben bearbeitbar).
 * Etappe 13: `faecher` = Schalter faecher_bausteine – dann gibt es die Gruppe „Fächer“. Ohne Schalter bleiben die
 * Komponenten bekannt (vorhandene Blöcke lassen sich bearbeiten), stehen aber nicht in der Auswahl.
 */
export function baukastenConfig(
  materialien: Record<number, MaterialInfo> = {},
  {
    mathe = false,
    faecher = false,
    lernen = false,
    simulationen = false,
    physik,
    molekuel = false,
    reaktion = false,
    code = false,
    sql = false,
    er = false,
    karte = false,
    begriffsnetz = false,
    bildAntippen = false,
    bilderQuiz = false,
    bildSuche,
  }: {
    mathe?: boolean;
    faecher?: boolean;
    /** Schalter lernen_interaktiv: „Erst raten“ in der Palette */ lernen?: boolean;
    /** Schalter simulationen: Gruppe „Simulation“ */ simulationen?: boolean;
    /** Paket C Physik: Schalter bewegung, kraefte, welle – Gruppe „Physik“ mit den eingeschalteten Bausteinen */ physik?: Partial<Record<(typeof PHYSIK_TYPEN)[number], boolean>>;
    /** Schalter molekuel / reaktionsgleichung: Gruppe „Chemie“ mit dem jeweiligen Baustein */ molekuel?: boolean;
    reaktion?: boolean;
    /** Schalter code_feld: Gruppe „Informatik“ mit dem Baustein „Code ausführen“ */ code?: boolean;
    /** Schalter sql_uebung: SQL-Übung in der Gruppe „Informatik“ */ sql?: boolean;
    /** Schalter er_diagramm: Baustein „ER-Diagramm“ in der Gruppe „Informatik“ */ er?: boolean;
    /** Schalter karte bzw. begriffsnetz: Gruppe „Karte & Netz“ */
    karte?: boolean;
    begriffsnetz?: boolean;
    /** Schalter bild_antippen / bilder_quiz: Gruppe „Bilder“ */ bildAntippen?: boolean;
    bilderQuiz?: boolean;
    bildSuche?: BildSucheOption;
  } = {},
): Config {
  const components = {} as Record<PuckTyp, ComponentConfig>;
  for (const { typ } of BLOCK_TYPEN) components[typ] = inhaltsKomponente(typ, materialien, bildSuche, code, sql, er);
  Object.assign(components, LAYOUTS);
  const physikPalette: BlockTyp[] = PHYSIK_TYPEN.filter((t) => physik?.[t]);
  return {
    components,
    categories: {
      layout: { title: "Layout", components: LAYOUT_KOMPONENTEN.filter((k) => lernen || k !== "vorhersage") },
      inhalt: { title: "Inhalt", components: ["ueberschrift", "text", "kasten"] },
      uebungen: { title: "Übungen", components: UEBUNGEN },
      medien: { title: "Medien", components: MEDIEN },
      ...(mathe ? { mathe: { title: "Mathe", components: MATHE_TYPEN } } : {}),
      faecher: { title: "Fächer", components: FAECHER_TYPEN, visible: faecher },
      simulation: { title: "Simulation", components: SIMULATION_TYPEN, visible: simulationen },
      physik: { title: "Physik", components: physikPalette, visible: physikPalette.length > 0 },
      chemie: { title: "Chemie", components: [...(molekuel ? MOLEKUEL_TYPEN : []), ...(reaktion ? REAKTION_TYPEN : [])], visible: molekuel || reaktion },
      informatik: { title: "Informatik", components: [...(code ? CODE_TYPEN : []), ...(sql ? SQL_TYPEN : []), ...(er ? ER_TYPEN : [])], visible: code || sql || er },
      kartenetz: { title: "Karte & Netz", components: [...(karte ? KARTE_TYPEN : []), ...(begriffsnetz ? BEGRIFFSNETZ_TYPEN : [])], visible: karte || begriffsnetz },
      bilder: { title: "Bilder", components: BILDER_TYPEN.filter((t) => (t === "bild_antippen" ? bildAntippen : bilderQuiz)), visible: bildAntippen || bilderQuiz },
      // ohne Schalter: die Mathe-Bausteine in keiner Gruppe – Puck sammelt sie unter „Weitere“, die bleibt verborgen
      other: { visible: false },
    },
    root: { render: ({ children }: { children: ReactNode }) => <div className="bk-seite">{children}</div> },
  };
}
