import { neueId, type SeitenBlock } from "@/lib/bloecke";

/**
 * Vorlagen im Baukasten: fertige Gerüste aus Layout- und Inhalts-Blöcken. Jede Vorlage baut bei jedem Aufruf neue
 * ids, damit man sie mehrmals einsetzen kann. Die Inhalte sind Platzhalter zum Überschreiben.
 */
export type Vorlage = {
  id: string;
  name: string;
  hilfe: string;
  /** kurzer Satz für die Karte im Start-Panel des Baukastens */
  kurz: string;
  /** Mini-Skizze fürs Start-Panel: Zeilen von oben nach unten, die Teile einer Zeile stehen nebeneinander */
  skizze: SkizzenTeil[][];
  bloecke: () => SeitenBlock[];
};
/** titel: dunkler Balken · zeile/kurz: Textzeile (voll/kurz) · Farben: Kasten in der Farbe · reiter: Tab-Kopf */
export type SkizzenTeil = "titel" | "zeile" | "kurz" | "reiter" | "lime" | "sky" | "peach" | "lila";

const text = (md: string): SeitenBlock => ({ id: neueId(), typ: "text", md });
const titel = (t: string): SeitenBlock => ({ id: neueId(), typ: "ueberschrift", text: t });

export const VORLAGEN: Vorlage[] = [
  {
    id: "lernseite",
    name: "Lernseite klassisch",
    hilfe: "Erklärung, Merke-Kasten, Beispiel, kurzes Quiz",
    kurz: "Erklärung, Merke-Kasten, Beispiel, Quiz",
    skizze: [["titel"], ["zeile"], ["lime"], ["kurz"], ["sky"]],
    bloecke: () => [
      {
        id: neueId(),
        typ: "abschnitt",
        titel: "Worum geht es?",
        bloecke: [
          text("Kurze Einführung: Was lernst du auf dieser Seite und wozu brauchst du es?"),
          { id: neueId(), typ: "kasten", art: "merke", titel: "Das Wichtigste", md: "Regel oder Formel, z. B. $a^2 + b^2 = c^2$" },
        ],
      },
      {
        id: neueId(),
        typ: "abschnitt",
        titel: "Beispiel",
        bloecke: [{ id: neueId(), typ: "kasten", art: "beispiel", titel: "Schritt für Schritt", md: "1. Erster Schritt\n2. Zweiter Schritt\n3. Ergebnis" }],
      },
      {
        id: neueId(),
        typ: "quiz",
        titel: "Kurz-Check",
        fragen: [{ frage: "Frage zum Stoff?", antworten: ["Richtige Antwort", "Falsche Antwort", "Noch eine falsche"], richtig: 0, erklaerung: "Warum die Antwort stimmt." }],
      },
    ],
  },
  {
    id: "zwei-spalten",
    name: "Erklärung + Beispiel",
    hilfe: "2 Spalten: links die Regel, rechts ein Beispiel (am Handy untereinander)",
    kurz: "Links die Regel, rechts ein Beispiel",
    skizze: [["titel"], ["zeile", "sky"], ["lime", "sky"]],
    bloecke: () => [
      titel("Neues Thema"),
      {
        id: neueId(),
        typ: "spalten",
        spalten: [
          { bloecke: [text("**Regel:** Hier steht die Erklärung."), { id: neueId(), typ: "kasten", art: "tipp", titel: "", md: "Ein Tipp zum Merken." }] },
          { bloecke: [{ id: neueId(), typ: "kasten", art: "beispiel", titel: "Beispiel", md: "Ein durchgerechnetes Beispiel." }] },
        ],
      },
    ],
  },
  {
    id: "begriffe",
    name: "Begriffe als Karten",
    hilfe: "Karten-Raster mit drei Begriffen und Lernkarten dazu",
    kurz: "Drei Begriffe plus Lernkarten",
    skizze: [["titel"], ["peach", "peach", "peach"], ["lila"]],
    bloecke: () => [
      titel("Wichtige Begriffe"),
      {
        id: neueId(),
        typ: "raster",
        karten: [
          { titel: "Begriff 1", bloecke: [text("Kurze Erklärung.")] },
          { titel: "Begriff 2", bloecke: [text("Kurze Erklärung.")] },
          { titel: "Begriff 3", bloecke: [text("Kurze Erklärung.")] },
        ],
      },
      { id: neueId(), typ: "lernkarten", titel: "Begriffe wiederholen", karten: [{ vorne: "Begriff 1", hinten: "Erklärung" }] },
    ],
  },
  {
    id: "uebung",
    name: "Übungsblatt mit Lösungen",
    hilfe: "Tabs Aufgaben/Lösungen und aufklappbare Tipps",
    kurz: "Aufgaben, Lösungen, Tipps",
    skizze: [["titel"], ["reiter", "kurz"], ["zeile"], ["kurz"], ["lime"]],
    bloecke: () => [
      titel("Übung"),
      {
        id: neueId(),
        typ: "tabs",
        tabs: [
          { titel: "Aufgaben", bloecke: [text("1. Erste Aufgabe\n2. Zweite Aufgabe")] },
          { titel: "Lösungen", bloecke: [text("1. Lösung der ersten Aufgabe\n2. Lösung der zweiten Aufgabe")] },
        ],
      },
      { id: neueId(), typ: "aufklappen", titel: "Tipp, wenn du nicht weiterkommst", offen: false, bloecke: [text("Ein Denkanstoß, ohne die Lösung zu verraten.")] },
    ],
  },
];
