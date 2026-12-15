/**
 * Matura-Training: Übungssets im Format der österreichischen standardisierten Reife- und Diplomprüfung (SRDP).
 * Die KI baut NEUE Aufgaben in den Matura-Formaten – keine Kopien der offiziellen Aufgaben (die gibt es frei unter
 * matura.gv.at; Lehrkräfte können sie als Material hochladen und daraus Seiten bauen lassen).
 * Läuft im Browser (Formular) und am Server (Auftrag an die KI).
 */
import type { BlockTyp } from "@/lib/bloecke";
import { vorneZuerst, type Schulform } from "@/lib/schulform";

export const MATURA_LINK = "https://www.matura.gv.at/";

/**
 * Schulform (lib/schulform.ts): an HTL/HAK/BHS kommt Mathematik (BHS) vor Mathematik (AHS) – sonst bleibt die Reihenfolge.
 * Nimmt nichts weg, sortiert nur vor.
 */
export function maturaReihenfolge<T extends { id: string }>(liste: readonly T[], schulform: Schulform | null | undefined): T[] {
  if (schulform !== "htl" && schulform !== "hak" && schulform !== "bhs") return [...liste];
  return vorneZuerst(liste, (f) => f.id === "mathematik-bhs");
}

export type MaturaTeil = {
  id: string;
  name: string;
  /** was in diesem Teil drankommt und wie es in Prepped geübt wird (geht an die KI) */
  auftrag: string;
  arten: BlockTyp[];
  /** Vorschlag für den Prüfungsmodus */
  minuten: number;
  anzahl: number;
};

export type MaturaFach = {
  id: string;
  name: string;
  /** Prepped-Fach (Slug), zu dem die Sets gehören */
  fach: string;
  kurz: string;
  teile: MaturaTeil[];
  /** Mathematik: Inhaltsbereiche der Grundkompetenzen */
  bereiche?: { id: string; name: string }[];
  /** Sprachen: Niveaus nach dem Europäischen Referenzrahmen */
  niveaus?: string[];
  /** freies Thema / freier Fachname (mündliche Matura) */
  thema?: { label: string; platzhalter: string; pflicht?: boolean };
};

const SPRACH_KRITERIEN = "Erfüllung der Aufgabenstellung, Aufbau und Layout, Spektrum sprachlicher Mittel, Sprachrichtigkeit";

function sprache(id: string, name: string, slug: string, sprachname: string): MaturaFach {
  return {
    id,
    name,
    fach: slug,
    kurz: "Lesen, Sprachverwendung im Kontext, Schreiben",
    niveaus: ["A2", "B1", "B2"],
    thema: { label: "Themenbereich (optional)", platzhalter: "z. B. Reisen, Umwelt, Arbeitswelt" },
    teile: [
      {
        id: "lesen",
        name: "Leseverstehen",
        auftrag: `Leseverstehen wie bei der Matura: 2–3 kurze authentisch wirkende Texte auf ${sprachname} (Baustein text, passend zum Niveau), danach Aufgaben dazu: Multiple Choice (quiz), richtig/falsch mit Begründung (richtigfalsch), Zuordnen von Überschriften oder Satzteilen (zuordnen), Kurzantworten (aufgaben). Aufgaben und Antworten auf ${sprachname}, kurze Hinweise auf Deutsch.`,
        arten: ["text", "quiz", "richtigfalsch", "zuordnen", "aufgaben"],
        minuten: 40,
        anzahl: 15,
      },
      {
        id: "sprachverwendung",
        name: "Sprachverwendung im Kontext",
        auftrag: `Sprachverwendung im Kontext wie bei der Matura: zusammenhängende Texte auf ${sprachname} mit Lücken – richtige Wortform einsetzen (lueckentext), passendes Wort aus Auswahl (quiz), Fehler finden/verbessern (aufgaben). Grammatik und Wortschatz passend zum Niveau.`,
        arten: ["lueckentext", "quiz", "aufgaben"],
        minuten: 35,
        anzahl: 20,
      },
      {
        id: "schreiben",
        name: "Schreiben",
        auftrag: `Schreiben wie bei der Matura: 2 Schreibaufgaben (Baustein schreiben, sprache „${sprachname}“) – eine kürzere und eine längere – mit realistischer Situation, Textsorte (z. B. E-Mail, Blogeintrag, Artikel, Bericht, Leserbrief, Beschwerde) und 3–4 Inhaltspunkten, die bearbeitet werden müssen. Wortzahlen passend zum Niveau. kriterien: ${SPRACH_KRITERIEN}. Davor ein kasten (art „tipp“) mit Redemitteln für die Textsorte.`,
        arten: ["schreiben", "kasten"],
        minuten: 60,
        anzahl: 2,
      },
    ],
  };
}

export const MATURA_FAECHER: MaturaFach[] = [
  {
    id: "mathematik-ahs",
    name: "Mathematik (AHS)",
    fach: "mathematik",
    kurz: "Teil 1 nach Grundkompetenzen, Teil 2 mit vernetzten Aufgaben",
    bereiche: [
      { id: "gemischt", name: "alle Bereiche gemischt" },
      { id: "AG", name: "Algebra und Geometrie (AG)" },
      { id: "FA", name: "Funktionale Abhängigkeiten (FA)" },
      { id: "AN", name: "Analysis (AN)" },
      { id: "WS", name: "Wahrscheinlichkeit und Statistik (WS)" },
    ],
    teile: [
      {
        id: "teil1",
        name: "Teil 1 (Grundkompetenzen)",
        auftrag:
          "Teil-1-Aufgaben wie bei der AHS-Mathematik-Matura: jede Aufgabe prüft genau eine Grundkompetenz (nenne sie in der Überschrift, z. B. „Aufgabe 3 – AN 1.3“). Antwortformate nachbilden: Multiple Choice „1 aus 6“ (quiz mit 6 Antworten), „2 aus 5“ (richtigfalsch mit genau 5 Aussagen, davon genau 2 richtig), Lückentext mit zwei Lücken und je drei Möglichkeiten (zwei quiz-Fragen mit je 3 Antworten), Zuordnungsformat (zuordnen, 4 Paare aus 6 Möglichkeiten sinngemäß), halboffene und offene Formate (rechnen mit Zufallszahlen oder aufgaben mit vollständiger Lösung und tipps).",
        arten: ["quiz", "richtigfalsch", "zuordnen", "rechnen", "aufgaben", "lueckentext"],
        minuten: 60,
        anzahl: 12,
      },
      {
        id: "teil2",
        name: "Teil 2 (vernetzte Aufgaben)",
        auftrag:
          "Teil-2-Aufgaben wie bei der AHS-Mathematik-Matura: 2–3 längere Aufgaben mit realistischem Kontext (Überschrift je Aufgabe), jeweils mit Teilaufgaben a), b), c), die mehrere Grundkompetenzen verbinden. Einleitender Kontext als text-Baustein, dann Teilaufgaben als aufgaben (mit vollständigem Lösungsweg und 1–3 tipps) oder rechnen; wo passend ein Graph als funktion-Baustein.",
        arten: ["text", "aufgaben", "rechnen", "funktion", "quiz"],
        minuten: 90,
        anzahl: 8,
      },
    ],
  },
  {
    id: "mathematik-bhs",
    name: "Angewandte Mathematik (BHS)",
    fach: "mathematik",
    kurz: "Teil A und Teil B mit Aufgaben im Kontext",
    teile: [
      {
        id: "teilA",
        name: "Teil A (Basisaufgaben)",
        auftrag:
          "Aufgaben wie in Teil A der Matura „Angewandte Mathematik“ (BHS): kurze Kontext-Aufgaben aus Alltag und Beruf mit Teilaufgaben a), b) – Modellieren, Berechnen, Interpretieren, Argumentieren. Kontext als text-Baustein, Teilaufgaben als aufgaben (vollständiger Lösungsweg, tipps) oder rechnen.",
        arten: ["text", "aufgaben", "rechnen", "quiz"],
        minuten: 60,
        anzahl: 8,
      },
      {
        id: "teilB",
        name: "Teil B (längere Aufgaben)",
        auftrag:
          "Aufgaben wie in Teil B der Matura „Angewandte Mathematik“ (BHS): 2 längere Aufgaben mit wirtschaftlichem oder technischem Kontext (z. B. Kosten- und Preistheorie, Finanzmathematik, Wachstum, Statistik) mit Teilaufgaben a), b), c). Kontext als text, Teilaufgaben als aufgaben (vollständiger Lösungsweg, tipps) oder rechnen; wo passend funktion.",
        arten: ["text", "aufgaben", "rechnen", "funktion"],
        minuten: 90,
        anzahl: 6,
      },
    ],
  },
  {
    id: "deutsch",
    name: "Deutsch",
    fach: "deutsch",
    kurz: "Schreibaufgaben in den Matura-Textsorten",
    thema: { label: "Themenpaket (optional)", platzhalter: "z. B. Digitale Medien, Arbeit, Natur" },
    teile: [
      {
        id: "schreiben",
        name: "Schreibaufgabe",
        auftrag:
          "Schreibaufgaben wie bei der Deutsch-Matura: zu einem Themenpaket 2 Aufgaben (Baustein schreiben, sprache leer = Deutsch) in Matura-Textsorten (z. B. Erörterung, Kommentar, Leserbrief, Meinungsrede, offener Brief, Empfehlung, Zusammenfassung, Textanalyse, Textinterpretation) mit kurzem Textimpuls (als text-Baustein davor), Situation und 3 Arbeitsaufträgen (wiedergeben – analysieren/erläutern – bewerten/Stellung nehmen). Wortzahlen wie bei der Matura je nach Textsorte. kriterien: Inhalt, Aufbau, Stil und Ausdruck, Normative Sprachrichtigkeit. Davor ein kasten (art „tipp“) mit dem Aufbau der Textsorte.",
        arten: ["text", "schreiben", "kasten"],
        minuten: 120,
        anzahl: 2,
      },
      {
        id: "textsorten",
        name: "Textsorten-Wissen",
        auftrag: "Übungen zu den Matura-Textsorten: Merkmale, Aufbau, typische Formulierungen und Fehler (quiz, zuordnen, richtigfalsch, lueckentext), dazu eine kurze Schreibaufgabe (schreiben) für einen Teil eines Textes (z. B. Einleitung einer Erörterung).",
        arten: ["quiz", "zuordnen", "richtigfalsch", "lueckentext", "schreiben"],
        minuten: 30,
        anzahl: 15,
      },
    ],
  },
  {
    id: "englisch",
    name: "Englisch",
    fach: "englisch",
    kurz: "Reading, Language in Use, Writing",
    niveaus: ["B1", "B2"],
    thema: { label: "Topic (optional)", platzhalter: "e.g. technology, travel, environment" },
    teile: [
      {
        id: "lesen",
        name: "Reading",
        auftrag: "Reading tasks like the Austrian Matura (English): 2–3 short authentic-style texts (text block) at the given level, then tasks: multiple choice (quiz), true/false with justification (richtigfalsch), matching headings or sentence endings (zuordnen), short answers (aufgaben). Tasks in English, short hints in German.",
        arten: ["text", "quiz", "richtigfalsch", "zuordnen", "aufgaben"],
        minuten: 40,
        anzahl: 15,
      },
      {
        id: "sprachverwendung",
        name: "Language in Use",
        auftrag: "Language-in-Use tasks like the Austrian Matura: connected texts with gaps – word formation and correct verb forms (lueckentext), multiple-choice gap filling (quiz), editing/error correction (aufgaben).",
        arten: ["lueckentext", "quiz", "aufgaben"],
        minuten: 35,
        anzahl: 20,
      },
      {
        id: "schreiben",
        name: "Writing",
        auftrag:
          "Writing tasks like the Austrian Matura: 2 tasks (schreiben block, sprache „Englisch“) – a shorter and a longer one – with a realistic situation, a text type (e.g. article, blog post, email, essay, report, letter to the editor) and 3–4 content points. Word counts suitable for the level. kriterien: Task Achievement, Organisation and Layout, Lexical Range and Accuracy, Grammatical Range and Accuracy. Before them a kasten (art „tipp“) with useful phrases for the text type.",
        arten: ["schreiben", "kasten"],
        minuten: 60,
        anzahl: 2,
      },
    ],
  },
  sprache("spanisch", "Spanisch", "spanisch", "Spanisch"),
  sprache("franzoesisch", "Französisch", "franzoesisch", "Französisch"),
  sprache("italienisch", "Italienisch", "italienisch", "Italienisch"),
  {
    id: "latein",
    name: "Latein",
    fach: "latein",
    kurz: "Übersetzung und Interpretation",
    thema: { label: "Modul (optional)", platzhalter: "z. B. Liebe, Lust und Leidenschaft; Politik und Gesellschaft" },
    teile: [
      {
        id: "matura",
        name: "Übersetzungs- und Interpretationsteil",
        auftrag:
          "Latein-Matura-Training: ein kurzer lateinischer Originaltext oder ein angepasster Text (text-Baustein, mit Hilfen zu seltenen Wörtern) zum Übersetzen (aufgaben mit Musterübersetzung), dazu ein Interpretationstext mit Aufgaben wie bei der Matura: Gliedern, Belegen am Text, Stilmittel finden (zuordnen, quiz), Vergleichen und Stellung nehmen (aufgaben). Dazu wichtige Vokabeln (vokabeln).",
        arten: ["text", "aufgaben", "zuordnen", "quiz", "vokabeln"],
        minuten: 90,
        anzahl: 12,
      },
    ],
  },
  {
    id: "muendlich",
    name: "Mündliche Matura (jedes Fach)",
    fach: "",
    kurz: "Themenbereich üben: Wiedergeben, Anwenden, Bewerten",
    thema: { label: "Fach und Themenbereich", platzhalter: "z. B. Biologie: Genetik · Geschichte: Kalter Krieg · Geografie: Klimawandel", pflicht: true },
    teile: [
      {
        id: "muendlich",
        name: "Themenbereich",
        auftrag:
          "Mündliche Matura üben: zum genannten Themenbereich 3 kompetenzorientierte Aufgabenstellungen wie bei der Matura, je mit den drei Anforderungsbereichen (1. Wiedergeben/Reproduktion, 2. Anwenden/Erklären/Transfer, 3. Bewerten/Reflexion). Pro Aufgabenstellung eine Überschrift, ein kurzer Impuls (text, z. B. Zitat, Grafikbeschreibung, Fallbeispiel), dann erklaeren-Fragen mit ausführlicher Musterlösung (die KI gibt Rückmeldung). Zum Schluss ein kasten (art „tipp“), wie man bei der mündlichen Matura strukturiert antwortet.",
        arten: ["text", "erklaeren", "kasten"],
        minuten: 30,
        anzahl: 9,
      },
    ],
  },
];

export function maturaFach(id: string) {
  return MATURA_FAECHER.find((f) => f.id === id) ?? null;
}

export type MaturaWahl = { fach: string; teil: string; bereich?: string; niveau?: string; thema?: string };

/** In uebungsset.fokus gespeichert: "matura:" + JSON */
export function maturaFokus(w: MaturaWahl) {
  return `matura:${JSON.stringify({ fach: w.fach, teil: w.teil, bereich: w.bereich ?? "", niveau: w.niveau ?? "", thema: (w.thema ?? "").slice(0, 120) })}`;
}

export function maturaAusFokus(fokus: string | null | undefined): MaturaWahl | null {
  if (!fokus?.startsWith("matura:")) return null;
  try {
    const w = JSON.parse(fokus.slice(7)) as MaturaWahl;
    return maturaFach(w.fach) ? w : null;
  } catch {
    return null;
  }
}

/** Titel eines Matura-Sets, z. B. „Matura: Mathematik (AHS) · Teil 1 (Grundkompetenzen) · Analysis (AN)“ */
export function maturaTitel(w: MaturaWahl) {
  const f = maturaFach(w.fach);
  const t = f?.teile.find((x) => x.id === w.teil);
  const b = f?.bereiche?.find((x) => x.id === w.bereich && x.id !== "gemischt");
  return ["Matura", [f?.name, t?.name, b?.name, w.niveau, w.thema].filter(Boolean).join(" · ")].join(": ").slice(0, 120);
}
