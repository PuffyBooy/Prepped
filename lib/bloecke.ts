import { zeitLesen, zeitText } from "@/lib/zeitmarken";
import { z } from "zod";
import { eindeutigLoesbar, gleichungLesen } from "./mathe";
import { funktionPruefen, rechenaufgabePruefen } from "./rechnen";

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
];

/** Etappe 12: die Mathe-Bausteine (Schalter mathe_interaktiv) */
export const MATHE_TYPEN: BlockTyp[] = ["rechenweg", "variante", "graph", "waage"];
/** Etappe 13: die Fach-Bausteine (Schalter faecher_bausteine) */
export const FAECHER_TYPEN: BlockTyp[] = ["kette", "person", "vergleich", "zeitquiz", "memo", "quelle", "beschriftung", "kreislauf"];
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
  }
}

/** Alle Material-ids, die eine Seite verwendet */
export function verwendeteMaterialien(bloecke: Block[]): number[] {
  const ids = new Set<number>();
  for (const b of bloecke) if ((b.typ === "bild" || b.typ === "video" || b.typ === "video-stelle" || b.typ === "datei") && b.materialId) ids.add(b.materialId);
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
  // Etappe 13: Fach-Bausteine (Geschichte und andere Merk-Fächer, Bio/Chemie)
  z.object({ typ: z.literal("kette"), titel: z.string(), glieder: z.array(z.object({ art: z.enum(KETTEN_ARTEN), titel: z.string(), erklaerung: z.string() })) }),
  z.object({ typ: z.literal("person"), name: z.string(), zeit: z.string(), rolle: z.string(), bekannt: z.string(), fakten: z.array(z.string()), zitat: z.string(), zitatQuelle: z.string(), achtung: z.string() }),
  z.object({ typ: z.literal("vergleich"), titel: z.string(), spalten: z.array(z.object({ titel: z.string(), punkte: z.array(z.string()) })), fazit: z.string() }),
  z.object({ typ: z.literal("zeitquiz"), titel: z.string(), ereignisse: z.array(z.object({ datum: z.string(), text: z.string() })) }),
  z.object({ typ: z.literal("memo"), titel: z.string(), paare: z.array(z.object({ begriff: z.string(), erklaerung: z.string() })) }),
  z.object({ typ: z.literal("quelle"), titel: z.string(), text: z.string(), herkunft: z.string(), fragen: z.array(z.object({ frage: z.string(), muster: z.string() })) }),
  z.object({ typ: z.literal("beschriftung"), titel: z.string(), form: z.enum(SCHEMA_FORMEN), mitte: z.string(), teile: z.array(z.object({ begriff: z.string(), hinweis: z.string() })) }),
  z.object({ typ: z.literal("kreislauf"), titel: z.string(), kreis: z.boolean(), schritte: z.array(z.object({ titel: z.string(), text: z.string() })) }),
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
  }
  return kiSeiteSchema.safeParse(roh);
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
