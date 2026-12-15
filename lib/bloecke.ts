import { zeitLesen, zeitText } from "@/lib/zeitmarken";
import { z } from "zod";
import { eindeutigLoesbar, gleichungLesen } from "./mathe";
import { eingabeLesen, funktionPruefen, rechenaufgabePruefen, zahlText } from "./rechnen";
import { DIAGRAMM_ARTEN, diagrammZeichnung, geometrieZeichnung, MAX_SCHRITT } from "./zeichnung-schema";
import { kennwertText, parameterText, simLoesungText, simModell, simStartwerte, SIM_MODELL_IDS } from "./simulationen";
import {
  ABSCHNITT_ARTEN,
  ABSCHNITT_NAME,
  abschnitteSauber,
  begrenzt,
  BEWEGUNG,
  BEWEGUNG_GRAPHEN,
  bewegungKennwerte,
  bewegungStuecke,
  bewegungZustand,
  gewicht,
  KRAEFTE,
  KRAEFTE_VORLAGE_NAME,
  KRAEFTE_VORLAGEN,
  kraefteRechnen,
  pfeileSauber,
  phasenDifferenz,
  ueberlagerung,
  WELLE,
  WELLE_ARTEN,
  welleKennwerte,
  welleWerteSauber,
  wertText,
} from "./physik";
import { leererMolekuel, leereReaktion, molekuelAusKi, molekuelBlockSchema, molekuelKiSchema, molekuelSaeubern, molekuelText, reaktionAusKi, reaktionBlockSchema, reaktionKiSchema, reaktionSaeubern, reaktionText } from "./chemie/bausteine";
import { codeAusKi, codeBlockSchema, codeKiSchema, codeSaeubern, codeText, leererCode } from "./code/baustein";
import { leereSql, sqlAusKi, sqlBlockSchema, sqlKiSchema, sqlSaeubern, sqlText } from "./code/sql-baustein";
import { erAusKi, erBlockSchema, erKiSchema, erSaeubern, erText, leererEr } from "./code/er-baustein";
import { gueltigeOrte, karteAlsText, KARTEN_AUSSCHNITTE, KARTEN_MODI, toleranzVorschlag } from "./karte";
import { netzAlsText, netzSaeubern, NETZ_MODI } from "./begriffsnetz";

/**
 * Bausteine einer Lernseite (Baukasten). Eine Seite ist eine Liste von Blöcken.
 * Texte sind Markdown mit Formeln ($a^2$ bzw. $$…$$). Diese Datei läuft im Browser (Editor) und am Server.
 */

export const KASTEN_ARTEN = ["merke", "info", "beispiel", "tipp", "achtung"] as const;
export const KASTEN_NAME: Record<(typeof KASTEN_ARTEN)[number], string> = {
  merke: "Merke",
  info: "Info",
  beispiel: "Beispiel",
  tipp: "Tipp",
  achtung: "Achtung",
};

const id = z.string().min(1).max(40);
const kurz = z.string().max(300);
const md = z.string().max(30_000);

const karte = z.object({ vorne: md, hinten: md });
const frage = z.object({
  frage: md,
  antworten: z.array(z.string().max(2000)).max(10),
  richtig: z.number().int().min(0),
  erklaerung: md,
});
/** gestufte Tipps: erst ein Denkanstoß, dann konkreter – die Lösung kommt zuletzt */
const tipps = z.array(z.string().max(2000)).max(3).optional();
const aufgabe = z.object({ frage: md, loesung: md, tipps });
const paar = z.object({ links: z.string().max(500), rechts: z.string().max(500) });
const aussage = z.object({ aussage: md, richtig: z.boolean(), erklaerung: md });
const variable = z.object({ name: z.string().regex(/^[a-z]$/), min: z.number().finite(), max: z.number().finite(), schritt: z.number().positive().max(1e6) });
const rechenaufgabe = z.object({
  /** Angabe mit Platzhaltern: {a} = Wert der Variable, {=a*b} = berechnet */
  frage: md,
  variablen: z.array(variable).max(6),
  /** Formel für das richtige Ergebnis, z. B. „a*b“ (lib/rechnen.ts) */
  ergebnis: z.string().max(300),
  einheit: z.string().max(30),
  /** Nachkommastellen, auf die gerundet verglichen wird */
  stellen: z.number().int().min(0).max(6),
  /** Lösungsweg, ebenfalls mit Platzhaltern */
  loesung: md,
  tipps,
});
const fehlerAufgabe = z.object({ angabe: md, schritte: z.array(z.string().max(2000)).max(20), fehler: z.number().int().min(0), erklaerung: md });
const erklaerFrage = z.object({ frage: md, muster: md });
const vokabel = z.object({ wort: z.string().max(300), bedeutung: z.string().max(500) });
/** Schieberegler eines Funktionsgraphen: Parameter (ein Buchstabe außer x) */
const regler = z.object({ name: z.string().regex(/^[a-wyz]$/), min: z.number().finite(), max: z.number().finite(), schritt: z.number().positive().max(1e6), start: z.number().finite() });
const funktionsTerm = z.object({ term: z.string().max(200), name: z.string().max(40) });
const grenze = z.number().finite().min(-1e6).max(1e6);
/** Etappe 12: ein Schritt eines Rechenwegs – Rechnung (Markdown/LaTeX), kurze Begründung, optional das Zwischenergebnis zum Selbst-Probieren */
const rechenSchritt = z.object({ rechnung: md, warum: z.string().max(2000), ergebnis: z.string().max(200) });
const varianteSchritt = z.object({ rechnung: md, warum: z.string().max(2000) });
const varianteErgebnis = z.object({ name: z.string().max(20), formel: z.string().max(300) });
const parameter = z.number().finite().min(-1000).max(1000);
/* Etappe 13 (Schalter faecher_bausteine): Bausteine für Geschichte und andere Merk-Fächer, dazu Bio/Chemie */
export const KETTEN_ARTEN = ["ursache", "ausloeser", "ereignis", "folge"] as const;
export const KETTEN_NAME: Record<(typeof KETTEN_ARTEN)[number], string> = { ursache: "Ursache", ausloeser: "Auslöser", ereignis: "Ereignis", folge: "Folge" };
export const SCHEMA_FORMEN = ["schichten", "punkte", "liste"] as const;
export const SCHEMA_NAME: Record<(typeof SCHEMA_FORMEN)[number], string> = { schichten: "Schichten (1 = außen)", punkte: "Punkte rund um eine Form", liste: "nur nummerierte Liste" };
const kettenGlied = z.object({ art: z.enum(KETTEN_ARTEN), titel: z.string().max(300), erklaerung: md });
const vergleichSpalte = z.object({ titel: kurz, punkte: z.array(z.string().max(1000)).max(12) });
const zeitEreignis = z.object({ datum: z.string().max(60), text: z.string().max(500) });
const memoPaar = z.object({ begriff: z.string().max(300), erklaerung: z.string().max(1000) });
const quellenFrage = z.object({ frage: md, muster: md });
const schemaTeil = z.object({ begriff: z.string().max(200), hinweis: z.string().max(500) });
const ablaufSchritt = z.object({ titel: z.string().max(300), text: md });

/*
 * Anschaulich (Paket A1): Geometrie-Skizze und Diagramm als Bausteine – dieselbe Beschreibung wie die Zeichnungen des
 * KI-Tutors (lib/zeichnung-schema.ts). Gespeichert wird hier bewusst nachsichtig (Namen dürfen beim Bearbeiten noch leer
 * sein, Strecken auf noch fehlende Punkte zeigen), damit eine halb fertige Skizze das Speichern nie verhindert;
 * gezeichnet wird nur, was geometrieAusBlock/diagrammAusBlock (strenges Schema des Tutors) daraus machen.
 */
const zName = z.string().max(8);
const zZahl = z.number().finite().min(-10_000).max(10_000);
const zSchritt = z.number().int().min(0).max(MAX_SCHRITT);
const zLabel = z.string().max(80);
/**
 * Frage zur Grafik (optional): leer = keine Frage. Mit `auswahl` (mind. 2 Antworten, `richtig` = Index) → Auswahl;
 * sonst mit `antwort` → Eingabe (Zahl mit `toleranz` und `einheit`, oder ein Wort); ohne beides eine offene Leitfrage
 * (die `erklaerung` lässt sich aufdecken).
 */
const bildFrage = z.object({
  text: z.string().max(2000),
  antwort: z.string().max(200),
  toleranz: z.number().finite().min(0).max(10_000),
  einheit: z.string().max(20),
  auswahl: z.array(z.string().max(300)).max(6),
  richtig: z.number().int().min(0).max(5),
  erklaerung: md,
});
export type BildFrage = z.infer<typeof bildFrage>;
/** Paket C Physik: Zahlen der Physik-Bausteine (grob begrenzt, die genauen Grenzen stehen in lib/physik.ts) */
const physikZahl = z.number().finite().min(-100_000).max(100_000);
const geoPunkt = z.object({ name: zName, x: zZahl, y: zZahl, zeigen: z.boolean(), schritt: zSchritt });
const geoStrecke = z.object({ von: zName, bis: zName, label: zLabel, gestrichelt: z.boolean(), schritt: zSchritt });
const geoVieleck = z.object({ ecken: z.array(zName).max(8), gefuellt: z.boolean(), schritt: zSchritt });
const geoRechter = z.object({ scheitel: zName, a: zName, b: zName, schritt: zSchritt });
const geoWinkel = z.object({ scheitel: zName, a: zName, b: zName, label: zLabel, schritt: zSchritt });
const geoKreis = z.object({ mitte: zName, radius: z.number().finite().min(0).max(10_000), label: zLabel, schritt: zSchritt });

/*
 * Bilder-Bausteine (Schalter bild_antippen, bilder_quiz): echte Bilder aus dem Material (Upload oder freies Bild,
 * lib/freie-bilder.ts). materialId 0 = noch kein Bild gewählt (halb fertig speichern geht immer).
 */
/** Antippstelle: Position in Prozent der Bildbreite/-höhe (null = noch nicht auf dem Bild gesetzt, nur in der Liste),
 * r = Trefferbereich als Radius in Prozent der Bildbreite (klein = Punkt, groß = Bereich) */
const antippStelle = z.object({
  titel: z.string().max(200),
  text: z.string().max(2000),
  x: z.number().finite().min(0).max(100).nullable(),
  y: z.number().finite().min(0).max(100).nullable(),
  r: z.number().finite().min(1).max(50),
});
export const ANTIPP_MODI = ["beides", "erkunden", "ueben"] as const;
export const ANTIPP_UEBUNGEN = ["antippen", "zuordnen"] as const;
/** Bild (Material) mit Alt-Text – bei Bilder-Quiz-Fragen und -Antworten */
const quizBild = { materialId: z.number().int().min(0), alt: z.string().max(300) };
const bilderAntwort = z.object({ text: z.string().max(300), ...quizBild });
const bilderFrage = z.object({ frage: z.string().max(2000), ...quizBild, antworten: z.array(bilderAntwort).max(6), richtig: z.number().int().min(0).max(5), erklaerung: md });

/** Beurteilungskriterien für Schreibaufgaben (angelehnt an die Matura-Raster) */
export const KRITERIEN_STANDARD = ["Aufgabenerfüllung", "Aufbau und Textstruktur", "Wortschatz", "Grammatik und Rechtschreibung"];

export const blockSchema = z.discriminatedUnion("typ", [
  z.object({ id, typ: z.literal("ueberschrift"), text: kurz }),
  z.object({ id, typ: z.literal("text"), md }),
  z.object({ id, typ: z.literal("kasten"), art: z.enum(KASTEN_ARTEN), titel: kurz, md }),
  z.object({ id, typ: z.literal("lernkarten"), titel: kurz, karten: z.array(karte).max(300) }),
  z.object({ id, typ: z.literal("quiz"), titel: kurz, fragen: z.array(frage).max(100) }),
  z.object({ id, typ: z.literal("aufgaben"), titel: kurz, aufgaben: z.array(aufgabe).max(100) }),
  /** Text mit Lücken: [[Antwort]] oder [[Antwort|andere richtige Antwort]] */
  z.object({ id, typ: z.literal("lueckentext"), titel: kurz, text: md }),
  z.object({ id, typ: z.literal("zuordnen"), titel: kurz, paare: z.array(paar).max(40) }),
  /** Schritte in der richtigen Reihenfolge (angezeigt gemischt) – auch für Zeitleisten */
  z.object({ id, typ: z.literal("reihenfolge"), titel: kurz, schritte: z.array(z.string().max(1000)).max(30) }),
  z.object({ id, typ: z.literal("richtigfalsch"), titel: kurz, aussagen: z.array(aussage).max(60) }),
  z.object({ id, typ: z.literal("rechnen"), titel: kurz, aufgaben: z.array(rechenaufgabe).max(40) }),
  z.object({ id, typ: z.literal("fehlersuche"), titel: kurz, aufgaben: z.array(fehlerAufgabe).max(30) }),
  z.object({ id, typ: z.literal("erklaeren"), titel: kurz, fragen: z.array(erklaerFrage).max(30) }),
  z.object({ id, typ: z.literal("vokabeln"), titel: kurz, links: kurz, rechts: kurz, paare: z.array(vokabel).max(500) }),
  /** Text schreiben, die KI korrigiert nach Kriterien (Sprachen, Deutsch) */
  z.object({
    id,
    typ: z.literal("schreiben"),
    titel: kurz,
    auftrag: md,
    /** Sprache des Textes, z. B. „Spanisch“ (leer = Deutsch) */
    sprache: z.string().max(40),
    minWoerter: z.number().int().min(0).max(2000),
    maxWoerter: z.number().int().min(0).max(5000),
    kriterien: z.array(z.string().max(80)).max(6),
  }),
  /** Funktionsgraph mit Schiebereglern für die Parameter */
  z.object({ id, typ: z.literal("funktion"), titel: kurz, text: md, terme: z.array(funktionsTerm).max(3), regler: z.array(regler).max(4), xMin: grenze, xMax: grenze, yMin: grenze, yMax: grenze }),
  /* Etappe 12 (Schalter mathe_interaktiv): Mathe-Bausteine, ohne Schalter als einfacher Text (Aufgabe + Lösung) */
  /** Rechenweg Schritt für Schritt: Schritte einzeln aufdecken, jeder mit Begründung; „selbst probieren“ prüft das Zwischenergebnis */
  z.object({ id, typ: z.literal("rechenweg"), titel: kurz, aufgabe: md, schritte: z.array(rechenSchritt).max(20) }),
  /** Dieselbe Aufgabe mit neuen Zahlen: Vorlage mit {a}, {=formel}, {+=formel} (mit Vorzeichen), Lösung per Formel */
  z.object({
    id,
    typ: z.literal("variante"),
    titel: kurz,
    aufgabe: md,
    variablen: z.array(variable).max(6),
    ergebnisse: z.array(varianteErgebnis).max(4),
    einheit: z.string().max(30),
    stellen: z.number().int().min(0).max(6),
    /** so lange neu würfeln, bis alle Ergebnisse ganze Zahlen sind („geht glatt auf“) */
    ganzzahlig: z.boolean(),
    schritte: z.array(varianteSchritt).max(20),
  }),
  /** Graph einer linearen (k·x + d) oder quadratischen (a·x² + b·x + c) Funktion mit Schiebereglern */
  z.object({ id, typ: z.literal("graph"), titel: kurz, text: md, art: z.enum(["linear", "quadratisch"]), k: parameter, d: parameter, a: parameter, b: parameter, c: parameter, xMin: grenze, xMax: grenze, yMin: grenze, yMax: grenze }),
  /** Gleichungs-Waage: lineare Gleichung links = rechts mit Knöpfen umformen */
  z.object({ id, typ: z.literal("waage"), titel: kurz, text: md, links: z.string().max(120), rechts: z.string().max(120) }),
  z.object({ id, typ: z.literal("bild"), materialId: z.number().int().positive(), beschriftung: kurz }),
  z.object({ id, typ: z.literal("video"), materialId: z.number().int().positive().nullable(), url: z.string().max(500), titel: kurz }),
  /** Verweis auf eine Stelle in einem Video aus dem Material (hochgeladen oder YouTube/Vimeo-Link): spielt ab Sekunde `start` */
  z.object({ id, typ: z.literal("video-stelle"), materialId: z.number().int().positive(), start: z.number().int().min(0).max(36_000), titel: kurz }),
  /** Datei aus dem Material; bei PDFs mit `anzeigen` direkt auf der Seite (unverändert, zum Durchblättern) */
  z.object({ id, typ: z.literal("datei"), materialId: z.number().int().positive(), titel: kurz, anzeigen: z.boolean().optional() }),
  z.object({ id, typ: z.literal("link"), url: z.string().max(1000), titel: kurz, text: kurz }),
  /* Etappe 13 (Schalter faecher_bausteine; ohne Schalter zeigt die Lernseite sie als Text) */
  /** Ursache → Auslöser → Ereignis → Folge, jedes Glied mit aufklappbarer Erklärung */
  z.object({ id, typ: z.literal("kette"), titel: kurz, glieder: z.array(kettenGlied).max(20) }),
  /** Personen-Karte: wer, wann, wofür bekannt, Merkpunkte, Zitat, Verwechslungsgefahr */
  z.object({ id, typ: z.literal("person"), name: kurz, zeit: kurz, rolle: kurz, bekannt: md, fakten: z.array(z.string().max(500)).max(6), zitat: z.string().max(1000), zitatQuelle: kurz, achtung: z.string().max(1000) }),
  /** Pro/Contra bzw. Perspektiven nebeneinander (2–3 Spalten), dazu ein Fazit */
  z.object({ id, typ: z.literal("vergleich"), titel: kurz, spalten: z.array(vergleichSpalte).max(3), fazit: md }),
  /** Zeitstrahl-Quiz: Ereignisse in der RICHTIGEN Reihenfolge gespeichert, angezeigt gemischt (ohne Datum) */
  z.object({ id, typ: z.literal("zeitquiz"), titel: kurz, ereignisse: z.array(zeitEreignis).max(20) }),
  /** Begriffe-Memo: Begriff ↔ Erklärung als offene Kärtchen zusammenlegen */
  z.object({ id, typ: z.literal("memo"), titel: kurz, paare: z.array(memoPaar).max(16) }),
  /** Quellen-Arbeit: kurzer Quellentext, Herkunft, Leitfragen mit Musterantwort zum Aufdecken */
  z.object({ id, typ: z.literal("quelle"), titel: kurz, text: md, herkunft: kurz, fragen: z.array(quellenFrage).max(10) }),
  /** Beschriftung: nummeriertes Schema (aus den Daten gezeichnet), Begriffe den Nummern zuordnen */
  z.object({ id, typ: z.literal("beschriftung"), titel: kurz, form: z.enum(SCHEMA_FORMEN), mitte: kurz, teile: z.array(schemaTeil).max(16) }),
  /** Ablauf oder Kreislauf: Schritte als Pfeilfolge bzw. im Kreis, einzeln aufdeckbar */
  z.object({ id, typ: z.literal("kreislauf"), titel: kurz, kreis: z.boolean(), schritte: z.array(ablaufSchritt).max(12) }),
  /* Anschaulich (Paket A1) */
  /** Geometrie-Skizze (Schalter mathe_interaktiv): Punkte mit Koordinaten, Strecken, Vielecke, Winkel, Kreise; optional
   * Schritt für Schritt aufbauen (`schritt` je Teil, `schrittTexte` je Stufe) und eine Frage dazu */
  z.object({
    id,
    typ: z.literal("geometrie"),
    titel: kurz,
    /** eine Zeile über der Skizze, z. B. die Angabe */
    notiz: kurz,
    punkte: z.array(geoPunkt).max(16),
    strecken: z.array(geoStrecke).max(24),
    polygone: z.array(geoVieleck).max(4),
    rechte_winkel: z.array(geoRechter).max(6),
    winkel: z.array(geoWinkel).max(6),
    kreise: z.array(geoKreis).max(3),
    massstabsgetreu: z.boolean(),
    /** Text je Stufe des Aufbaus: [0] = am Anfang, [1] = nach dem ersten „Weiter“ … */
    schrittTexte: z.array(z.string().max(500)).max(MAX_SCHRITT + 1),
    frage: bildFrage,
  }),
  /** Diagramm (Schalter faecher_bausteine): Balken, Kreis, Zeitstrahl, Ablauf, Zahlenstrahl – mit Ablese-Frage */
  z.object({
    id,
    typ: z.literal("diagramm"),
    art: z.enum(DIAGRAMM_ARTEN),
    titel: kurz,
    /** Satz unter dem Titel (worum geht es, was soll man beachten?) */
    text: md,
    werte: z.array(z.object({ label: zLabel, wert: zZahl })).max(12),
    einheit: z.string().max(30),
    /** Balken: Zahlen an den Balken zeigen (false = Skala darunter, zum Ablesen) */
    werteZeigen: z.boolean(),
    ereignisse: z.array(z.object({ zeit: z.string().max(40), text: z.string().max(200) })).max(10),
    schritte: z.array(z.string().max(200)).max(8),
    min: zZahl,
    max: zZahl,
    markierungen: z.array(z.object({ wert: zZahl, label: zLabel })).max(8),
    bereiche: z.array(z.object({ von: zZahl, bis: zZahl, von_offen: z.boolean(), bis_offen: z.boolean(), label: zLabel })).max(3),
    /** woher die Zahlen kommen (z. B. „Statistik Austria, 2024“) */
    quelle: kurz,
    frage: bildFrage,
  }),
  /**
   * Simulation (Schalter simulationen): ein festes Modell aus lib/simulationen.ts mit Reglern, Graph, Kennwerten und
   * Animation. `start` = Startwerte der Regler (fehlende = Vorgabe des Modells), `frage` = Ablese-Frage (leer = keine).
   * Ohne Schalter steht sie als kurzer Text da (simulationText).
   */
  z.object({
    id,
    typ: z.literal("simulation"),
    titel: kurz,
    modell: z.string().max(40),
    text: md,
    start: z.record(z.string().max(30), z.number().finite()).optional(),
    frage: z.object({ frage: z.string().max(2000), antwort: z.number().finite(), toleranz: z.number().finite().min(0).max(1e9), einheit: z.string().max(20) }).optional(),
  }),
  /*
   * Paket C Physik (Schalter bewegung, kraefte, welle; lib/physik.ts, components/bloecke/Physik.tsx). Zahlen werden beim
   * Speichern nur grob begrenzt (eine halb eingetippte Zahl verhindert nie das Speichern); beim Zeichnen bringt
   * lib/physik.ts sie auf die Grenzen der Regler. Ohne Schalter stehen sie als kurzer Text da (physikText).
   */
  // Bewegung: Abschnitte nacheinander (gleichförmig, beschleunigt, bremsen, Stillstand), s-t-/v-t-/a-t-Diagramm
  z.object({
    id,
    typ: z.literal("bewegung"),
    titel: kurz,
    text: md,
    /** spielen = Auto fährt, Diagramme wachsen mit; deuten = nur die fertigen Diagramme und die Frage */
    ansicht: z.enum(["spielen", "deuten"]),
    koerper: z.enum(["auto", "kugel"]),
    graphen: z.enum(BEWEGUNG_GRAPHEN),
    v0: physikZahl,
    abschnitte: z.array(z.object({ art: z.enum(ABSCHNITT_ARTEN), dauer: physikZahl, a: physikZahl })).max(8),
    /** Regler für v₀ und die Beschleunigungen zeigen */
    regler: z.boolean(),
    frage: bildFrage,
  }),
  // Kräfte: Pfeile an einem Körper (ziehbar oder fest), Vorlage frei/schiefe Ebene/Seile/Tisch
  z.object({
    id,
    typ: z.literal("kraefte"),
    titel: kurz,
    text: md,
    vorlage: z.enum(KRAEFTE_VORLAGEN),
    masse: physikZahl,
    winkel: physikZahl,
    reibung: physikZahl,
    pfeile: z.array(z.object({ name: z.string().max(12), betrag: physikZahl, richtung: physikZahl, fest: z.boolean() })).max(8),
    /** Zerlegung in x/y (auf der Ebene: entlang/senkrecht) am Anfang eingeschaltet */
    zerlegung: z.boolean(),
    frage: bildFrage,
  }),
  // Schwingung und Welle: Sinus mit A, λ, f, φ; zweite Welle, Überlagerung, stehende Welle
  z.object({
    id,
    typ: z.literal("welle"),
    titel: kurz,
    text: md,
    art: z.enum(WELLE_ARTEN),
    A: physikZahl,
    lambda: physikZahl,
    f: physikZahl,
    phase: physikZahl,
    /** sichtbarer Bereich: x bis (m) bei der Welle, t bis (s) bei der Schwingung */
    bereich: physikZahl,
    zweite: z.boolean(),
    A2: physikZahl,
    phase2: physikZahl,
    stehend: z.boolean(),
    frage: bildFrage,
  }),
  /** Chemie (Schalter molekuel / reaktionsgleichung, lib/chemie/bausteine.ts): ohne Schalter als kurzer Text */
  molekuelBlockSchema,
  reaktionBlockSchema,
  /** Informatik (Schalter code_feld, lib/code/baustein.ts): Code schreiben, ausführen, prüfen – ohne Schalter als Text */
  codeBlockSchema,
  /** Datenbanken (Schalter sql_uebung, lib/code/sql-baustein.ts): SQL gegen eine Beispiel-Datenbank – ohne Schalter als Text */
  sqlBlockSchema,
  /** Datenbanken (Schalter er_diagramm, lib/code/er-baustein.ts): ER-Diagramm, Relationenmodell, CREATE TABLE üben – ohne Schalter als Text */
  erBlockSchema,
  /**
   * Karte mit Markern (Schalter karte, lib/karte.ts, components/bloecke/Karte.tsx): Orte mit Koordinaten, Titel,
   * Erklärung und optional Jahr. Modus erkunden / aufdecken / pin („Setz den Pin“, Abstand in km mit Toleranz),
   * optional Zeitregler (Orte nach Jahr). Ohne Schalter: Liste der Orte als Text (karteAlsText).
   */
  z.object({
    id,
    typ: z.literal("karte"),
    titel: kurz,
    text: md,
    modus: z.enum(KARTEN_MODI),
    ausschnitt: z.enum(KARTEN_AUSSCHNITTE),
    orte: z
      .array(
        z.object({
          ort: z.string().max(120),
          lat: z.preprocess((v) => (typeof v === "number" && Number.isFinite(v) ? v : 0), z.number().min(-85).max(85)),
          lon: z.preprocess((v) => (typeof v === "number" && Number.isFinite(v) ? v : 0), z.number().min(-180).max(180)),
          titel: z.string().max(200),
          text: z.string().max(4000),
          /** leer/0 = kein Jahr; negativ = v. Chr. */
          jahr: z.preprocess((v) => (typeof v === "number" && Number.isFinite(v) && v !== 0 ? Math.round(v) : null), z.number().int().min(-10000).max(3000).nullable()).optional(),
        }),
      )
      .max(40),
    toleranzKm: z.preprocess((v) => (typeof v === "number" && Number.isFinite(v) ? v : 50), z.number().min(1).max(5000)),
    zeitregler: z.boolean(),
  }),
  /**
   * Begriffsnetz / Concept-Map (Schalter begriffsnetz, lib/begriffsnetz.ts, components/bloecke/Begriffsnetz.tsx):
   * Begriffe (Knoten) und beschriftete Pfeile (von/nach = Begriff). Positionen in Prozent aus dem Baukasten (leer =
   * automatisches Layout). Modus ansehen / begriffe (Lücken-Begriffe einsetzen) / verbindungen (Beschriftung wählen);
   * `ablenker` = zusätzliche falsche Begriffe bzw. Beschriftungen. Ohne Schalter: „A – Verbindung → B“ als Text.
   */
  z.object({
    id,
    typ: z.literal("begriffsnetz"),
    titel: kurz,
    text: md,
    modus: z.enum(NETZ_MODI),
    knoten: z.array(z.object({ begriff: z.string().max(80), luecke: z.boolean().optional() })).max(30),
    kanten: z.array(z.object({ von: z.string().max(80), nach: z.string().max(80), text: z.string().max(80), luecke: z.boolean().optional() })).max(60),
    positionen: z.array(z.object({ begriff: z.string().max(80), x: z.number().finite().min(0).max(100), y: z.number().finite().min(0).max(100) })).max(30).optional(),
    ablenker: z.array(z.string().max(80)).max(8).optional(),
  }),
  /**
   * Bild mit Antippstellen (Schalter bild_antippen): „Erkunden“ (Stelle antippen → Erklärung) und „Üben“ (Aufgabe
   * „Tipp auf …“ mit Treffer im Bereich, oder Begriffe den Punkten zuordnen). Ohne Schalter: Bild + nummerierte Liste.
   */
  z.object({
    id,
    typ: z.literal("bild_antippen"),
    titel: kurz,
    materialId: z.number().int().min(0),
    /** Alt-Text des Bildes (Pflicht im Baukasten) */
    alt: kurz,
    /** Arbeitsauftrag über dem Bild */
    text: md,
    stellen: z.array(antippStelle).max(20),
    modus: z.enum(ANTIPP_MODI),
    uebung: z.enum(ANTIPP_UEBUNGEN),
  }),
  /**
   * Bilder-Quiz (Schalter bilder_quiz): Antworten sind Bilder („Welche Zelle ist pflanzlich?“) oder die Frage hat ein
   * Bild (Text-Antworten). Ohne Schalter: Fragen mit Bildern und Lösung als Text.
   */
  z.object({ id, typ: z.literal("bilder_quiz"), titel: kurz, fragen: z.array(bilderFrage).max(30) }),
]);

export type Block = z.infer<typeof blockSchema>;
export type BlockTyp = Block["typ"];

/* ------------------------------------------------------------------ */
/* Layout-Bausteine (neuer Baukasten): enthalten selbst wieder Blöcke   */
/* ------------------------------------------------------------------ */

/**
 * Layout-Blöcke stehen wie alle anderen in derselben Liste und tragen ihre Kinder in `bloecke`:
 * - abschnitt:  { titel, bloecke }
 * - spalten:    { spalten: [{ bloecke }, { bloecke }] } – 2 oder 3 Spalten
 * - raster:     { karten: [{ titel, bloecke }, …] } – Karten-Raster
 * - tabs:       { tabs: [{ titel, bloecke }, …] }
 * - aufklappen: { titel, offen, bloecke }
 * - vorhersage: { frage, antworten, richtig, erklaerung, bloecke } – „Erst raten, dann aufdecken“ (Schalter lernen_interaktiv)
 * Layout-Blöcke dürfen ineinander stecken. Wer sie (noch) nicht kennt, liest die Seite über `bloeckeSchema`
 * und bekommt mit `bloeckeFlach` nur die Inhalts-Blöcke der Reihe nach.
 */
export type LayoutBlock =
  | { id: string; typ: "abschnitt"; titel: string; bloecke: SeitenBlock[] }
  | { id: string; typ: "spalten"; spalten: { bloecke: SeitenBlock[] }[] }
  | { id: string; typ: "raster"; karten: { titel: string; bloecke: SeitenBlock[] }[] }
  | { id: string; typ: "tabs"; tabs: { titel: string; bloecke: SeitenBlock[] }[] }
  | { id: string; typ: "aufklappen"; titel: string; offen: boolean; bloecke: SeitenBlock[] }
  | VorhersageBlock;
/**
 * „Erst raten, dann aufdecken“ (Schalter lernen_interaktiv): erst die Vorhersage (Auswahl oder freie Eingabe, leere
 * `antworten` = frei), dann gehen der Inhalt (`bloecke`) und die Erklärung („Warum?“) auf. `richtig`: Index der richtigen
 * Antwort, -1 = keine (bzw. freie Eingabe). Ohne Schalter: ein normaler Abschnitt mit der Frage als Überschrift.
 */
export type VorhersageBlock = { id: string; typ: "vorhersage"; frage: string; antworten: string[]; richtig: number; erklaerung: string; bloecke: SeitenBlock[] };
export type LayoutTyp = LayoutBlock["typ"];
/** Ein Eintrag einer gespeicherten Seite: Inhalts-Block oder Layout-Block */
export type SeitenBlock = Block | LayoutBlock;

export const LAYOUT_TYPEN: { typ: LayoutTyp; name: string; hilfe: string }[] = [
  { typ: "abschnitt", name: "Abschnitt", hilfe: "fasst Blöcke unter einem Titel zusammen" },
  { typ: "spalten", name: "Spalten", hilfe: "2 oder 3 Spalten nebeneinander" },
  { typ: "raster", name: "Karten-Raster", hilfe: "mehrere Karten im Raster" },
  { typ: "tabs", name: "Tabs", hilfe: "Reiter zum Umschalten" },
  { typ: "aufklappen", name: "Aufklappen", hilfe: "Inhalt erst nach einem Klick" },
  { typ: "vorhersage", name: "Erst raten, dann aufdecken", hilfe: "Frage „Was passiert, wenn …?“ – der Inhalt geht erst nach dem Raten auf" },
];

export function istLayout(b: SeitenBlock): b is LayoutBlock {
  return b.typ === "abschnitt" || b.typ === "spalten" || b.typ === "raster" || b.typ === "tabs" || b.typ === "aufklappen" || b.typ === "vorhersage";
}

/** Die Kinder-Listen eines Layout-Blocks in Anzeige-Reihenfolge */
export function layoutKinder(b: LayoutBlock): SeitenBlock[][] {
  switch (b.typ) {
    case "abschnitt":
    case "aufklappen":
    case "vorhersage":
      return [b.bloecke];
    case "spalten":
      return b.spalten.map((s) => s.bloecke);
    case "raster":
      return b.karten.map((k) => k.bloecke);
    case "tabs":
      return b.tabs.map((t) => t.bloecke);
  }
}

/** Alle Inhalts-Blöcke der Reihe nach, Layout-Blöcke aufgelöst (für Anzeigen, die Layouts noch nicht kennen) */
export function bloeckeFlach(bloecke: SeitenBlock[]): Block[] {
  const aus: Block[] = [];
  const gehe = (liste: SeitenBlock[]) => {
    for (const b of liste) {
      // Vorhersage: Frage und Erklärung bleiben als Text erhalten (Tutor, Suche, alter Editor)
      if (b.typ === "vorhersage") {
        if (b.frage.trim()) aus.push({ id: `${b.id}~frage`, typ: "ueberschrift", text: b.frage.slice(0, 300) });
        gehe(b.bloecke);
        if (b.erklaerung.trim()) aus.push({ id: `${b.id}~warum`, typ: "kasten", art: "info", titel: "Warum?", md: b.erklaerung });
      } else if (istLayout(b)) layoutKinder(b).forEach(gehe);
      else aus.push(b);
    }
  };
  gehe(bloecke);
  return aus;
}

const MAX_TIEFE = 4;
const MAX_BLOECKE = 400;

function tiefeUndAnzahl(bloecke: SeitenBlock[], tiefe = 1): { tiefe: number; anzahl: number } {
  let t = tiefe;
  let n = 0;
  for (const b of bloecke) {
    n++;
    if (istLayout(b))
      for (const k of layoutKinder(b)) {
        const r = tiefeUndAnzahl(k, tiefe + 1);
        t = Math.max(t, r.tiefe);
        n += r.anzahl;
      }
  }
  return { tiefe: t, anzahl: n };
}

const kinder: z.ZodType<SeitenBlock[]> = z.lazy(() => z.array(seitenBlockSchema).max(MAX_BLOECKE));
const layoutBlockSchema = z.discriminatedUnion("typ", [
  z.object({ id, typ: z.literal("abschnitt"), titel: kurz, bloecke: kinder }),
  z.object({ id, typ: z.literal("spalten"), spalten: z.array(z.object({ bloecke: kinder })).min(2).max(3) }),
  z.object({ id, typ: z.literal("raster"), karten: z.array(z.object({ titel: kurz, bloecke: kinder })).max(24) }),
  z.object({ id, typ: z.literal("tabs"), tabs: z.array(z.object({ titel: kurz, bloecke: kinder })).max(12) }),
  z.object({ id, typ: z.literal("aufklappen"), titel: kurz, offen: z.boolean(), bloecke: kinder }),
  z.object({ id, typ: z.literal("vorhersage"), frage: z.string().max(1000), antworten: z.array(z.string().max(500)).max(6), richtig: z.number().int().min(-1).max(5), erklaerung: md, bloecke: kinder }),
]);
export const seitenBlockSchema: z.ZodType<SeitenBlock> = z.union([blockSchema, layoutBlockSchema]);

/** Eine gespeicherte Seite mit Layout-Blöcken (so, wie der neue Baukasten sie liest und schreibt) */
export const seitenBloeckeSchema = z
  .array(seitenBlockSchema)
  .max(MAX_BLOECKE)
  .superRefine((bloecke, ctx) => {
    const { tiefe, anzahl } = tiefeUndAnzahl(bloecke);
    if (tiefe > MAX_TIEFE) ctx.addIssue({ code: "custom", message: `Layout-Blöcke höchstens ${MAX_TIEFE - 1}-fach ineinander` });
    if (anzahl > MAX_BLOECKE) ctx.addIssue({ code: "custom", message: `höchstens ${MAX_BLOECKE} Blöcke pro Seite` });
  });

/**
 * Liest eine gespeicherte Seite für alle bisherigen Anzeigen und den alten Editor: Layout-Blöcke werden aufgelöst,
 * ihre Inhalts-Blöcke bleiben in derselben Reihenfolge. Seiten ohne Layout-Blöcke kommen unverändert heraus.
 */
export const bloeckeSchema = seitenBloeckeSchema.transform(bloeckeFlach);

export const BLOCK_TYPEN: { typ: BlockTyp; name: string; hilfe: string }[] = [
  { typ: "ueberschrift", name: "Überschrift", hilfe: "gliedert die Seite" },
  { typ: "text", name: "Text", hilfe: "Absätze, Listen, Tabellen, Formeln" },
  { typ: "kasten", name: "Kasten", hilfe: "Merke, Beispiel, Tipp, Achtung" },
  { typ: "lernkarten", name: "Lernkarten", hilfe: "Vorderseite/Rückseite zum Umdrehen" },
  { typ: "quiz", name: "Quiz", hilfe: "Auswahlfragen mit Auflösung" },
  { typ: "aufgaben", name: "Übungsaufgaben", hilfe: "Aufgaben mit aufklappbarer Lösung" },
  { typ: "lueckentext", name: "Lückentext", hilfe: "Text mit [[Lücken]] zum Ausfüllen" },
  { typ: "zuordnen", name: "Zuordnen", hilfe: "Paare verbinden: Begriff ↔ Erklärung" },
  { typ: "reihenfolge", name: "Reihenfolge", hilfe: "Schritte oder Ereignisse ordnen" },
  { typ: "richtigfalsch", name: "Richtig oder falsch", hilfe: "Aussagen beurteilen, mit Erklärung" },
  { typ: "rechnen", name: "Rechnen (Zufallszahlen)", hilfe: "jedes Mal neue Zahlen, Ergebnis wird geprüft" },
  { typ: "fehlersuche", name: "Fehler finden", hilfe: "ein Schritt im Lösungsweg ist falsch" },
  { typ: "erklaeren", name: "In eigenen Worten", hilfe: "Antwort schreiben, die KI gibt Rückmeldung" },
  { typ: "vokabeln", name: "Vokabeltrainer", hilfe: "Wörter abfragen, beide Richtungen" },
  { typ: "schreiben", name: "Schreibaufgabe (KI-Korrektur)", hilfe: "Text schreiben, die KI korrigiert nach Kriterien" },
  { typ: "funktion", name: "Funktion mit Schiebereglern", hilfe: "Graph zeichnen, Parameter verschieben" },
  { typ: "rechenweg", name: "Rechenweg Schritt für Schritt", hilfe: "Schritte einzeln aufdecken, mit Begründung – oder selbst probieren" },
  { typ: "variante", name: "Varianten (neue Zahlen)", hilfe: "dieselbe Aufgabe mit neuen Zahlen, Lösung per Formel" },
  { typ: "graph", name: "Funktionsgraph (linear/quadratisch)", hilfe: "Parameter k, d bzw. a, b, c mit Schiebereglern" },
  { typ: "waage", name: "Gleichungs-Waage", hilfe: "Gleichung mit Knöpfen umformen: auf beiden Seiten −, +, ·, ÷" },
  { typ: "bild", name: "Bild", hilfe: "Foto oder Grafik aus dem Material" },
  { typ: "video", name: "Video", hilfe: "hochgeladenes Video oder YouTube/Vimeo" },
  { typ: "video-stelle", name: "Video-Stelle", hilfe: "springt im Video genau an eine Stelle (z. B. ab 12:34)" },
  { typ: "datei", name: "Datei / PDF", hilfe: "zum Herunterladen – PDFs auch direkt auf der Seite" },
  { typ: "link", name: "Link", hilfe: "Webseite, GoodNotes-Freigabe, GeoGebra, Cloud-Ordner …" },
  // Etappe 13 (Schalter faecher_bausteine)
  { typ: "kette", name: "Ursache → Folge", hilfe: "Kette mit Ursachen, Auslöser und Folgen, Erklärungen zum Aufklappen" },
  { typ: "person", name: "Personen-Karte", hilfe: "Wer, wann, wofür bekannt, Zitat" },
  { typ: "vergleich", name: "Pro/Contra, Perspektiven", hilfe: "zwei bis drei Spalten nebeneinander" },
  { typ: "zeitquiz", name: "Zeitstrahl-Quiz", hilfe: "Ereignisse in die richtige Reihenfolge bringen" },
  { typ: "memo", name: "Begriffe-Memo", hilfe: "Begriff und Erklärung zusammenlegen" },
  { typ: "quelle", name: "Quellen-Arbeit", hilfe: "Quellentext mit Leitfragen und Musterantwort zum Aufdecken" },
  { typ: "beschriftung", name: "Beschriftung", hilfe: "Begriffe einem nummerierten Schema zuordnen (Bio, Chemie …)" },
  { typ: "kreislauf", name: "Ablauf / Kreislauf", hilfe: "Schritte als Pfeilfolge oder im Kreis, zum Aufdecken" },
  // Anschaulich (Paket A1)
  { typ: "geometrie", name: "Geometrie-Skizze", hilfe: "Dreieck, Winkel, Kreis … gezeichnet – auch Schritt für Schritt, mit Frage" },
  { typ: "diagramm", name: "Diagramm", hilfe: "Balken, Kreis, Zeitstrahl, Ablauf, Zahlenstrahl – mit Ablese-Frage" },
  // Schalter simulationen
  { typ: "simulation", name: "Simulation zum Ausprobieren", hilfe: "Wurf, Pendel, Feder, Zinseszins … mit Reglern – der Graph ändert sich sofort" },
  // Paket C Physik (Schalter bewegung, kraefte, welle)
  { typ: "bewegung", name: "Bewegung: s-t- und v-t-Diagramm", hilfe: "Auto fährt Abschnitte nacheinander, die Diagramme wachsen mit – oder nur Diagramm deuten" },
  { typ: "kraefte", name: "Kräfte und Pfeile", hilfe: "Kraftpfeile ziehen, resultierende Kraft, Zerlegung – frei, schiefe Ebene, Seile, Tisch" },
  { typ: "welle", name: "Schwingung und Welle", hilfe: "Amplitude, Wellenlänge, Frequenz, Phase – zweite Welle überlagern" },
  // Schalter molekuel / reaktionsgleichung
  { typ: "molekuel", name: "Molekül (Struktur und 3D)", hilfe: "Strukturformel und drehbares 3D-Modell, funktionelle Gruppen zum Antippen – Vorlagen wie Wasser, Ethanol, Glucose" },
  { typ: "reaktionsgleichung", name: "Reaktionsgleichung ausgleichen", hilfe: "Zahlen vor den Stoffen ändern, die Atome zählen sich mit – grün, wenn ausgeglichen" },
  // Schalter karte und begriffsnetz (Paket D)
  { typ: "karte", name: "Karte mit Orten", hilfe: "Orte auf einer Karte: erkunden, nacheinander aufdecken oder „Setz den Pin“ – optional mit Zeitregler" },
  { typ: "begriffsnetz", name: "Begriffsnetz", hilfe: "Begriffe mit beschrifteten Pfeilen (Concept-Map) – zum Üben Begriffe oder Verbindungen einsetzen" },
  // Schalter bild_antippen, bilder_quiz
  { typ: "bild_antippen", name: "Bild mit Antippstellen", hilfe: "Punkte auf einem Bild: erkunden (Erklärung je Stelle) und üben („Tipp auf den Zellkern“)" },
  { typ: "bilder_quiz", name: "Bilder-Quiz", hilfe: "Quiz mit Bildern als Antworten oder einem Bild zur Frage" },
  // Schalter code_feld
  { typ: "code", name: "Code ausführen", hilfe: "Python oder JavaScript schreiben, im Browser ausführen und mit Tests prüfen – mit gestuften Tipps" },
  // Schalter sql_uebung
  { typ: "sql", name: "SQL-Übung", hilfe: "SQL gegen eine Beispiel-Datenbank schreiben und ausführen, Prepped vergleicht mit der Musterlösung" },
  // Schalter er_diagramm
  { typ: "er", name: "ER-Diagramm", hilfe: "Entitäten, Beziehungen (1:1, 1:n, n:m), Relationenmodell und CREATE TABLE – zum Üben schreiben die Schüler:innen die Tabellen" },
];

/** Etappe 12: die Mathe-Bausteine (Schalter mathe_interaktiv) */
export const MATHE_TYPEN: BlockTyp[] = ["rechenweg", "variante", "graph", "waage", "geometrie"];
/** Etappe 13: die Fach-Bausteine (Schalter faecher_bausteine) */
export const FAECHER_TYPEN: BlockTyp[] = ["kette", "person", "vergleich", "zeitquiz", "memo", "quelle", "beschriftung", "kreislauf", "diagramm"];
/** Schalter simulationen: nur dann steht der Baustein in der Palette (vorhandene bleiben bearbeitbar) */
export const SIMULATION_TYPEN: BlockTyp[] = ["simulation"];
/** Paket C Physik: je Baustein ein eigener Schalter (gleich heißend wie der Typ) */
export const PHYSIK_TYPEN = ["bewegung", "kraefte", "welle"] as const satisfies readonly BlockTyp[];
export type PhysikTyp = (typeof PHYSIK_TYPEN)[number];
export function istPhysikTyp(typ: string): typ is PhysikTyp {
  return (PHYSIK_TYPEN as readonly string[]).includes(typ);
}
/** Schalter molekuel bzw. reaktionsgleichung: je ein Baustein in der Palette (vorhandene bleiben bearbeitbar) */
export const MOLEKUEL_TYPEN: BlockTyp[] = ["molekuel"];
export const REAKTION_TYPEN: BlockTyp[] = ["reaktionsgleichung"];
/** Schalter code_feld: nur dann steht der Baustein in der Palette (vorhandene bleiben bearbeitbar) */
export const CODE_TYPEN: BlockTyp[] = ["code"];
/** Schalter sql_uebung: nur dann steht die SQL-Übung in der Palette (vorhandene bleiben bearbeitbar) */
export const SQL_TYPEN: BlockTyp[] = ["sql"];
/** Schalter er_diagramm: nur dann steht der Baustein in der Palette (vorhandene bleiben bearbeitbar) */
export const ER_TYPEN: BlockTyp[] = ["er"];
/** Schalter karte bzw. begriffsnetz: nur dann steht der Baustein in der Palette (vorhandene bleiben bearbeitbar) */
export const KARTE_TYPEN: BlockTyp[] = ["karte"];
export const BEGRIFFSNETZ_TYPEN: BlockTyp[] = ["begriffsnetz"];
/** Schalter bild_antippen bzw. bilder_quiz: nur dann stehen die Bausteine in der Palette (vorhandene bleiben bearbeitbar) */
export const BILDER_TYPEN: BlockTyp[] = ["bild_antippen", "bilder_quiz"];
export function istFaecherTyp(typ: string): boolean {
  return (FAECHER_TYPEN as string[]).includes(typ);
}

export function neueId() {
  return Math.random().toString(36).slice(2, 10);
}

/** Leerer Block eines Typs (für den Editor) */
export function leererBlock(typ: BlockTyp, materialId?: number): Block {
  const b = { id: neueId() };
  switch (typ) {
    case "ueberschrift":
      return { ...b, typ, text: "" };
    case "text":
      return { ...b, typ, md: "" };
    case "kasten":
      return { ...b, typ, art: "merke", titel: "", md: "" };
    case "lernkarten":
      return { ...b, typ, titel: "", karten: [{ vorne: "", hinten: "" }] };
    case "quiz":
      return { ...b, typ, titel: "", fragen: [{ frage: "", antworten: ["", ""], richtig: 0, erklaerung: "" }] };
    case "aufgaben":
      return { ...b, typ, titel: "", aufgaben: [{ frage: "", loesung: "" }] };
    case "lueckentext":
      return { ...b, typ, titel: "", text: "" };
    case "zuordnen":
      return { ...b, typ, titel: "", paare: [{ links: "", rechts: "" }, { links: "", rechts: "" }] };
    case "reihenfolge":
      return { ...b, typ, titel: "", schritte: ["", ""] };
    case "richtigfalsch":
      return { ...b, typ, titel: "", aussagen: [{ aussage: "", richtig: true, erklaerung: "" }] };
    case "rechnen":
      return { ...b, typ, titel: "", aufgaben: [{ frage: "", variablen: [{ name: "a", min: 1, max: 10, schritt: 1 }], ergebnis: "", einheit: "", stellen: 2, loesung: "" }] };
    case "fehlersuche":
      return { ...b, typ, titel: "", aufgaben: [{ angabe: "", schritte: ["", ""], fehler: 0, erklaerung: "" }] };
    case "erklaeren":
      return { ...b, typ, titel: "", fragen: [{ frage: "", muster: "" }] };
    case "vokabeln":
      return { ...b, typ, titel: "", links: "", rechts: "Deutsch", paare: [{ wort: "", bedeutung: "" }] };
    case "schreiben":
      return { ...b, typ, titel: "", auftrag: "", sprache: "", minWoerter: 80, maxWoerter: 150, kriterien: [...KRITERIEN_STANDARD] };
    case "funktion":
      return {
        ...b,
        typ,
        titel: "",
        text: "",
        terme: [{ term: "k*x+d", name: "f" }],
        regler: [
          { name: "k", min: -5, max: 5, schritt: 0.5, start: 1 },
          { name: "d", min: -5, max: 5, schritt: 0.5, start: 0 },
        ],
        xMin: -10,
        xMax: 10,
        yMin: -10,
        yMax: 10,
      };
    case "rechenweg":
      return { ...b, typ, titel: "", aufgabe: "", schritte: [{ rechnung: "", warum: "", ergebnis: "" }] };
    case "variante":
      return {
        ...b,
        typ,
        titel: "",
        aufgabe: "",
        variablen: [{ name: "a", min: 1, max: 10, schritt: 1 }],
        ergebnisse: [{ name: "x", formel: "" }],
        einheit: "",
        stellen: 2,
        ganzzahlig: false,
        schritte: [],
      };
    case "graph":
      return { ...b, typ, titel: "", text: "", art: "linear", k: 1, d: 0, a: 1, b: 0, c: 0, xMin: -10, xMax: 10, yMin: -10, yMax: 10 };
    case "waage":
      return { ...b, typ, titel: "", text: "", links: "3x + 4", rechts: "10" };
    case "bild":
      return { ...b, typ, materialId: materialId ?? 0, beschriftung: "" };
    case "video":
      return { ...b, typ, materialId: materialId ?? null, url: "", titel: "" };
    case "video-stelle":
      return { ...b, typ, materialId: materialId ?? 0, start: 0, titel: "" };
    case "datei":
      return { ...b, typ, materialId: materialId ?? 0, titel: "" };
    case "link":
      return { ...b, typ, url: "", titel: "", text: "" };
    case "kette":
      return {
        ...b,
        typ,
        titel: "",
        glieder: [
          { art: "ursache", titel: "", erklaerung: "" },
          { art: "ausloeser", titel: "", erklaerung: "" },
          { art: "folge", titel: "", erklaerung: "" },
        ],
      };
    case "person":
      return { ...b, typ, name: "", zeit: "", rolle: "", bekannt: "", fakten: [""], zitat: "", zitatQuelle: "", achtung: "" };
    case "vergleich":
      return { ...b, typ, titel: "", spalten: [{ titel: "Pro", punkte: [""] }, { titel: "Contra", punkte: [""] }], fazit: "" };
    case "zeitquiz":
      return { ...b, typ, titel: "", ereignisse: [{ datum: "", text: "" }, { datum: "", text: "" }, { datum: "", text: "" }] };
    case "memo":
      return { ...b, typ, titel: "", paare: [{ begriff: "", erklaerung: "" }, { begriff: "", erklaerung: "" }, { begriff: "", erklaerung: "" }] };
    case "quelle":
      return { ...b, typ, titel: "", text: "", herkunft: "", fragen: [{ frage: "", muster: "" }] };
    case "beschriftung":
      return { ...b, typ, titel: "", form: "schichten", mitte: "", teile: [{ begriff: "", hinweis: "" }, { begriff: "", hinweis: "" }, { begriff: "", hinweis: "" }] };
    case "kreislauf":
      return { ...b, typ, titel: "", kreis: true, schritte: [{ titel: "", text: "" }, { titel: "", text: "" }, { titel: "", text: "" }] };
    // Beispiel-Inhalt, damit man gleich sieht, wie es geht (im Editor einfach überschreiben)
    case "geometrie":
      return {
        ...b,
        typ,
        titel: "Rechtwinkeliges Dreieck",
        notiz: "a = 4 cm, b = 3 cm",
        punkte: [
          { name: "A", x: 0, y: 0, zeigen: true, schritt: 0 },
          { name: "B", x: 4, y: 0, zeigen: true, schritt: 0 },
          { name: "C", x: 4, y: 3, zeigen: true, schritt: 0 },
        ],
        strecken: [
          { von: "A", bis: "B", label: "a = 4 cm", gestrichelt: false, schritt: 0 },
          { von: "B", bis: "C", label: "b = 3 cm", gestrichelt: false, schritt: 0 },
          { von: "A", bis: "C", label: "c = ?", gestrichelt: false, schritt: 1 },
        ],
        polygone: [{ ecken: ["A", "B", "C"], gefuellt: true, schritt: 1 }],
        rechte_winkel: [{ scheitel: "B", a: "A", b: "C", schritt: 0 }],
        winkel: [],
        kreise: [],
        massstabsgetreu: false,
        schrittTexte: ["Zwei Seiten stehen im rechten Winkel aufeinander.", "Die längste Seite c liegt gegenüber vom rechten Winkel."],
        frage: { text: "Wie lang ist c?", antwort: "5", toleranz: 0, einheit: "cm", auswahl: [], richtig: 0, erklaerung: "$c^2 = 4^2 + 3^2 = 25$, also $c = 5$ cm." },
      };
    case "diagramm":
      return {
        ...b,
        typ,
        art: "balken",
        titel: "Einwohner:innen (Beispiel)",
        text: "",
        werte: [
          { label: "2000", wert: 8 },
          { label: "2010", wert: 8.4 },
          { label: "2020", wert: 8.9 },
        ],
        einheit: "Mio.",
        werteZeigen: true,
        ereignisse: [],
        schritte: [],
        min: 0,
        max: 10,
        markierungen: [],
        bereiche: [],
        quelle: "",
        frage: { text: "Wie viele Einwohner:innen waren es 2020?", antwort: "8,9", toleranz: 0.1, einheit: "Mio.", auswahl: [], richtig: 0, erklaerung: "" },
      };
    case "simulation":
      return {
        ...b,
        typ,
        titel: "Schiefer Wurf",
        modell: "wurf",
        text: "Verändere den Winkel und beobachte die Wurfweite. Mit „Kurve merken“ kannst du zwei Würfe vergleichen.",
        start: {},
        frage: { frage: "", antwort: 0, toleranz: 0, einheit: "" },
      };
    case "bewegung":
      return {
        ...b,
        typ,
        titel: "Fahrt zur Ampel",
        text: "Das Auto fährt los, fährt gleichmäßig und bremst vor der Ampel. Beobachte, wie s-t- und v-t-Diagramm mitwachsen.",
        ansicht: "spielen",
        koerper: "auto",
        graphen: "sv",
        v0: 0,
        abschnitte: [
          { art: "beschleunigt", dauer: 4, a: 2.5 },
          { art: "gleichfoermig", dauer: 4, a: 0 },
          { art: "bremsen", dauer: 4, a: 2.5 },
          { art: "stillstand", dauer: 2, a: 0 },
        ],
        regler: true,
        frage: { text: "Wie weit ist das Auto insgesamt gefahren?", antwort: "80", toleranz: 2, einheit: "m", auswahl: [], richtig: 0, erklaerung: "Fläche unter dem v-t-Diagramm: 20 m + 40 m + 20 m = 80 m." },
      };
    case "kraefte":
      return {
        ...b,
        typ,
        titel: "Zwei Kräfte an einer Kiste",
        text: "Zieh an den Pfeilspitzen (oder wähle einen Pfeil und nimm die Pfeiltasten). Die resultierende Kraft erscheint sofort.",
        vorlage: "frei",
        masse: 0,
        winkel: 30,
        reibung: 0.3,
        pfeile: [
          { name: "F₁", betrag: 40, richtung: 0, fest: false },
          { name: "F₂", betrag: 30, richtung: 90, fest: false },
        ],
        zerlegung: false,
        frage: { text: "Wie groß ist die resultierende Kraft am Anfang?", antwort: "50", toleranz: 1, einheit: "N", auswahl: [], richtig: 0, erklaerung: "Pythagoras: √(40² + 30²) = 50 N." },
      };
    case "welle":
      return {
        ...b,
        typ,
        titel: "Zwei Wellen überlagern sich",
        text: "Verändere die Phase der zweiten Welle: Wann verstärken sich die Wellen, wann löschen sie sich aus?",
        art: "welle",
        A: 2,
        lambda: 2,
        f: 0.5,
        phase: 0,
        bereich: 6,
        zweite: true,
        A2: 2,
        phase2: 0,
        stehend: false,
        frage: { text: "Bei welcher Phasenverschiebung (0° bis 180°) löschen sich die beiden Wellen ganz aus?", antwort: "180", toleranz: 5, einheit: "°", auswahl: [], richtig: 0, erklaerung: "Gegenphasig (180°): Berg trifft auf Tal." },
      };
    case "molekuel":
      return leererMolekuel(b.id);
    case "reaktionsgleichung":
      return leereReaktion(b.id);
    case "code":
      return leererCode(b.id);
    case "sql":
      return leereSql(b.id);
    case "er":
      return leererEr(b.id);
    case "karte":
      return {
        ...b,
        typ,
        titel: "Landeshauptstädte",
        text: "Wo liegen die Landeshauptstädte? Setz den Pin so genau wie möglich.",
        modus: "pin",
        ausschnitt: "oesterreich",
        orte: [
          { ort: "Wien", lat: 48.21, lon: 16.37, titel: "Bundeshauptstadt", text: "Wien ist Bundesland und Bundeshauptstadt zugleich.", jahr: null },
          { ort: "Graz", lat: 47.07, lon: 15.44, titel: "Landeshauptstadt der Steiermark", text: "Graz ist die zweitgrößte Stadt Österreichs.", jahr: null },
          { ort: "Innsbruck", lat: 47.27, lon: 11.39, titel: "Landeshauptstadt von Tirol", text: "Innsbruck liegt im Inntal.", jahr: null },
        ],
        toleranzKm: toleranzVorschlag("oesterreich"),
        zeitregler: false,
      };
    case "begriffsnetz":
      return {
        ...b,
        typ,
        titel: "Die Zelle",
        text: "Setz die fehlenden Begriffe ein.",
        modus: "begriffe",
        knoten: [{ begriff: "Zelle" }, { begriff: "Zellkern", luecke: true }, { begriff: "Erbinformation" }, { begriff: "Zellmembran", luecke: true }, { begriff: "Stoffaustausch" }],
        kanten: [
          { von: "Zelle", nach: "Zellkern", text: "enthält" },
          { von: "Zellkern", nach: "Erbinformation", text: "speichert" },
          { von: "Zelle", nach: "Zellmembran", text: "ist umgeben von" },
          { von: "Zellmembran", nach: "Stoffaustausch", text: "regelt" },
        ],
        positionen: [],
        ablenker: ["Zellwand"],
      };
    case "bild_antippen":
      return { ...b, typ, titel: "", materialId: materialId ?? 0, alt: "", text: "", stellen: [], modus: "beides", uebung: "antippen" };
    case "bilder_quiz":
      return {
        ...b,
        typ,
        titel: "",
        fragen: [
          {
            frage: "",
            materialId: 0,
            alt: "",
            antworten: [
              { text: "", materialId: 0, alt: "" },
              { text: "", materialId: 0, alt: "" },
            ],
            richtig: 0,
            erklaerung: "",
          },
        ],
      };
  }
}

/** Alle Material-ids, die eine Seite verwendet */
export function verwendeteMaterialien(bloecke: Block[]): number[] {
  const ids = new Set<number>();
  for (const b of bloecke) {
    if ((b.typ === "bild" || b.typ === "video" || b.typ === "video-stelle" || b.typ === "datei" || b.typ === "bild_antippen") && b.materialId) ids.add(b.materialId);
    // Bilder-Quiz: Bild zur Frage und Bild-Antworten
    if (b.typ === "bilder_quiz") for (const f of b.fragen) for (const x of [f, ...f.antworten]) if (x.materialId) ids.add(x.materialId);
  }
  return [...ids];
}

/** Lesbarer Text einer Seite (für den KI-Tutor, die Suche und als Vorlage für KI-Änderungen) */
export function bloeckeZuText(bloecke: Block[]): string {
  const teile: string[] = [];
  for (const b of bloecke) {
    switch (b.typ) {
      case "ueberschrift":
        teile.push(`## ${b.text}`);
        break;
      case "text":
        teile.push(b.md);
        break;
      case "kasten":
        teile.push(`${KASTEN_NAME[b.art]}${b.titel ? `: ${b.titel}` : ""}\n${b.md}`);
        break;
      case "lernkarten":
        teile.push(`Lernkarten${b.titel ? `: ${b.titel}` : ""}\n` + b.karten.map((k) => `- ${k.vorne} → ${k.hinten}`).join("\n"));
        break;
      case "quiz":
        teile.push(
          `Quiz${b.titel ? `: ${b.titel}` : ""}\n` +
            b.fragen
              .map((f, i) => `${i + 1}. ${f.frage}\n${f.antworten.map((a, j) => `   ${j === f.richtig ? "(richtig) " : ""}${a}`).join("\n")}${f.erklaerung ? `\n   Erklärung: ${f.erklaerung}` : ""}`)
              .join("\n"),
        );
        break;
      case "aufgaben":
        teile.push(`Übungen${b.titel ? `: ${b.titel}` : ""}\n` + b.aufgaben.map((a, i) => `${i + 1}. ${a.frage}${a.tipps?.length ? `\n   Tipps: ${a.tipps.join(" / ")}` : ""}\n   Lösung: ${a.loesung}`).join("\n"));
        break;
      case "lueckentext":
        teile.push(`Lückentext${b.titel ? `: ${b.titel}` : ""}\n${b.text.replace(/\[\[([^\]|]*)(\|[^\]]*)?\]\]/g, "$1")}`);
        break;
      case "zuordnen":
        teile.push(`Zuordnen${b.titel ? `: ${b.titel}` : ""}\n` + b.paare.map((x) => `- ${x.links} ↔ ${x.rechts}`).join("\n"));
        break;
      case "reihenfolge":
        teile.push(`Reihenfolge${b.titel ? `: ${b.titel}` : ""}\n` + b.schritte.map((x, i) => `${i + 1}. ${x}`).join("\n"));
        break;
      case "richtigfalsch":
        teile.push(`Richtig oder falsch${b.titel ? `: ${b.titel}` : ""}\n` + b.aussagen.map((x) => `- ${x.aussage} (${x.richtig ? "richtig" : "falsch"})${x.erklaerung ? ` – ${x.erklaerung}` : ""}`).join("\n"));
        break;
      case "rechnen":
        teile.push(`Rechenaufgaben${b.titel ? `: ${b.titel}` : ""}\n` + b.aufgaben.map((x, i) => `${i + 1}. ${x.frage} (Ergebnis: ${x.ergebnis}${x.einheit ? ` ${x.einheit}` : ""})`).join("\n"));
        break;
      case "fehlersuche":
        teile.push(`Fehler finden${b.titel ? `: ${b.titel}` : ""}\n` + b.aufgaben.map((x, i) => `${i + 1}. ${x.angabe}\n${x.schritte.map((s, j) => `   ${j === x.fehler ? "(falsch) " : ""}${s}`).join("\n")}${x.erklaerung ? `\n   ${x.erklaerung}` : ""}`).join("\n"));
        break;
      case "erklaeren":
        teile.push(`In eigenen Worten${b.titel ? `: ${b.titel}` : ""}\n` + b.fragen.map((x, i) => `${i + 1}. ${x.frage}\n   Musterlösung: ${x.muster}`).join("\n"));
        break;
      case "schreiben":
        teile.push(`Schreibaufgabe${b.titel ? `: ${b.titel}` : ""} (${b.sprache || "Deutsch"}, ${b.minWoerter}–${b.maxWoerter} Wörter)\n${b.auftrag}${b.kriterien.length ? `\nKriterien: ${b.kriterien.join(", ")}` : ""}`);
        break;
      case "funktion":
        teile.push(`Funktion${b.titel ? `: ${b.titel}` : ""}: ${b.terme.map((t) => `${t.name || "f"}(x) = ${t.term}`).join("; ")}${b.regler.length ? ` (Schieberegler: ${b.regler.map((r) => `${r.name} von ${r.min} bis ${r.max}`).join(", ")})` : ""}${b.text ? `\n${b.text}` : ""}`);
        break;
      case "rechenweg":
      case "variante":
      case "graph":
      case "waage":
        teile.push(matheText(b));
        break;
      case "geometrie":
        teile.push(geometrieText(b));
        break;
      case "simulation":
        teile.push(simulationText(b));
        break;
      case "bewegung":
      case "kraefte":
      case "welle":
        teile.push(physikText(b));
        break;
      case "molekuel":
        teile.push(molekuelText(b));
        break;
      case "reaktionsgleichung":
        teile.push(reaktionText(b));
        break;
      case "code":
        teile.push(codeText(b));
        break;
      case "sql":
        teile.push(sqlText(b));
        break;
      case "er":
        teile.push(erText(b));
        break;
      case "karte":
        teile.push(karteAlsText(b));
        break;
      case "begriffsnetz":
        teile.push(netzAlsText(b));
        break;
      case "bild_antippen":
        teile.push(bildAntippenText(b));
        break;
      case "bilder_quiz":
        teile.push(bilderQuizText(b));
        break;
      case "vokabeln":
        teile.push(`Vokabeln${b.titel ? `: ${b.titel}` : ""} (${b.links} – ${b.rechts})\n` + b.paare.map((x) => `- ${x.wort} = ${x.bedeutung}`).join("\n"));
        break;
      case "bild":
        if (b.beschriftung) teile.push(`[Bild: ${b.beschriftung}]`);
        break;
      case "video":
        if (b.titel) teile.push(`[Video: ${b.titel}]`);
        break;
      case "video-stelle":
        teile.push(`[Video-Stelle ab ${zeitText(b.start)}: ${b.titel}]`);
        break;
      case "datei":
        if (b.titel) teile.push(`[Datei: ${b.titel}]`);
        break;
      case "link":
        teile.push(`[Link: ${b.titel || b.url}${b.text ? ` – ${b.text}` : ""}]`);
        break;
      default:
        teile.push(faecherBausteinText(b));
    }
  }
  return teile.filter((t) => t.trim()).join("\n\n");
}

/**
 * Etappe 13: Fach-Bausteine als lesbarer Markdown-Text – für den KI-Tutor, die Suche und als Ersatz auf der Lernseite,
 * wenn der Schalter faecher_bausteine aus ist (dann sieht man den Inhalt als Liste statt einer Übung).
 */
export function faecherBausteinText(b: Block): string {
  const kopf = (name: string, titel: string) => `**${name}${titel ? `: ${titel}` : ""}**`;
  const zeilen = (liste: string[]) => liste.filter((x) => x.trim()).join("\n");
  switch (b.typ) {
    case "kette":
      return zeilen([kopf("Ursache und Folge", b.titel), "", ...b.glieder.map((g) => `- ${KETTEN_NAME[g.art]}: ${g.titel}${g.erklaerung.trim() ? ` – ${g.erklaerung.replace(/\s+/g, " ")}` : ""}`)]);
    case "person":
      return zeilen([
        kopf("Person", [b.name, b.zeit && `(${b.zeit})`].filter(Boolean).join(" ")),
        "",
        b.rolle && `- Rolle: ${b.rolle}`,
        b.bekannt && `- Bekannt für: ${b.bekannt.replace(/\s+/g, " ")}`,
        ...b.fakten.map((f) => f && `- ${f}`),
        b.zitat && `- Zitat: „${b.zitat}“${b.zitatQuelle ? ` (${b.zitatQuelle})` : ""}`,
        b.achtung && `- Achtung: ${b.achtung}`,
      ]);
    case "vergleich":
      return zeilen([kopf("Vergleich", b.titel), "", ...b.spalten.flatMap((s) => [`- ${s.titel || "Spalte"}: ${s.punkte.filter((p) => p.trim()).join("; ")}`]), b.fazit && `\nFazit: ${b.fazit}`]);
    case "zeitquiz":
      return zeilen([kopf("Zeitstrahl", b.titel), "", ...b.ereignisse.map((e) => e.text && `- ${e.datum ? `${e.datum}: ` : ""}${e.text}`)]);
    case "memo":
      return zeilen([kopf("Begriffe", b.titel), "", ...b.paare.map((p) => p.begriff && `- ${p.begriff} – ${p.erklaerung}`)]);
    case "quelle":
      return zeilen([
        kopf("Quelle", b.titel),
        "",
        ...b.text.split("\n").map((z) => `> ${z}`),
        b.herkunft && `\n${b.herkunft}`,
        "",
        ...b.fragen.map((f, i) => f.frage && `${i + 1}. ${f.frage.replace(/\s+/g, " ")}${f.muster.trim() ? ` – Musterantwort: ${f.muster.replace(/\s+/g, " ")}` : ""}`),
      ]);
    case "beschriftung":
      return zeilen([kopf("Beschriftung", b.titel), "", ...b.teile.map((t, i) => t.begriff && `${i + 1}. ${t.begriff}${t.hinweis ? ` – ${t.hinweis}` : ""}`)]);
    case "kreislauf":
      return zeilen([kopf(b.kreis ? "Kreislauf" : "Ablauf", b.titel), "", ...b.schritte.map((s, i) => s.titel && `${i + 1}. ${s.titel}${s.text.trim() ? ` – ${s.text.replace(/\s+/g, " ")}` : ""}`), b.kreis ? "(danach beginnt es wieder bei 1)" : ""]);
    case "diagramm":
      return diagrammText(b);
    default:
      return "";
  }
}

/* ------------------------------------------------------------------ */
/* Übungen: gemeinsame Hilfen (Browser und Server)                      */
/* ------------------------------------------------------------------ */

export type LueckenTeil = { art: "text"; text: string } | { art: "luecke"; antworten: string[]; nr: number };

/** „Die [[Mitose|Zellteilung]] …“ → Textstücke und Lücken (jede Lücke mit allen richtigen Antworten) */
export function lueckenTeilen(text: string): LueckenTeil[] {
  const aus: LueckenTeil[] = [];
  let rest = 0;
  let nr = 0;
  for (const m of text.matchAll(/\[\[([^\]]{1,200})\]\]/g)) {
    if (m.index! > rest) aus.push({ art: "text", text: text.slice(rest, m.index) });
    const antworten = m[1].split("|").map((x) => x.trim()).filter(Boolean);
    if (antworten.length) aus.push({ art: "luecke", antworten, nr: nr++ });
    rest = m.index! + m[0].length;
  }
  if (rest < text.length) aus.push({ art: "text", text: text.slice(rest) });
  return aus;
}

/** Für den Vergleich von Antworten: Groß/klein, Leerzeichen und Satzzeichen am Ende egal */
export function antwortNormal(s: string): string {
  return s
    .normalize("NFC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/^[\s"„“'.,;:!?]+|[\s"„“'.,;:!?]+$/g, "")
    .trim();
}

/** Stimmt eine getippte Antwort? Mehrere richtige Bedeutungen dürfen mit Komma, Strichpunkt oder „/“ getrennt sein. */
export function antwortStimmt(eingabe: string, richtig: string | string[]): boolean {
  const e = antwortNormal(eingabe);
  if (!e) return false;
  const liste = (Array.isArray(richtig) ? richtig : [richtig]).flatMap((r) => [r, ...r.split(/[;,/]/)]).map(antwortNormal).filter(Boolean);
  return liste.includes(e);
}

/** Zufallszahlen (0 … 1), immer gleich für denselben Startwert – gleiches Ergebnis am Server und im Browser */
export function zufallsGenerator(startwert: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < startwert.length; i++) h = Math.imul(h ^ startwert.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Mischt eine Liste immer gleich für denselben Startwert */
export function gemischt<T>(liste: T[], startwert: string): T[] {
  const zufall = zufallsGenerator(startwert);
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ------------------------------------------------------------------ */
/* Video-Links (YouTube, Vimeo): werden erst nach einem Klick geladen  */
/* ------------------------------------------------------------------ */

export type VideoLink = { anbieter: "youtube" | "vimeo"; einbettung: string; link: string };

export function videoLinkLesen(url: string): VideoLink | null {
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return null;
  }
  const host = u.hostname.replace(/^www\.|^m\./, "");
  let yt: string | null = null;
  if (host === "youtu.be") yt = u.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (u.pathname === "/watch") yt = u.searchParams.get("v");
    else {
      const m = /^\/(?:embed|shorts|live)\/([^/?#]+)/.exec(u.pathname);
      yt = m ? m[1] : null;
    }
  }
  if (yt && /^[A-Za-z0-9_-]{6,20}$/.test(yt)) {
    return { anbieter: "youtube", einbettung: `https://www.youtube-nocookie.com/embed/${yt}?rel=0`, link: `https://www.youtube.com/watch?v=${yt}` };
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const m = /(?:^|\/)(\d{5,12})(?:$|[/?#])/.exec(u.pathname);
    if (m) return { anbieter: "vimeo", einbettung: `https://player.vimeo.com/video/${m[1]}?dnt=1`, link: `https://vimeo.com/${m[1]}` };
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Andere Links (Webseiten, GoodNotes-Freigaben, GeoGebra …)           */
/* ------------------------------------------------------------------ */

const BEKANNT: [RegExp, string][] = [
  [/(^|\.)goodnotes\.com$/, "GoodNotes"],
  [/(^|\.)geogebra\.org$/, "GeoGebra"],
  [/(^|\.)(docs|drive)\.google\.com$/, "Google Drive"],
  [/(^|\.)(onedrive\.live\.com|1drv\.ms|sharepoint\.com)$/, "OneDrive"],
  [/(^|\.)icloud\.com$/, "iCloud"],
  [/(^|\.)dropbox\.com$/, "Dropbox"],
  [/(^|\.)wikipedia\.org$/, "Wikipedia"],
  [/(^|\.)learningapps\.org$/, "LearningApps"],
  [/(^|\.)padlet\.com$/, "Padlet"],
  [/(^|\.)canva\.com$/, "Canva"],
];

export type WebLink = { url: string; host: string; dienst: string | null };

/** Prüft einen beliebigen Link: nur http(s), keine Zugangsdaten in der Adresse. */
export function webLinkLesen(url: string): WebLink | null {
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (u.username || u.password || !u.hostname.includes(".")) return null;
  const host = u.hostname.replace(/^www\./, "");
  const dienst = BEKANNT.find(([r]) => r.test(host))?.[1] ?? null;
  return { url: u.toString(), host, dienst };
}

/* ------------------------------------------------------------------ */
/* Was die KI zurückgeben darf (Structured Outputs)                    */
/* ------------------------------------------------------------------ */

const kiKarte = z.object({ vorne: z.string(), hinten: z.string() });
const kiFrage = z.object({ frage: z.string(), antworten: z.array(z.string()), richtig: z.number().int(), erklaerung: z.string() });
const kiAufgabe = z.object({ frage: z.string(), loesung: z.string(), tipps: z.array(z.string()) });
const kiPaar = z.object({ links: z.string(), rechts: z.string() });
const kiAussage = z.object({ aussage: z.string(), richtig: z.boolean(), erklaerung: z.string() });
const kiVariable = z.object({ name: z.string(), min: z.number(), max: z.number(), schritt: z.number() });
const kiRechnen = z.object({ frage: z.string(), variablen: z.array(kiVariable), ergebnis: z.string(), einheit: z.string(), stellen: z.number().int(), loesung: z.string(), tipps: z.array(z.string()) });
const kiRegler = z.object({ name: z.string(), min: z.number(), max: z.number(), schritt: z.number(), start: z.number() });
const kiFehler = z.object({ angabe: z.string(), schritte: z.array(z.string()), fehler: z.number().int(), erklaerung: z.string() });
const kiErklaeren = z.object({ frage: z.string(), muster: z.string() });
const kiVokabel = z.object({ wort: z.string(), bedeutung: z.string() });
const kiRechenSchritt = z.object({ rechnung: z.string(), warum: z.string(), ergebnis: z.string() });
// Anschaulich (Paket A1): Frage zur Grafik, Teile der Geometrie-Skizze
const kiBildFrage = z.object({ text: z.string(), antwort: z.string(), toleranz: z.number(), einheit: z.string(), auswahl: z.array(z.string()), richtig: z.number().int(), erklaerung: z.string() });

export const kiBlockSchema = z.discriminatedUnion("typ", [
  z.object({ typ: z.literal("ueberschrift"), text: z.string() }),
  z.object({ typ: z.literal("text"), md: z.string() }),
  z.object({ typ: z.literal("kasten"), art: z.enum(KASTEN_ARTEN), titel: z.string(), md: z.string() }),
  z.object({ typ: z.literal("lernkarten"), titel: z.string(), karten: z.array(kiKarte) }),
  z.object({ typ: z.literal("quiz"), titel: z.string(), fragen: z.array(kiFrage) }),
  z.object({ typ: z.literal("aufgaben"), titel: z.string(), aufgaben: z.array(kiAufgabe) }),
  z.object({ typ: z.literal("lueckentext"), titel: z.string(), text: z.string() }),
  z.object({ typ: z.literal("zuordnen"), titel: z.string(), paare: z.array(kiPaar) }),
  z.object({ typ: z.literal("reihenfolge"), titel: z.string(), schritte: z.array(z.string()) }),
  z.object({ typ: z.literal("richtigfalsch"), titel: z.string(), aussagen: z.array(kiAussage) }),
  z.object({ typ: z.literal("rechnen"), titel: z.string(), aufgaben: z.array(kiRechnen) }),
  z.object({ typ: z.literal("fehlersuche"), titel: z.string(), aufgaben: z.array(kiFehler) }),
  z.object({ typ: z.literal("erklaeren"), titel: z.string(), fragen: z.array(kiErklaeren) }),
  z.object({ typ: z.literal("vokabeln"), titel: z.string(), links: z.string(), rechts: z.string(), paare: z.array(kiVokabel) }),
  z.object({ typ: z.literal("schreiben"), titel: z.string(), auftrag: z.string(), sprache: z.string(), minWoerter: z.number().int(), maxWoerter: z.number().int(), kriterien: z.array(z.string()) }),
  z.object({
    typ: z.literal("funktion"),
    titel: z.string(),
    text: z.string(),
    terme: z.array(z.object({ term: z.string(), name: z.string() })),
    regler: z.array(kiRegler),
    xMin: z.number(),
    xMax: z.number(),
    yMin: z.number(),
    yMax: z.number(),
  }),
  // Etappe 12: Mathe-Bausteine (lib/ki-bau.ts MATHE_BAUSTEINE_TEXT)
  z.object({ typ: z.literal("rechenweg"), titel: z.string(), aufgabe: z.string(), schritte: z.array(kiRechenSchritt) }),
  z.object({
    typ: z.literal("variante"),
    titel: z.string(),
    aufgabe: z.string(),
    variablen: z.array(kiVariable),
    ergebnisse: z.array(z.object({ name: z.string(), formel: z.string() })),
    einheit: z.string(),
    stellen: z.number().int(),
    ganzzahlig: z.boolean(),
    schritte: z.array(z.object({ rechnung: z.string(), warum: z.string() })),
  }),
  z.object({ typ: z.literal("graph"), titel: z.string(), text: z.string(), art: z.enum(["linear", "quadratisch"]), k: z.number(), d: z.number(), a: z.number(), b: z.number(), c: z.number(), xMin: z.number(), xMax: z.number(), yMin: z.number(), yMax: z.number() }),
  z.object({ typ: z.literal("waage"), titel: z.string(), text: z.string(), links: z.string(), rechts: z.string() }),
  // Stelle in einem Video der Lehrkraft (nur mit Transkript im Material); start „12:34“, wird am Server geprüft
  z.object({ typ: z.literal("video-stelle"), materialId: z.number().int(), start: z.string(), titel: z.string() }),
  // einen vorhandenen Block unverändert lassen (Bilder, Videos, Dateien, Links, oder Text, der passt)
  z.object({ typ: z.literal("behalten"), id: z.string() }),
  // Schalter freie_bilder: Bild-Wunsch (Suchbegriff); der Server sucht ein freies Bild und setzt materialId (lib/freie-bilder.ts)
  z.object({ typ: z.literal("bild"), suche: z.string(), beschriftung: z.string() }),
  // Etappe 13: Fach-Bausteine (Geschichte und andere Merk-Fächer, Bio/Chemie)
  z.object({ typ: z.literal("kette"), titel: z.string(), glieder: z.array(z.object({ art: z.enum(KETTEN_ARTEN), titel: z.string(), erklaerung: z.string() })) }),
  z.object({ typ: z.literal("person"), name: z.string(), zeit: z.string(), rolle: z.string(), bekannt: z.string(), fakten: z.array(z.string()), zitat: z.string(), zitatQuelle: z.string(), achtung: z.string() }),
  z.object({ typ: z.literal("vergleich"), titel: z.string(), spalten: z.array(z.object({ titel: z.string(), punkte: z.array(z.string()) })), fazit: z.string() }),
  z.object({ typ: z.literal("zeitquiz"), titel: z.string(), ereignisse: z.array(z.object({ datum: z.string(), text: z.string() })) }),
  z.object({ typ: z.literal("memo"), titel: z.string(), paare: z.array(z.object({ begriff: z.string(), erklaerung: z.string() })) }),
  z.object({ typ: z.literal("quelle"), titel: z.string(), text: z.string(), herkunft: z.string(), fragen: z.array(z.object({ frage: z.string(), muster: z.string() })) }),
  z.object({ typ: z.literal("beschriftung"), titel: z.string(), form: z.enum(SCHEMA_FORMEN), mitte: z.string(), teile: z.array(z.object({ begriff: z.string(), hinweis: z.string() })) }),
  z.object({ typ: z.literal("kreislauf"), titel: z.string(), kreis: z.boolean(), schritte: z.array(z.object({ titel: z.string(), text: z.string() })) }),
  // Anschaulich (Paket A1): Geometrie-Skizze (lib/ki-bau.ts MATHE_BAUSTEINE_TEXT) und Diagramm (FAECHER_BAUSTEINE_TEXT)
  z.object({
    typ: z.literal("geometrie"),
    titel: z.string(),
    notiz: z.string(),
    punkte: z.array(z.object({ name: z.string(), x: z.number(), y: z.number(), zeigen: z.boolean(), schritt: z.number().int() })),
    strecken: z.array(z.object({ von: z.string(), bis: z.string(), label: z.string(), gestrichelt: z.boolean(), schritt: z.number().int() })),
    polygone: z.array(z.object({ ecken: z.array(z.string()), gefuellt: z.boolean(), schritt: z.number().int() })),
    rechte_winkel: z.array(z.object({ scheitel: z.string(), a: z.string(), b: z.string(), schritt: z.number().int() })),
    winkel: z.array(z.object({ scheitel: z.string(), a: z.string(), b: z.string(), label: z.string(), schritt: z.number().int() })),
    kreise: z.array(z.object({ mitte: z.string(), radius: z.number(), label: z.string(), schritt: z.number().int() })),
    massstabsgetreu: z.boolean(),
    schrittTexte: z.array(z.string()),
    frage: kiBildFrage,
  }),
  z.object({
    typ: z.literal("diagramm"),
    art: z.enum(DIAGRAMM_ARTEN),
    titel: z.string(),
    text: z.string(),
    werte: z.array(z.object({ label: z.string(), wert: z.number() })),
    einheit: z.string(),
    werteZeigen: z.boolean(),
    ereignisse: z.array(z.object({ zeit: z.string(), text: z.string() })),
    schritte: z.array(z.string()),
    min: z.number(),
    max: z.number(),
    markierungen: z.array(z.object({ wert: z.number(), label: z.string() })),
    bereiche: z.array(z.object({ von: z.number(), bis: z.number(), von_offen: z.boolean(), bis_offen: z.boolean(), label: z.string() })),
    quelle: z.string(),
    frage: kiBildFrage,
  }),
  // Schalter simulationen (lib/ki-bau.ts SIMULATION_TEXT): festes Modell, Startwerte als Liste, Frage optional (frage leer = keine)
  z.object({
    typ: z.literal("simulation"),
    titel: z.string(),
    modell: z.string(),
    text: z.string(),
    start: z.array(z.object({ name: z.string(), wert: z.number() })),
    frage: z.object({ frage: z.string(), antwort: z.number(), toleranz: z.number(), einheit: z.string() }),
  }),
  // Paket C Physik (lib/ki-bau.ts physikKiText): nur Zahlen und Auswahl – die App rechnet und zeichnet selbst
  z.object({
    typ: z.literal("bewegung"),
    titel: z.string(),
    text: z.string(),
    ansicht: z.enum(["spielen", "deuten"]),
    koerper: z.enum(["auto", "kugel"]),
    graphen: z.enum(BEWEGUNG_GRAPHEN),
    v0: z.number(),
    abschnitte: z.array(z.object({ art: z.enum(ABSCHNITT_ARTEN), dauer: z.number(), a: z.number() })),
    regler: z.boolean(),
    frage: kiBildFrage,
  }),
  z.object({
    typ: z.literal("kraefte"),
    titel: z.string(),
    text: z.string(),
    vorlage: z.enum(KRAEFTE_VORLAGEN),
    masse: z.number(),
    winkel: z.number(),
    reibung: z.number(),
    pfeile: z.array(z.object({ name: z.string(), betrag: z.number(), richtung: z.number(), fest: z.boolean() })),
    zerlegung: z.boolean(),
    frage: kiBildFrage,
  }),
  z.object({
    typ: z.literal("welle"),
    titel: z.string(),
    text: z.string(),
    art: z.enum(WELLE_ARTEN),
    A: z.number(),
    lambda: z.number(),
    f: z.number(),
    phase: z.number(),
    bereich: z.number(),
    zweite: z.boolean(),
    A2: z.number(),
    phase2: z.number(),
    stehend: z.boolean(),
    frage: kiBildFrage,
  }),
  // Schalter molekuel / reaktionsgleichung (lib/ki-bau.ts CHEMIE_TEXT): Prepped prüft Summenformel bzw. Ausgleichbarkeit selbst
  molekuelKiSchema,
  reaktionKiSchema,
  // Schalter code_feld (lib/ki-bau.ts CODE_TEXT): Musterlösung Pflicht, Tests prüft der Browser
  codeKiSchema,
  // Schalter sql_uebung (lib/ki-bau.ts SQL_TEXT): Beispiel-Datenbank und Musterlösung Pflicht
  sqlKiSchema,
  // Schalter er_diagramm (lib/ki-bau.ts ER_TEXT): Entitäten über Namen verbunden, Prepped leitet Modell und SQL ab
  erKiSchema,
  // Schalter karte (lib/ki-bau.ts KARTE_TEXT): Orte mit Koordinaten; jahr 0 = kein Jahr
  z.object({
    typ: z.literal("karte"),
    titel: z.string(),
    text: z.string(),
    modus: z.enum(KARTEN_MODI),
    ausschnitt: z.enum(KARTEN_AUSSCHNITTE),
    orte: z.array(z.object({ ort: z.string(), lat: z.number(), lon: z.number(), titel: z.string(), text: z.string(), jahr: z.number() })),
    toleranzKm: z.number(),
    zeitregler: z.boolean(),
  }),
  // Schalter begriffsnetz (lib/ki-bau.ts BEGRIFFSNETZ_TEXT): Positionen macht der Browser selbst
  z.object({
    typ: z.literal("begriffsnetz"),
    titel: z.string(),
    text: z.string(),
    modus: z.enum(NETZ_MODI),
    knoten: z.array(z.object({ begriff: z.string(), luecke: z.boolean() })),
    kanten: z.array(z.object({ von: z.string(), nach: z.string(), text: z.string(), luecke: z.boolean() })),
    ablenker: z.array(z.string()),
  }),
  // Schalter bild_antippen (+ freie_bilder, lib/ki-bau.ts BILDER_BAUSTEINE_TEXT): Bild-Wunsch + Stellen OHNE Koordinaten
  // (die KI sieht das Bild nicht – die Lehrkraft setzt die Punkte; bis dahin „Erkunden“ mit Liste)
  z.object({ typ: z.literal("bild_antippen"), titel: z.string(), suche: z.string(), alt: z.string(), text: z.string(), stellen: z.array(z.object({ titel: z.string(), text: z.string() })), uebung: z.enum(ANTIPP_UEBUNGEN) }),
  // Schalter bilder_quiz (+ freie_bilder): Bild-Wünsche je Frage/Antwort (suche leer = kein Bild)
  z.object({
    typ: z.literal("bilder_quiz"),
    titel: z.string(),
    fragen: z.array(
      z.object({
        frage: z.string(),
        suche: z.string(),
        alt: z.string(),
        antworten: z.array(z.object({ text: z.string(), suche: z.string(), alt: z.string() })),
        richtig: z.number().int(),
        erklaerung: z.string(),
      }),
    ),
  }),
]);

export const kiSeiteSchema = z.object({
  titel: z.string(),
  beschreibung: z.string(),
  bloecke: z.array(kiBlockSchema),
  /** kurze Notiz an die Lehrkraft: was gemacht wurde, was unsicher ist */
  hinweis: z.string(),
  /** Etappe 10: passende Start-Ansicht der Lernseite (lib/ansichten.ts); fehlt sie, entscheidet der Server */
  ansicht: z.enum(["spickzettel", "kapitel", "zeitstrahl"]).optional(),
});
export type KiSeite = z.infer<typeof kiSeiteSchema>;

/**
 * Antwort der KI prüfen. Ältere Antworten (oder Modelle ohne Structured Outputs) liefern bei Aufgaben/Rechnen
 * eventuell keine „tipps“ – die werden als leere Liste ergänzt statt die ganze Seite zu verwerfen.
 */
export function kiSeiteLesen(roh: unknown) {
  if (roh && typeof roh === "object" && Array.isArray((roh as { bloecke?: unknown }).bloecke)) {
    for (const b of (roh as { bloecke: Record<string, unknown>[] }).bloecke) {
      if ((b?.typ === "aufgaben" || b?.typ === "rechnen") && Array.isArray(b.aufgaben)) {
        for (const a of b.aufgaben as Record<string, unknown>[]) if (a && typeof a === "object" && !Array.isArray(a.tipps)) a.tipps = [];
      }
    }
    // Anschaulich (Paket A1): Grafiken haben viele Felder – fehlende (meist leere Listen) ergänzen; eine Grafik, die
    // trotzdem nicht passt, fällt allein weg, statt die ganze Seite zu verwerfen
    const r = roh as { bloecke: Record<string, unknown>[] };
    r.bloecke = r.bloecke.filter((b) => {
      // Paket C Physik: fehlende Felder aus dem leeren Baustein, kaputte fallen allein weg
      if (typeof b?.typ === "string" && istPhysikTyp(b.typ)) {
        physikErgaenzen(b);
        return kiBlockSchema.safeParse(b).success;
      }
      if (b?.typ !== "geometrie" && b?.typ !== "diagramm") return true;
      grafikErgaenzen(b);
      return kiBlockSchema.safeParse(b).success;
    });
  }
  return kiSeiteSchema.safeParse(roh);
}

/** Fehlende Felder einer Grafik aus der KI mit leeren Werten füllen (auch in den Teilen und der Frage) */
function grafikErgaenzen(b: Record<string, unknown>) {
  const fuellen = (o: Record<string, unknown>, standard: Record<string, unknown>) => {
    for (const [k, v] of Object.entries(standard)) if (o[k] === undefined || o[k] === null) o[k] = structuredClone(v);
  };
  const teile = (feld: string, standard: Record<string, unknown>) => {
    if (Array.isArray(b[feld])) for (const t of b[feld] as unknown[]) if (t && typeof t === "object") fuellen(t as Record<string, unknown>, standard);
  };
  const leer = leererBlock(b.typ as "geometrie" | "diagramm") as Record<string, unknown>;
  const listen = Object.fromEntries(Object.entries(leer).filter(([, v]) => Array.isArray(v)).map(([k]) => [k, []]));
  fuellen(b, { titel: "", ...listen, frage: {} });
  if (b.typ === "geometrie") {
    fuellen(b, { notiz: "", massstabsgetreu: false });
    teile("punkte", { zeigen: true, schritt: 0 });
    teile("strecken", { label: "", gestrichelt: false, schritt: 0 });
    teile("polygone", { gefuellt: true, schritt: 0 });
    teile("rechte_winkel", { schritt: 0 });
    teile("winkel", { label: "", schritt: 0 });
    teile("kreise", { label: "", schritt: 0 });
  } else {
    fuellen(b, { text: "", einheit: "", werteZeigen: true, min: 0, max: 10, quelle: "" });
    teile("markierungen", { label: "" });
    teile("bereiche", { von_offen: false, bis_offen: false, label: "" });
  }
  if (b.frage && typeof b.frage === "object") fuellen(b.frage as Record<string, unknown>, { text: "", antwort: "", toleranz: 0, einheit: "", auswahl: [], richtig: 0, erklaerung: "" });
}

/** Paket C Physik: fehlende Felder eines KI-Bausteins mit den Werten des leeren Bausteins füllen (Listen leer) */
function physikErgaenzen(b: Record<string, unknown>) {
  const leer = leererBlock(b.typ as PhysikTyp) as Record<string, unknown>;
  for (const [k, v] of Object.entries(leer)) {
    if (k === "id") continue;
    if (b[k] === undefined || b[k] === null) b[k] = Array.isArray(v) ? [] : k === "frage" ? {} : structuredClone(v);
  }
  if (b.frage && typeof b.frage === "object") {
    const f = b.frage as Record<string, unknown>;
    for (const [k, v] of Object.entries({ text: "", antwort: "", toleranz: 0, einheit: "", auswahl: [], richtig: 0, erklaerung: "" })) if (f[k] === undefined || f[k] === null) f[k] = structuredClone(v);
  }
  if (b.typ === "kraefte" && Array.isArray(b.pfeile)) for (const p of b.pfeile as Record<string, unknown>[]) if (p && typeof p === "object" && typeof p.fest !== "boolean") p.fest = false;
}

/** Videos, auf die die KI verweisen darf: Material-id → letzte gültige Sekunde (null = Länge unbekannt) */
export type KiVideos = Map<number, number | null>;

/**
 * Macht aus der KI-Antwort echte Blöcke: neue ids, „behalten“ holt den alten Block, ungültige fallen weg.
 * Video-Stellen nur zu Videos aus `videos` (die im Auftrag mit Transkript dabei waren) und innerhalb der Länge.
 */
export function kiBloeckeUebernehmen(ki: KiSeite["bloecke"], alt: Block[], videos: KiVideos = new Map()): Block[] {
  const altNachId = new Map(alt.map((b) => [b.id, b]));
  const aus: Block[] = [];
  const schonDa = new Set<string>();
  for (const k of ki) {
    // Bild-Wünsche (freie_bilder): der Server hat sie vorher aufgelöst (lib/ki-bau.ts bildWuenscheAufloesen) und
    // materialId gesetzt – ohne materialId fallen sie still weg
    if (k.typ === "bild") {
      const materialId = (k as { materialId?: unknown }).materialId;
      if (typeof materialId === "number" && materialId > 0) aus.push({ id: neueId(), typ: "bild", materialId, beschriftung: k.beschriftung.trim().slice(0, 200) });
      continue;
    }
    if (k.typ === "behalten") {
      const b = altNachId.get(k.id);
      if (b && !schonDa.has(b.id)) {
        aus.push(b);
        schonDa.add(b.id);
      }
      continue;
    }
    if (k.typ === "video-stelle") {
      const sek = zeitLesen(k.start);
      const bis = videos.get(k.materialId);
      if (bis === undefined || sek === null || (bis !== null && sek > bis)) continue;
      aus.push({ id: neueId(), typ: "video-stelle", materialId: k.materialId, start: sek, titel: k.titel.trim().slice(0, 200) });
      continue;
    }
    // Bilder-Bausteine: die Bild-Wünsche hat der Server vorher aufgelöst (materialId), sonst Text-Ersatz bzw. weg
    if (k.typ === "bild_antippen") {
      const b = bildAntippenAusKi(k);
      if (b) aus.push(b);
      continue;
    }
    if (k.typ === "bilder_quiz") {
      const b = bilderQuizAusKi(k);
      if (b) aus.push(b);
      continue;
    }
    // Simulation: Startwerte kommen als Liste, gespeichert wird { name: wert }
    if (k.typ === "simulation") {
      const sim = simulationAusKi(k);
      if (sim) aus.push(sim);
      continue;
    }
    // Chemie: Molekül nur, wenn Atome und Summenformel zusammenpassen; Gleichung nur, wenn eindeutig ausgleichbar
    if (k.typ === "molekuel" || k.typ === "reaktionsgleichung") {
      const c = k.typ === "molekuel" ? molekuelAusKi(k, neueId()) : reaktionAusKi(k, neueId());
      if (c) aus.push(c);
      continue;
    }
    // Code: nur mit Musterlösung (lib/code/baustein.ts)
    if (k.typ === "code") {
      const c = codeAusKi(k, neueId());
      if (c) aus.push(c);
      continue;
    }
    // SQL-Übung: nur mit Beispiel-Datenbank und Musterlösung (lib/code/sql-baustein.ts)
    if (k.typ === "sql") {
      const c = sqlAusKi(k, neueId());
      if (c) aus.push(c);
      continue;
    }
    // ER-Diagramm: Beziehungen nur zwischen vorhandenen Entitäten (lib/code/er-baustein.ts)
    if (k.typ === "er") {
      const e = erAusKi(k, neueId());
      if (e) aus.push(e);
      continue;
    }
    const kandidat = { ...k, id: neueId() } as Block;
    if (kandidat.typ === "quiz") {
      kandidat.fragen = kandidat.fragen
        .filter((f) => f.antworten.length >= 2)
        .map((f) => ({ ...f, richtig: Math.min(Math.max(0, f.richtig), f.antworten.length - 1) }));
    }
    const sauber = kiBlockSaeubern(kandidat);
    if (!sauber) continue;
    const g = blockSchema.safeParse(sauber);
    if (g.success) aus.push(g.data);
  }
  return aus;
}

/**
 * Übungen aus der KI prüfen: Was nicht funktioniert (Rechenformel kaputt, Fehler-Schritt außerhalb, Lückentext ohne
 * Lücke …), fliegt raus. Liefert null, wenn vom Block nichts Brauchbares übrig bleibt.
 */
export function kiBlockSaeubern(b: Block): Block | null {
  const tippsSauber = (t?: string[]) => (t ?? []).map((x) => x.trim()).filter(Boolean).slice(0, 3);
  switch (b.typ) {
    case "aufgaben": {
      const aufgaben = b.aufgaben.filter((a) => a.frage.trim()).map((a) => ({ ...a, tipps: tippsSauber(a.tipps) }));
      return aufgaben.length ? { ...b, aufgaben } : null;
    }
    case "schreiben": {
      if (!b.auftrag.trim()) return null;
      const min = Math.max(0, Math.min(2000, Math.round(b.minWoerter) || 0));
      const max = Math.max(min, Math.min(5000, Math.round(b.maxWoerter) || 0));
      const kriterien = b.kriterien.map((k) => k.trim().slice(0, 80)).filter(Boolean).slice(0, 6);
      return { ...b, sprache: b.sprache.trim().slice(0, 40), minWoerter: min, maxWoerter: max || min + 100, kriterien: kriterien.length ? kriterien : [...KRITERIEN_STANDARD] };
    }
    case "funktion": {
      const namen = new Set<string>();
      const regler = b.regler
        .map((r) => ({ ...r, name: r.name.trim().toLowerCase(), schritt: r.schritt > 0 ? r.schritt : 1 }))
        .filter((r) => /^[a-wyz]$/.test(r.name) && r.min < r.max && !namen.has(r.name) && namen.add(r.name))
        .map((r) => ({ ...r, start: Math.min(r.max, Math.max(r.min, r.start)) }))
        .slice(0, 4);
      const terme = b.terme.filter((t) => t.term.trim() && !funktionPruefen(t.term, regler)).slice(0, 3);
      if (!terme.length || !(b.xMin < b.xMax) || !(b.yMin < b.yMax)) return null;
      return { ...b, terme, regler };
    }
    case "rechenweg": {
      const schritte = b.schritte.filter((x) => x.rechnung.trim()).map((x) => ({ ...x, warum: x.warum.trim(), ergebnis: x.ergebnis.trim() }));
      return b.aufgabe.trim() && schritte.length ? { ...b, schritte } : null;
    }
    case "variante": {
      const variablen = b.variablen.map((v) => ({ ...v, name: v.name.trim().toLowerCase(), schritt: v.schritt > 0 ? v.schritt : 1 }));
      const ergebnisse = b.ergebnisse.filter((e) => e.formel.trim() && !rechenaufgabePruefen({ variablen, ergebnis: e.formel })).slice(0, 4);
      if (!b.aufgabe.trim() || !ergebnisse.length) return null;
      return { ...b, variablen, ergebnisse, stellen: Math.min(6, Math.max(0, Math.round(b.stellen))), schritte: b.schritte.filter((x) => x.rechnung.trim()) };
    }
    case "graph": {
      const fenster = b.xMin < b.xMax && b.yMin < b.yMax ? {} : { xMin: -10, xMax: 10, yMin: -10, yMax: 10 };
      const p = (n: number) => Math.min(1000, Math.max(-1000, Number.isFinite(n) ? n : 0));
      return { ...b, ...fenster, k: p(b.k), d: p(b.d), a: p(b.a), b: p(b.b), c: p(b.c) };
    }
    case "waage": {
      const g = gleichungLesen(b.links, b.rechts);
      return g && eindeutigLoesbar(g) ? b : null;
    }
    case "lueckentext":
      return lueckenTeilen(b.text).some((t) => t.art === "luecke") ? b : null;
    case "zuordnen": {
      const paare = b.paare.filter((p) => p.links.trim() && p.rechts.trim());
      return paare.length >= 2 ? { ...b, paare } : null;
    }
    case "reihenfolge": {
      const schritte = b.schritte.filter((x) => x.trim());
      return schritte.length >= 2 ? { ...b, schritte } : null;
    }
    case "richtigfalsch": {
      const aussagen = b.aussagen.filter((a) => a.aussage.trim());
      return aussagen.length ? { ...b, aussagen } : null;
    }
    case "rechnen": {
      const aufgaben = b.aufgaben
        .map((a) => ({ ...a, tipps: tippsSauber(a.tipps), stellen: Math.min(6, Math.max(0, Math.round(a.stellen))), variablen: a.variablen.map((v) => ({ ...v, name: v.name.trim().toLowerCase(), schritt: v.schritt > 0 ? v.schritt : 1 })) }))
        .filter((a) => a.frage.trim() && a.ergebnis.trim() && !rechenaufgabePruefen(a));
      return aufgaben.length ? { ...b, aufgaben } : null;
    }
    case "fehlersuche": {
      const aufgaben = b.aufgaben.filter((a) => a.schritte.filter((x) => x.trim()).length >= 2 && a.fehler >= 0 && a.fehler < a.schritte.length);
      return aufgaben.length ? { ...b, aufgaben } : null;
    }
    case "erklaeren": {
      const fragen = b.fragen.filter((f) => f.frage.trim() && f.muster.trim());
      return fragen.length ? { ...b, fragen } : null;
    }
    case "vokabeln": {
      const paare = b.paare.filter((p) => p.wort.trim() && p.bedeutung.trim());
      return paare.length ? { ...b, paare } : null;
    }
    // Etappe 13: Fach-Bausteine
    case "kette": {
      const glieder = b.glieder.filter((g) => g.titel.trim()).slice(0, 20);
      return glieder.length >= 2 ? { ...b, glieder } : null;
    }
    case "person": {
      if (!b.name.trim()) return null;
      return { ...b, fakten: b.fakten.map((f) => f.trim()).filter(Boolean).slice(0, 6) };
    }
    case "vergleich": {
      const spalten = b.spalten.map((s) => ({ ...s, punkte: s.punkte.map((p) => p.trim()).filter(Boolean).slice(0, 12) })).filter((s) => s.titel.trim() && s.punkte.length).slice(0, 3);
      return spalten.length >= 2 ? { ...b, spalten } : null;
    }
    case "zeitquiz": {
      const ereignisse = b.ereignisse.filter((e) => e.text.trim()).slice(0, 20);
      return ereignisse.length >= 3 ? { ...b, ereignisse } : null;
    }
    case "memo": {
      const paare = b.paare.filter((p) => p.begriff.trim() && p.erklaerung.trim()).slice(0, 16);
      return paare.length >= 2 ? { ...b, paare } : null;
    }
    case "quelle": {
      const fragen = b.fragen.filter((f) => f.frage.trim()).slice(0, 10);
      return b.text.trim() ? { ...b, fragen } : null;
    }
    case "beschriftung": {
      const teile = b.teile.filter((t) => t.begriff.trim()).slice(0, 16);
      return teile.length >= 2 ? { ...b, teile } : null;
    }
    case "kreislauf": {
      const schritte = b.schritte.filter((s) => s.titel.trim()).slice(0, 12);
      return schritte.length >= 2 ? { ...b, schritte } : null;
    }
    // Anschaulich (Paket A1): nur, was der Browser auch zeichnen kann
    case "geometrie":
      return geometrieSaeubern(b);
    case "diagramm":
      return diagrammSaeubern(b);
    case "simulation":
      return simulationSaeubern(b);
    case "bewegung":
    case "kraefte":
    case "welle":
      return physikSaeubern(b);
    case "molekuel":
      return molekuelSaeubern(b);
    case "reaktionsgleichung":
      return reaktionSaeubern(b);
    case "code":
      return codeSaeubern(b);
    case "sql":
      return sqlSaeubern(b);
    case "er":
      return erSaeubern(b);
    case "karte":
      return karteSaeubern(b);
    case "begriffsnetz":
      return begriffsnetzSaeubern(b);
    case "bild_antippen":
      return bildAntippenSaeubern(b);
    case "bilder_quiz":
      return bilderQuizSaeubern(b);
    default:
      return b;
  }
}

/** Übungsarten, die als Ganzes geübt werden (eine Lücke allein ergibt keinen Sinn) */
const GANZ: BlockTyp[] = ["lueckentext", "zuordnen", "reihenfolge"];

/** Baustein-Typen, deren Ergebnisse ausgewertet werden (für Fehlerheft und Übungssets) */
export const UEBUNGS_TYPEN: BlockTyp[] = ["quiz", "lueckentext", "zuordnen", "reihenfolge", "richtigfalsch", "rechnen", "fehlersuche", "erklaeren", "vokabeln", "aufgaben"];

/**
 * Eine einzelne Aufgabe als eigener Baustein (fürs Fehlerheft): bei Quiz die eine Frage, bei Vokabeln das eine Wort …
 * Die Nummer zählt wie in der Anzeige (leere Einträge übersprungen). ganz = der Block wird als Ganzes geübt.
 */
export function einzelBlock(b: Block, nr: number): { block: Block; ganz: boolean } | null {
  if (GANZ.includes(b.typ)) return { block: b, ganz: true };
  const id = `${b.id}-${nr}`;
  switch (b.typ) {
    case "quiz": {
      const f = b.fragen.filter((x) => x.frage.trim() && x.antworten.length >= 2)[nr];
      return f ? { block: { ...b, id, titel: "", fragen: [f] }, ganz: false } : null;
    }
    case "richtigfalsch": {
      const a = b.aussagen.filter((x) => x.aussage.trim())[nr];
      return a ? { block: { ...b, id, titel: "", aussagen: [a] }, ganz: false } : null;
    }
    case "rechnen":
      return b.aufgaben[nr] ? { block: { ...b, id, titel: "", aufgaben: [b.aufgaben[nr]] }, ganz: false } : null;
    case "aufgaben":
      return b.aufgaben[nr] ? { block: { ...b, id, titel: "", aufgaben: [b.aufgaben[nr]] }, ganz: false } : null;
    case "fehlersuche":
      return b.aufgaben[nr] ? { block: { ...b, id, titel: "", aufgaben: [b.aufgaben[nr]] }, ganz: false } : null;
    case "erklaeren":
      return b.fragen[nr] ? { block: { ...b, id, titel: "", fragen: [b.fragen[nr]] }, ganz: false } : null;
    case "vokabeln": {
      const p = b.paare.filter((x) => x.wort.trim() && x.bedeutung.trim())[nr];
      return p ? { block: { ...b, id, titel: "", paare: [p] }, ganz: false } : null;
    }
    // Anschaulich (Paket A1): eine Frage pro Grafik – die Grafik kommt als Ganzes ins Fehlerheft
    case "geometrie":
    case "diagramm": {
      const art = bildFrageArt(b.frage);
      return art === "auswahl" || art === "eingabe" ? { block: b, ganz: true } : null;
    }
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Etappe 12: Mathe-Bausteine als Text (für den Tutor, die Suche – und ohne Schalter) */
/* ------------------------------------------------------------------ */

type MatheBlock = Extract<Block, { typ: "rechenweg" | "variante" | "graph" | "waage" }>;

/** Lesbarer Text eines Mathe-Bausteins: Aufgabe und Lösung (bei Varianten mit den Zahlen der ersten Variante) */
export function matheText(b: MatheBlock): string {
  const t = (name: string) => `${name}${b.titel ? `: ${b.titel}` : ""}`;
  switch (b.typ) {
    case "rechenweg":
      return `${t("Rechenweg")}\n${b.aufgabe}\n${b.schritte.map((x, i) => `${i + 1}. ${x.rechnung}${x.warum ? ` (${x.warum})` : ""}`).join("\n")}`;
    case "variante":
      return `${t("Aufgabe mit neuen Zahlen")}\n${b.aufgabe}\nLösung: ${b.ergebnisse.map((e) => `${e.name || "Ergebnis"} = ${e.formel}`).join(", ")}${b.einheit ? ` ${b.einheit}` : ""}`;
    case "graph":
      return `${t("Funktionsgraph")}: ${b.art === "linear" ? `f(x) = k·x + d mit k = ${b.k}, d = ${b.d}` : `f(x) = a·x² + b·x + c mit a = ${b.a}, b = ${b.b}, c = ${b.c}`} (Schieberegler)${b.text ? `\n${b.text}` : ""}`;
    case "waage":
      return `${t("Gleichung umformen")}: ${b.links} = ${b.rechts}${b.text ? `\n${b.text}` : ""}`;
  }
}

/* ------------------------------------------------------------------ */
/* Anschaulich (Paket A1): Geometrie-Skizze und Diagramm                */
/* ------------------------------------------------------------------ */

export type GeometrieBlock = Extract<Block, { typ: "geometrie" }>;
export type DiagrammBlock = Extract<Block, { typ: "diagramm" }>;

const stufeSauber = (n: number) => Math.min(MAX_SCHRITT, Math.max(0, Math.round(Number.isFinite(n) ? n : 0)));
const nameSauber = (n: string) => n.trim();

/**
 * Baustein → Zeichnung nach dem strengen Schema des Tutors (lib/zeichnung-schema.ts). Unfertige Teile (leere Namen,
 * Vielecke mit weniger als 3 Ecken, Kreise ohne Radius) fallen vorher weg; bleibt etwas Ungültiges übrig (z. B. eine
 * Strecke zu einem Punkt, den es nicht gibt), steht der Grund im Fehler.
 */
export function geometrieAusBlock(b: GeometrieBlock) {
  const ecken = (l: string[]) => l.map(nameSauber).filter(Boolean);
  return geometrieZeichnung.safeParse({
    typ: "geometrie",
    titel: b.titel,
    notiz: b.notiz,
    punkte: b.punkte.filter((p) => nameSauber(p.name)).map((p) => ({ ...p, name: nameSauber(p.name), schritt: stufeSauber(p.schritt) })),
    strecken: b.strecken.filter((x) => nameSauber(x.von) && nameSauber(x.bis)).map((x) => ({ ...x, von: nameSauber(x.von), bis: nameSauber(x.bis), schritt: stufeSauber(x.schritt) })),
    polygone: b.polygone.filter((x) => ecken(x.ecken).length >= 3).map((x) => ({ ...x, ecken: ecken(x.ecken), schritt: stufeSauber(x.schritt) })),
    rechte_winkel: b.rechte_winkel.filter((x) => nameSauber(x.scheitel) && nameSauber(x.a) && nameSauber(x.b)).map((x) => ({ scheitel: nameSauber(x.scheitel), a: nameSauber(x.a), b: nameSauber(x.b), schritt: stufeSauber(x.schritt) })),
    winkel: b.winkel.filter((x) => nameSauber(x.scheitel) && nameSauber(x.a) && nameSauber(x.b)).map((x) => ({ ...x, scheitel: nameSauber(x.scheitel), a: nameSauber(x.a), b: nameSauber(x.b), schritt: stufeSauber(x.schritt) })),
    kreise: b.kreise.filter((x) => nameSauber(x.mitte) && x.radius > 0).map((x) => ({ ...x, mitte: nameSauber(x.mitte), schritt: stufeSauber(x.schritt) })),
    massstabsgetreu: b.massstabsgetreu,
  });
}

/** Baustein → Diagramm nach dem strengen Schema des Tutors (leere Einträge fallen vorher weg) */
export function diagrammAusBlock(b: DiagrammBlock) {
  return diagrammZeichnung.safeParse({
    typ: "diagramm",
    art: b.art,
    titel: b.titel,
    werte: b.werte.filter((w) => w.label.trim()),
    einheit: b.einheit,
    ereignisse: b.ereignisse.filter((e) => e.text.trim()),
    schritte: b.schritte.filter((x) => x.trim()),
    min: b.min,
    max: b.max,
    markierungen: b.markierungen,
    bereiche: b.bereiche,
  });
}

/** Höchste Stufe des Schritt-für-Schritt-Aufbaus (0 = alles auf einmal) */
export function geometrieStufen(b: GeometrieBlock): number {
  return Math.max(0, ...[...b.punkte, ...b.strecken, ...b.polygone, ...b.rechte_winkel, ...b.winkel, ...b.kreise].map((x) => stufeSauber(x.schritt)));
}

/** Welche Art Frage: keine, Auswahl, Eingabe oder offene Leitfrage */
export function bildFrageArt(f: BildFrage): "auswahl" | "eingabe" | "offen" | null {
  if (!f.text.trim()) return null;
  if (f.auswahl.filter((a) => a.trim()).length >= 2) return "auswahl";
  if (f.antwort.trim()) return "eingabe";
  return "offen";
}

/** Zahl aus einer Antwort: Einheit, „°“, „%“ und Leerzeichen dürfen dabei sein („35°“, „8,9 Mio.“, „1/4“) */
function antwortZahl(text: string, einheit: string): number | null {
  let t = text.trim();
  const e = einheit.trim();
  if (e && t.toLowerCase().endsWith(e.toLowerCase())) t = t.slice(0, -e.length);
  t = t.replace(/[°%\s]/g, "").replace(/[−–]/g, "-");
  return eingabeLesen(t);
}

/** Stimmt die Eingabe? Zahlen innerhalb der Toleranz (gerundet verglichen), sonst wie bei Lücken (Groß/klein egal) */
export function bildAntwortStimmt(f: BildFrage, eingabe: string): boolean {
  const richtig = antwortZahl(f.antwort, f.einheit);
  if (richtig === null) return antwortStimmt(eingabe, f.antwort);
  const e = antwortZahl(eingabe, f.einheit);
  return e !== null && Math.abs(e - richtig) <= Math.max(f.toleranz, Math.abs(richtig) * 1e-9) + 1e-9;
}

/** Die richtige Antwort als Text („5 cm“, „B: 2020“) */
export function bildLoesung(f: BildFrage): string {
  if (bildFrageArt(f) === "auswahl") return f.auswahl[f.richtig] ?? "";
  const zahl = antwortZahl(f.antwort, f.einheit);
  const wert = zahl === null ? f.antwort.trim() : zahlText(zahl, 6);
  return `${wert}${f.einheit.trim() && !f.antwort.trim().endsWith(f.einheit.trim()) ? ` ${f.einheit.trim()}` : ""}${f.toleranz > 0 && zahl !== null ? ` (± ${zahlText(f.toleranz, 6)})` : ""}`;
}

/** Frage aus der KI säubern: leere Antworten weg, Index in den Grenzen; keine Auswahl unter zwei Antworten */
function bildFrageSaeubern(f: BildFrage): BildFrage {
  const auswahl = f.auswahl.map((a) => a.trim()).filter(Boolean).slice(0, 6);
  const mitAuswahl = auswahl.length >= 2;
  return {
    text: f.text.trim(),
    antwort: f.antwort.trim().slice(0, 200),
    toleranz: Math.min(10_000, Math.max(0, Number.isFinite(f.toleranz) ? f.toleranz : 0)),
    einheit: f.einheit.trim().slice(0, 20),
    auswahl: mitAuswahl ? auswahl : [],
    richtig: mitAuswahl ? Math.min(auswahl.length - 1, Math.max(0, Math.round(f.richtig) || 0)) : 0,
    erklaerung: f.erklaerung.trim(),
  };
}

/** Frage als Text (für Tutor, Suche und den Text ohne Schalter) */
function bildFrageText(f: BildFrage): string[] {
  const art = bildFrageArt(f);
  if (!art) return [];
  const zeilen = [`Frage: ${f.text.replace(/\s+/g, " ")}`];
  if (art === "auswahl") zeilen.push(...f.auswahl.filter((a) => a.trim()).map((a) => `- ${a}`));
  if (art !== "offen") zeilen.push(`Lösung: ${bildLoesung(f)}`);
  if (f.erklaerung.trim()) zeilen.push(f.erklaerung.replace(/\s+/g, " "));
  return zeilen;
}

/** Geometrie-Skizze als lesbarer Text (für den Tutor, die Suche und als Ersatz ohne Schalter) */
export function geometrieText(b: GeometrieBlock): string {
  const n = (x: number) => zahlText(x, 3);
  const zeilen = [
    `**Geometrie-Skizze${b.titel ? `: ${b.titel}` : ""}**`,
    b.notiz.trim(),
    "",
    b.punkte.filter((p) => p.name.trim() && p.zeigen).length ? `- Punkte: ${b.punkte.filter((p) => p.name.trim() && p.zeigen).map((p) => `${p.name}(${n(p.x)}|${n(p.y)})`).join(", ")}` : "",
    ...b.polygone.filter((p) => p.ecken.filter(Boolean).length >= 3).map((p) => `- Vieleck ${p.ecken.filter(Boolean).join("")}`),
    ...b.strecken.filter((x) => x.von.trim() && x.bis.trim()).map((x) => `- Strecke ${x.von}${x.bis}${x.label.trim() ? `: ${x.label}` : ""}`),
    ...b.rechte_winkel.filter((x) => x.scheitel.trim()).map((x) => `- rechter Winkel bei ${x.scheitel}`),
    ...b.winkel.filter((x) => x.scheitel.trim()).map((x) => `- Winkel bei ${x.scheitel}${x.label.trim() ? `: ${x.label}` : ""}`),
    ...b.kreise.filter((x) => x.mitte.trim() && x.radius > 0).map((x) => `- Kreis um ${x.mitte} mit r = ${n(x.radius)}${x.label.trim() ? `: ${x.label}` : ""}`),
    ...(b.schrittTexte.some((t) => t.trim()) ? ["", ...b.schrittTexte.filter((t) => t.trim()).map((t, i) => `${i + 1}. ${t.replace(/\s+/g, " ")}`)] : []),
    ...(bildFrageArt(b.frage) ? ["", ...bildFrageText(b.frage)] : []),
  ];
  return zeilen.filter((z, i) => z.trim() || (i > 0 && zeilen[i - 1].trim())).join("\n").trim();
}

const DIAGRAMM_NAME: Record<(typeof DIAGRAMM_ARTEN)[number], string> = { balken: "Balkendiagramm", kreis: "Kreisdiagramm", zeitstrahl: "Zeitstrahl", ablauf: "Ablauf", zahlenstrahl: "Zahlenstrahl" };

/** Diagramm als lesbarer Text (für den Tutor, die Suche und als Ersatz ohne Schalter) */
export function diagrammText(b: DiagrammBlock): string {
  const n = (x: number) => zahlText(x, 3);
  const e = b.einheit.trim() ? ` ${b.einheit.trim()}` : "";
  let inhalt: string[] = [];
  if (b.art === "balken" || b.art === "kreis") {
    const werte = b.werte.filter((w) => w.label.trim());
    const summe = werte.reduce((s, w) => s + w.wert, 0);
    inhalt = werte.map((w) => `- ${w.label}: ${n(w.wert)}${e}${b.art === "kreis" && summe > 0 ? ` (${zahlText((w.wert / summe) * 100, 1)} %)` : ""}`);
  } else if (b.art === "zeitstrahl") inhalt = b.ereignisse.filter((x) => x.text.trim()).map((x) => `- ${x.zeit ? `${x.zeit}: ` : ""}${x.text}`);
  else if (b.art === "ablauf") inhalt = b.schritte.filter((x) => x.trim()).map((x, i) => `${i + 1}. ${x}`);
  else
    inhalt = [
      `- von ${n(b.min)} bis ${n(b.max)}`,
      ...b.markierungen.map((m) => `- Punkt bei ${n(m.wert)}${m.label.trim() ? `: ${m.label}` : ""}`),
      ...b.bereiche.map((x) => `- Bereich ${x.von_offen ? "(" : "["}${n(x.von)}; ${n(x.bis)}${x.bis_offen ? ")" : "]"}${x.label.trim() ? `: ${x.label}` : ""}`),
    ];
  const zeilen = [`**${DIAGRAMM_NAME[b.art]}${b.titel ? `: ${b.titel}` : ""}**`, b.text.trim(), "", ...inhalt, b.quelle.trim() ? `\nQuelle: ${b.quelle.trim()}` : "", ...(bildFrageArt(b.frage) ? ["", ...bildFrageText(b.frage)] : [])];
  return zeilen.filter((z, i) => z.trim() || (i > 0 && zeilen[i - 1].trim())).join("\n").trim();
}

/** KI: Geometrie-Skizze säubern – nur, was das strenge Schema des Tutors besteht; Texte gekürzt wie dort */
function geometrieSaeubern(b: GeometrieBlock): GeometrieBlock | null {
  const g = geometrieAusBlock(b);
  if (!g.success) return null;
  const z = g.data;
  return {
    ...b,
    titel: z.titel,
    notiz: z.notiz,
    punkte: z.punkte,
    strecken: z.strecken,
    polygone: z.polygone,
    rechte_winkel: z.rechte_winkel,
    winkel: z.winkel,
    kreise: z.kreise,
    schrittTexte: b.schrittTexte.map((t) => t.trim()).slice(0, MAX_SCHRITT + 1),
    frage: bildFrageSaeubern(b.frage),
  };
}

/** KI: Diagramm säubern – nur, was das strenge Schema des Tutors besteht */
function diagrammSaeubern(b: DiagrammBlock): DiagrammBlock | null {
  const g = diagrammAusBlock(b);
  if (!g.success) return null;
  const d = g.data;
  return {
    ...b,
    titel: d.titel,
    werte: d.werte,
    einheit: d.einheit,
    ereignisse: d.ereignisse,
    schritte: d.schritte,
    min: d.min ?? 0,
    max: d.max ?? 10,
    markierungen: d.markierungen,
    bereiche: d.bereiche,
    quelle: b.quelle.trim().slice(0, 300),
    frage: bildFrageSaeubern(b.frage),
  };
}

/* ------------------------------------------------------------------ */
/* Simulationen (Schalter simulationen, lib/simulationen.ts)            */
/* ------------------------------------------------------------------ */

export type SimulationBlock = Extract<Block, { typ: "simulation" }>;

/** Hat die Simulation eine Ablese-Frage? */
export function simulationFrage(b: SimulationBlock) {
  return b.frage && b.frage.frage.trim() ? b.frage : null;
}

/** Nur bekannte Modelle; Startwerte auf die Regler gebracht (unbekannte Namen fallen weg), leere Frage weg */
export function simulationSaeubern(b: SimulationBlock): SimulationBlock | null {
  const m = simModell(b.modell.trim());
  if (!m) return null;
  const f = b.frage;
  const frage = f && f.frage.trim() && Number.isFinite(f.antwort) ? { frage: f.frage.trim(), antwort: f.antwort, toleranz: Math.max(0, Number.isFinite(f.toleranz) ? f.toleranz : 0), einheit: f.einheit.trim().slice(0, 20) } : undefined;
  const start = Object.fromEntries(Object.entries(simStartwerte(m, b.start ?? {})).filter(([k]) => b.start && k in b.start));
  return { ...b, modell: m.id, titel: b.titel.trim().slice(0, 300), start, ...(frage ? { frage } : { frage: undefined }) };
}

/** KI-Baustein → gespeicherter Baustein (Startwerte als Objekt); null bei unbekanntem Modell */
function simulationAusKi(k: Extract<KiSeite["bloecke"][number], { typ: "simulation" }>): SimulationBlock | null {
  const start: Record<string, number> = {};
  for (const s of k.start ?? []) if (typeof s?.name === "string" && Number.isFinite(s.wert)) start[s.name.trim()] = s.wert;
  const roh: SimulationBlock = { id: neueId(), typ: "simulation", titel: k.titel, modell: k.modell, text: k.text, start, frage: k.frage };
  const sauber = simulationSaeubern(roh);
  if (!sauber) return null;
  const g = blockSchema.safeParse(JSON.parse(JSON.stringify(sauber)));
  return g.success ? (g.data as SimulationBlock) : null;
}

/** Simulation als lesbarer Text (für Tutor, Suche und als Ersatz ohne Schalter): Modell, Startwerte, Kennwerte, Frage */
export function simulationText(b: SimulationBlock): string {
  const m = simModell(b.modell);
  if (!m) return b.titel ? `**${b.titel}**` : "";
  const w = simStartwerte(m, b.start);
  const e = m.rechnen(w);
  const mitEinheit = (wert: string, einheit: string) => (einheit ? (einheit === "°" ? `${wert}°` : `${wert} ${einheit}`) : wert);
  const f = simulationFrage(b);
  const zeilen = [
    `**Simulation: ${b.titel.trim() || m.name}**${b.titel.trim() && b.titel.trim() !== m.name ? ` (${m.name})` : ""}`,
    "",
    b.text.trim() || m.kurz,
    "",
    `- Werte: ${m.parameter.map((q) => `${q.zeichen} = ${mitEinheit(parameterText(q, w[q.name]), q.einheit)}`).join(", ")}`,
    `- Ergebnis: ${e.kennwerte.map((k) => `${k.name} = ${kennwertText(k)}`).join(", ")}`,
    ...(f ? ["", `Frage: ${f.frage.replace(/\s+/g, " ")}`, `Lösung: ${simLoesungText(f)}`] : []),
  ];
  return zeilen.join("\n").trim();
}

/** Alle Modell-Namen (für die KI-Beschreibung) */
export const SIMULATION_MODELLE = SIM_MODELL_IDS;

/* ------------------------------------------------------------------ */
/* Paket C Physik (Schalter bewegung, kraefte, welle; lib/physik.ts)   */
/* ------------------------------------------------------------------ */

export type BewegungBlock = Extract<Block, { typ: "bewegung" }>;
export type KraefteBlock = Extract<Block, { typ: "kraefte" }>;
export type WelleBlock = Extract<Block, { typ: "welle" }>;
export type PhysikBlock = BewegungBlock | KraefteBlock | WelleBlock;

/** Werte auf die Grenzen bringen (KI-Seitenbau); null, wenn nichts Zeichenbares übrig bleibt */
export function physikSaeubern(b: PhysikBlock): PhysikBlock | null {
  const frage = bildFrageSaeubern(b.frage);
  const titel = b.titel.trim().slice(0, 300);
  switch (b.typ) {
    case "bewegung": {
      const abschnitte = abschnitteSauber(b.abschnitte);
      if (!abschnitte.length) return null;
      return { ...b, titel, frage, v0: begrenzt(b.v0, BEWEGUNG.v0.min, BEWEGUNG.v0.max, 0), abschnitte };
    }
    case "kraefte": {
      const pfeile = pfeileSauber(b.pfeile);
      const masse = begrenzt(b.masse, KRAEFTE.masse.min, KRAEFTE.masse.max, 0);
      if (!pfeile.length && !(masse > 0)) return null;
      return { ...b, titel, frage, pfeile, masse, winkel: begrenzt(b.winkel, KRAEFTE.winkel.min, KRAEFTE.winkel.max, 30), reibung: begrenzt(b.reibung, KRAEFTE.reibung.min, KRAEFTE.reibung.max, 0) };
    }
    case "welle": {
      const w = welleWerteSauber(b);
      return { ...b, ...w, titel, frage, bereich: begrenzt(b.bereich, WELLE.bereich.min, WELLE.bereich.max, 6), stehend: b.art === "welle" && b.zweite && b.stehend };
    }
  }
}

/** Physik-Baustein als lesbarer Text (für Tutor, Suche und als Ersatz ohne Schalter) – mit allen Werten und der Frage */
export function physikText(b: PhysikBlock): string {
  const frage = bildFrageArt(b.frage) ? ["", ...bildFrageText(b.frage)] : [];
  const kopf = (name: string) => `**${name}${b.titel.trim() ? `: ${b.titel.trim()}` : ""}**`;
  const zeilen: string[] = [];
  switch (b.typ) {
    case "bewegung": {
      const st = bewegungStuecke(b.v0, b.abschnitte);
      const k = bewegungKennwerte(st);
      const abschnitte = abschnitteSauber(b.abschnitte);
      let t = 0;
      zeilen.push(kopf(b.ansicht === "deuten" ? "Bewegungsdiagramm" : "Bewegung"), b.text.trim(), "", `- Start: v₀ = ${wertText(begrenzt(b.v0, BEWEGUNG.v0.min, BEWEGUNG.v0.max, 0), "m/s")}`);
      abschnitte.forEach((x, i) => {
        const ende = bewegungZustand(st, t + x.dauer);
        const a = x.art === "beschleunigt" ? `, a = ${wertText(x.a, "m/s²")}` : x.art === "bremsen" ? `, a = ${wertText(-Math.abs(x.a), "m/s²")}` : "";
        zeilen.push(`- Abschnitt ${i + 1}: ${ABSCHNITT_NAME[x.art]} von ${wertText(t, "s")} bis ${wertText(t + x.dauer, "s")}${a} → danach s = ${wertText(ende.s, "m", 1)}, v = ${wertText(ende.v, "m/s", 1)}`);
        t += x.dauer;
      });
      zeilen.push(`- Ergebnis: Gesamtweg = ${wertText(k.weg, "m", 1)}, Gesamtzeit = ${wertText(k.dauer, "s")}, höchste Geschwindigkeit = ${wertText(k.vMax, "m/s", 1)} (${wertText(k.vMax * 3.6, "km/h", 1)})`);
      break;
    }
    case "kraefte": {
      const e = kraefteRechnen(b);
      const name = { gewicht: "Gewichtskraft", normal: "Normalkraft", reibung: "Reibungskraft", eigen: "Kraft" } as const;
      const vorlage = b.vorlage === "ebene" ? `schiefe Ebene mit ${wertText(begrenzt(b.winkel, KRAEFTE.winkel.min, KRAEFTE.winkel.max, 30), "°")}` : KRAEFTE_VORLAGE_NAME[b.vorlage];
      zeilen.push(kopf("Kräfte"), b.text.trim(), "", `- Vorlage: ${vorlage}${gewicht(b.masse) > 0 ? `, Masse m = ${wertText(b.masse, "kg")} (g = 9,81 m/s²)` : ""}${(b.vorlage === "ebene" || b.vorlage === "tisch") && b.reibung > 0 ? `, Reibungszahl μ = ${wertText(b.reibung, "", 2)}` : ""} – Richtungen: 0° = nach rechts, 90° = nach oben`);
      for (const f of e.kraefte) zeilen.push(`- ${name[f.art]} ${f.name} = ${wertText(f.betrag, "N", 1)}, Richtung ${wertText(f.richtung, "°", 0)}`);
      if (e.ebene && e.ebene.winkel > 0) zeilen.push(`- Gewicht zerlegt: Hangabtrieb ${wertText(e.ebene.hangabtrieb, "N", 1)}, Normalanteil ${wertText(e.ebene.normalanteil, "N", 1)}`);
      zeilen.push(e.gleichgewicht ? "- Ergebnis: Kräftegleichgewicht (resultierende Kraft 0 N)" : `- Ergebnis: resultierende Kraft = ${wertText(e.res.betrag, "N", 1)}, Richtung ${wertText(e.res.richtung, "°", 0)}`);
      break;
    }
    case "welle": {
      const w = welleWerteSauber(b);
      const k = welleKennwerte(w);
      const welle = b.art === "welle";
      zeilen.push(
        kopf(welle ? "Welle" : "Schwingung"),
        b.text.trim(),
        "",
        `- ${welle ? "y = A·sin(2π·(x/λ − f·t) + φ)" : "y = A·sin(2π·f·t + φ)"} mit A = ${wertText(w.A, "cm")}${welle ? `, λ = ${wertText(w.lambda, "m")}` : ""}, f = ${wertText(w.f, "Hz")}, φ = ${wertText(w.phase, "°")}`,
        `- Periodendauer T = ${wertText(k.T, "s")}${welle ? `, Ausbreitungsgeschwindigkeit c = λ·f = ${wertText(k.c, "m/s")}` : ""}`,
      );
      if (b.zweite) {
        const u = ueberlagerung(w);
        const stehend = welle && b.stehend;
        zeilen.push(`- zweite ${welle ? "Welle" : "Schwingung"}: A₂ = ${wertText(w.A2, "cm")}, φ₂ = ${wertText(w.phase2, "°")}${stehend ? ", läuft entgegen (stehende Welle)" : ""}`);
        if (stehend) zeilen.push(`- Überlagerung: stehende Welle, Knoten im Abstand λ/2 = ${wertText(w.lambda / 2, "m")}`);
        else zeilen.push(`- Überlagerung: Phasenunterschied ${wertText(phasenDifferenz(w), "°", 0)} → ${{ konstruktiv: "konstruktiv (verstärkt)", destruktiv: "destruktiv (abgeschwächt)", ausloeschung: "Auslöschung", teilweise: "teilweise verstärkt" }[u.art]}, Amplitude der Summe ${wertText(u.amplitude, "cm")}`);
      }
      break;
    }
  }
  return [...zeilen, ...frage].filter((z, i, l) => z.trim() || (i > 0 && l[i - 1].trim())).join("\n").trim();
}

/* ------------------------------------------------------------------ */
/* Karte und Begriffsnetz (Schalter karte bzw. begriffsnetz, Paket D)   */
/* ------------------------------------------------------------------ */

export type KarteBlock = Extract<Block, { typ: "karte" }>;
export type BegriffsnetzBlock = Extract<Block, { typ: "begriffsnetz" }>;

/** Nur Orte mit Namen und gültigen Koordinaten (höchstens 40); ohne Ort bleibt nichts übrig */
export function karteSaeubern(b: KarteBlock): KarteBlock | null {
  const orte = gueltigeOrte(b.orte)
    .slice(0, 40)
    .map((o) => ({ ort: o.ort.trim().slice(0, 120), lat: Math.round(o.lat * 1e4) / 1e4, lon: Math.round(o.lon * 1e4) / 1e4, titel: o.titel.trim().slice(0, 200), text: o.text.trim().slice(0, 4000), jahr: typeof o.jahr === "number" && Number.isFinite(o.jahr) && o.jahr !== 0 ? Math.round(o.jahr) : null }));
  if (!orte.length) return null;
  const toleranzKm = Number.isFinite(b.toleranzKm) && b.toleranzKm >= 1 ? Math.min(5000, b.toleranzKm) : toleranzVorschlag(b.ausschnitt);
  return { ...b, titel: b.titel.trim().slice(0, 300), orte, toleranzKm, zeitregler: b.zeitregler && orte.some((o) => o.jahr !== null) };
}

/** Eindeutige Begriffe, Pfeile nur zwischen vorhandenen Begriffen; weniger als 2 Begriffe = nichts */
export function begriffsnetzSaeubern(b: BegriffsnetzBlock): BegriffsnetzBlock | null {
  const s = netzSaeubern(b);
  if (s.knoten.length < 2) return null;
  const ablenker = [...new Set((b.ablenker ?? []).map((a) => a.replace(/\s+/g, " ").trim()).filter(Boolean))].slice(0, 8);
  return { ...s, titel: b.titel.trim().slice(0, 300), knoten: s.knoten.slice(0, 30), kanten: s.kanten.slice(0, 60), ablenker };
}

/* ------------------------------------------------------------------ */
/* Bilder-Bausteine (Schalter bild_antippen, bilder_quiz)              */
/* ------------------------------------------------------------------ */

export type BildAntippenBlock = Extract<Block, { typ: "bild_antippen" }>;
export type BilderQuizBlock = Extract<Block, { typ: "bilder_quiz" }>;
export type AntippStelle = BildAntippenBlock["stellen"][number];
export type BilderFrage = BilderQuizBlock["fragen"][number];

/** Vorgabe für den Trefferbereich (Radius in % der Bildbreite) */
export const ANTIPP_RADIUS = 6;

/** Stellen mit Titel (leere zählen nicht) */
export function antippStellen(b: BildAntippenBlock): AntippStelle[] {
  return b.stellen.filter((s) => s.titel.trim());
}

/** Ist die Stelle schon auf dem Bild gesetzt? */
export function hatPosition(s: AntippStelle): s is AntippStelle & { x: number; y: number } {
  return typeof s.x === "number" && typeof s.y === "number";
}

/** Üben geht erst ab zwei Stellen auf dem Bild (sonst gibt es nichts zu suchen oder zuzuordnen) */
export function antippenUebbar(b: BildAntippenBlock): boolean {
  return b.modus !== "erkunden" && b.materialId > 0 && antippStellen(b).filter(hatPosition).length >= 2;
}

/**
 * Treffer-Prüfung in echten Pixeln: (px, py) in Prozent der Bildbreite/-höhe, breite/hoehe = angezeigte Größe in px.
 * Liefert die getroffene Stelle (die nächste, deren Bereich den Punkt enthält) oder -1. `mindestPx` = kleinster
 * Trefferradius in Pixeln (damit ein Finger auch kleine Punkte trifft).
 */
export function antippTreffer(stellen: AntippStelle[], px: number, py: number, breite: number, hoehe: number, mindestPx = 22): number {
  let beste = -1;
  let besteAbstand = Infinity;
  stellen.forEach((s, i) => {
    if (!hatPosition(s)) return;
    const dx = ((px - s.x) * breite) / 100;
    const dy = ((py - s.y) * hoehe) / 100;
    const abstand = Math.hypot(dx, dy);
    const radius = Math.max(mindestPx, (s.r * breite) / 100);
    if (abstand <= radius && abstand < besteAbstand) {
      beste = i;
      besteAbstand = abstand;
    }
  });
  return beste;
}

const prozent = (n: number | null) => (n === null || !Number.isFinite(n) ? null : Math.round(Math.min(100, Math.max(0, n)) * 10) / 10);

/** Stellen ohne Titel weg, Koordinaten in 0–100, Radius 1–50 */
export function bildAntippenSaeubern(b: BildAntippenBlock): BildAntippenBlock | null {
  const stellen = b.stellen
    .filter((s) => s.titel.trim())
    .slice(0, 20)
    .map((s) => {
      const x = prozent(s.x);
      const y = prozent(s.y);
      return { titel: s.titel.trim().slice(0, 200), text: s.text.trim().slice(0, 2000), x: x === null || y === null ? null : x, y: x === null || y === null ? null : y, r: Math.min(50, Math.max(1, Number.isFinite(s.r) ? s.r : ANTIPP_RADIUS)) };
    });
  if (stellen.length < 2) return null;
  return { ...b, titel: b.titel.trim().slice(0, 300), alt: b.alt.trim().slice(0, 300), stellen };
}

/** Fragen mit mindestens zwei Antworten (Text oder Bild); richtig innerhalb */
export function bilderQuizSaeubern(b: BilderQuizBlock): BilderQuizBlock | null {
  const fragen = bilderQuizFragen(b).slice(0, 30);
  return fragen.length ? { ...b, titel: b.titel.trim().slice(0, 300), fragen } : null;
}

/** Brauchbare Fragen: Frage-Text oder -Bild, mindestens zwei Antworten mit Text oder Bild, `richtig` zeigt auf eine davon */
export function bilderQuizFragen(b: BilderQuizBlock): BilderFrage[] {
  return b.fragen
    .map((f) => {
      const antworten = f.antworten.filter((a) => a.text.trim() || a.materialId > 0);
      // `richtig` zählt in der ursprünglichen Liste – nach dem Filtern neu bestimmen
      const richtigAlt = f.antworten[f.richtig];
      const richtig = richtigAlt ? antworten.indexOf(richtigAlt) : -1;
      return { ...f, antworten, richtig };
    })
    .filter((f) => (f.frage.trim() || f.materialId > 0) && f.antworten.length >= 2 && f.richtig >= 0 && f.richtig < f.antworten.length);
}

/** Hat die Frage Bild-Antworten? (dann steht der Antwort-Text erst nach dem Prüfen da) */
export function bildAntworten(f: BilderFrage): boolean {
  return f.antworten.some((a) => a.materialId > 0);
}

const einzeilig = (s: string) => s.replace(/\s+/g, " ").trim();

/** Bild mit Antippstellen als Text (Tutor, Suche, Ersatz ohne Schalter): Bild-Alt-Text, Auftrag, nummerierte Liste */
export function bildAntippenText(b: BildAntippenBlock): string {
  const stellen = antippStellen(b);
  return [
    `**${b.titel.trim() || "Bild mit Antippstellen"}**`,
    b.alt.trim() ? `[Bild: ${einzeilig(b.alt)}]` : "",
    b.text.trim(),
    stellen.map((s, i) => `${i + 1}. ${einzeilig(s.titel)}${s.text.trim() ? ` – ${einzeilig(s.text)}` : ""}`).join("\n"),
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** Bilder-Quiz als Text (Tutor, Suche): Fragen, Antworten (Bilder über den Alt-Text), Lösung und Erklärung */
export function bilderQuizText(b: BilderQuizBlock): string {
  const antwortText = (a: BilderFrage["antworten"][number]) => [a.text.trim(), a.materialId > 0 ? `[Bild: ${einzeilig(a.alt || a.text)}]` : ""].filter(Boolean).join(" ");
  const fragen = bilderQuizFragen(b).map((f, i) =>
    [
      `${i + 1}. ${einzeilig(f.frage)}${f.materialId > 0 ? ` [Bild: ${einzeilig(f.alt)}]` : ""}`,
      ...f.antworten.map((a, j) => `   ${String.fromCharCode(65 + j)}) ${antwortText(a)}${j === f.richtig ? " (richtig)" : ""}`),
      f.erklaerung.trim() ? `   Erklärung: ${einzeilig(f.erklaerung)}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
  );
  return [`**Bilder-Quiz${b.titel.trim() ? `: ${b.titel.trim()}` : ""}**`, ...fragen].join("\n\n");
}

type KiBildWunsch = { materialId?: number };

/** KI → Bild mit Antippstellen (ohne Koordinaten); ohne aufgelöstes Bild bleibt der Inhalt als Merke-Liste */
function bildAntippenAusKi(k: Extract<KiSeite["bloecke"][number], { typ: "bild_antippen" }>): Block | null {
  const materialId = (k as KiBildWunsch).materialId;
  const stellen = k.stellen.filter((s) => s.titel.trim()).map((s) => ({ titel: s.titel, text: s.text, x: null, y: null, r: ANTIPP_RADIUS }));
  if (typeof materialId !== "number" || materialId <= 0) {
    if (stellen.length < 2) return null;
    const liste = stellen.map((s, i) => `${i + 1}. **${einzeilig(s.titel)}**${s.text.trim() ? ` – ${einzeilig(s.text)}` : ""}`).join("\n");
    const g = blockSchema.safeParse({ id: neueId(), typ: "kasten", art: "merke", titel: k.titel.trim().slice(0, 300), md: [k.text.trim(), liste].filter(Boolean).join("\n\n") });
    return g.success ? g.data : null;
  }
  const roh: BildAntippenBlock = { id: neueId(), typ: "bild_antippen", titel: k.titel, materialId, alt: k.alt.trim() || k.titel || k.suche, text: k.text, stellen, modus: "beides", uebung: k.uebung };
  const sauber = bildAntippenSaeubern(roh);
  if (!sauber) return null;
  const g = blockSchema.safeParse(sauber);
  return g.success ? g.data : null;
}

/** KI → Bilder-Quiz: Antworten mit nicht gefundenem Bild bleiben als Text (sonst fällt die Frage weg), Frage-Bild optional */
function bilderQuizAusKi(k: Extract<KiSeite["bloecke"][number], { typ: "bilder_quiz" }>): Block | null {
  const id = (x: object) => {
    const m = (x as KiBildWunsch).materialId;
    return typeof m === "number" && m > 0 ? m : 0;
  };
  const fragen = k.fragen.map((f) => {
    const antworten = f.antworten.map((a) => {
      const materialId = id(a);
      // Bild gewünscht, aber nicht gefunden und kein Text: die Antwort taugt nicht (die Frage fällt dann weg)
      if (a.suche.trim() && !materialId && !a.text.trim()) return { text: "", materialId: 0, alt: "" };
      return { text: a.text.trim().slice(0, 300), materialId, alt: (a.alt.trim() || a.text.trim() || a.suche.trim()).slice(0, 300) };
    });
    const fehlt = f.antworten.some((a, j) => a.suche.trim() && !antworten[j].materialId && !antworten[j].text);
    const materialId = id(f);
    return {
      frage: f.frage.trim().slice(0, 2000),
      materialId,
      alt: materialId ? (f.alt.trim() || f.suche.trim()).slice(0, 300) : "",
      antworten: fehlt ? [] : antworten.slice(0, 6),
      richtig: Math.max(0, Math.min(5, f.richtig)),
      erklaerung: f.erklaerung.trim(),
    };
  });
  const sauber = bilderQuizSaeubern({ id: neueId(), typ: "bilder_quiz", titel: k.titel, fragen });
  if (!sauber) return null;
  const g = blockSchema.safeParse(sauber);
  return g.success ? g.data : null;
}
