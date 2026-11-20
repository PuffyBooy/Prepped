/**
 * Typische Fehler erkennen: Aus der eigenen Antwort und der richtigen Lösung wird – ohne KI – geschätzt, was für ein
 * Fehler es war (Vorzeichen vertauscht, Komma verrutscht, nur der Akzent fehlt …). Bei der Schreibaufgabe und beim
 * Foto der Rechnung sagt die KI die Fehlerart. Das Fehlerheft zählt sie und schlägt passende Übungen vor.
 * Läuft im Browser und am Server.
 */
import { eingabeLesen } from "@/lib/rechnen";

export type FehlerartInfo = { name: string; tipp: string };

export const FEHLERARTEN = {
  // Mathematik (aus Zahlen erkannt)
  vorzeichen: { name: "Vorzeichen", tipp: "Minus vor einer Klammer dreht alle Vorzeichen darin um, minus mal minus ist plus. Schreib bei jedem Schritt das Vorzeichen mit." },
  komma: { name: "Komma und Zehnerstellen", tipp: "Überschlag das Ergebnis vorher: eher 3, 30 oder 300? Beim Umrechnen von Einheiten und beim Multiplizieren mit Kommazahlen besonders aufpassen." },
  runden: { name: "Runden", tipp: "Erst ganz am Ende runden und mit genauen Zwischenergebnissen weiterrechnen. Auf wie viele Stellen, steht in der Angabe." },
  kehrwert: { name: "Bruch verkehrt (Kehrwert)", tipp: "Was gehört in den Zähler, was in den Nenner? Durch einen Bruch dividieren heißt mit dem Kehrwert multiplizieren." },
  faktor2: { name: "Halb oder doppelt", tipp: "Fehlt ein ½ (Dreieck, Mittelwert, Trapez) oder wurde etwas doppelt gezählt? Die Formel nochmal Wort für Wort mit der Angabe vergleichen." },
  rechenfehler: { name: "Rechenfehler", tipp: "Rechne mit einer Probe nach (Ergebnis einsetzen) oder überschlag grob. Zwischenschritte sauber untereinander schreiben." },
  // Mathematik (von der KI beim Foto der Rechnung)
  ansatz: { name: "Ansatz / falsche Formel", tipp: "Erst klären: Was ist gesucht, was gegeben? Dann die passende Formel aus dem Merke-Kasten suchen und die Größen zuordnen." },
  klammern: { name: "Klammern und Vorrang", tipp: "Punkt vor Strich, Klammern zuerst, Potenz vor Punkt. Beim Ausmultiplizieren jedes Glied mit jedem." },
  einheiten: { name: "Einheiten", tipp: "Vor dem Rechnen alles in dieselbe Einheit umrechnen und die Einheit beim Ergebnis dazuschreiben." },
  abschreiben: { name: "Abschreibfehler", tipp: "Angabe und Zwischenschritte beim Übertragen nochmal vergleichen – oft steht plötzlich eine andere Zahl da." },
  // Sprachen (aus Text erkannt)
  akzente: { name: "Akzente", tipp: "Akzente gehören zum Wort und ändern oft die Bedeutung (está – esta, sí – si). Lern Wörter immer mit Akzent und merk dir die Betonungsregeln." },
  artikel: { name: "Artikel und Genus", tipp: "Nomen immer mit Artikel lernen (el libro, la casa). Endungen helfen: -o meist männlich, -a meist weiblich – die Ausnahmen extra merken." },
  endungen: { name: "Endungen (Konjugation)", tipp: "Der Wortstamm stimmt, die Endung nicht: Person und Zeit prüfen. Konjugationstabellen laut aufsagen und mit Beispielsätzen üben." },
  rechtschreibung: { name: "Rechtschreibung / Tippfehler", tipp: "Langsam lesen und Buchstabe für Buchstabe vergleichen. Schwierige Wörter beim Lernen einmal aufschreiben." },
  verwechslung: { name: "Verwechslung", tipp: "Ähnliche Begriffe gegenüberstellen und den Unterschied in einem Satz aufschreiben. Mit Lernkarten beide Richtungen üben." },
  // Sprachen (von der KI bei der Schreibaufgabe)
  grammatik: { name: "Grammatik", tipp: "Die Regel dazu nachschlagen und 3 eigene Beispielsätze bilden. Beim Korrekturlesen gezielt nur auf diesen Punkt achten." },
  wortschatz: { name: "Wortschatz", tipp: "Passende Wörter zum Thema sammeln (Wortfeld) und in eigenen Sätzen verwenden. Nicht wörtlich aus dem Deutschen übersetzen." },
  satzbau: { name: "Satzbau", tipp: "Wortstellung mit Mustersätzen vergleichen. Kurze, klare Sätze schreiben und dann verbinden." },
  zeichensetzung: { name: "Zeichensetzung", tipp: "Spanisch: ¿…? und ¡…! auch am Satzanfang. Beistriche vor Nebensätzen prüfen." },
  inhalt: { name: "Inhalt / Aufgabe nicht erfüllt", tipp: "Vor dem Schreiben die Punkte der Aufgabe abhaken und eine kurze Gliederung machen." },
} as const satisfies Record<string, FehlerartInfo>;

export type Fehlerart = keyof typeof FEHLERARTEN;
export const FEHLERART_KEYS = Object.keys(FEHLERARTEN) as Fehlerart[];

export function istFehlerart(s: unknown): s is Fehlerart {
  return typeof s === "string" && s in FEHLERARTEN;
}

/** Zahl aus einer Lösung wie „12,5 cm²“ lesen (die Einheit dahinter fällt weg) */
function zahlAus(text: string): number | null {
  const m = /^\s*([-+−]?\s*[0-9][0-9.,/]*)/.exec(text);
  return m ? eingabeLesen(m[1].replace(/−/g, "-")) : null;
}

const nahe = (a: number, b: number, rel = 1e-6) => Math.abs(a - b) <= Math.max(1e-9, Math.abs(b) * rel);

function zahlenFehler(d: number, l: number): Fehlerart | null {
  if (nahe(d, l)) return null;
  if (l !== 0 && nahe(d, -l)) return "vorzeichen";
  if (l !== 0 && d !== 0) {
    const q = Math.log10(Math.abs(d / l));
    if (Math.abs(q - Math.round(q)) < 1e-6 && Math.round(q) !== 0 && Math.sign(d) === Math.sign(l)) return "komma";
    if (Math.abs(l) !== 1 && nahe(d * l, 1, 1e-4)) return "kehrwert";
    const r = d / l;
    if (nahe(r, 2, 1e-6) || nahe(r, 0.5, 1e-6)) return "faktor2";
  }
  // knapp daneben (bis 2 %) oder um eine Einheit der letzten Stelle: gerundet
  if (Math.abs(d - l) <= Math.max(Math.abs(l) * 0.02, 0.011)) return "runden";
  return "rechenfehler";
}

const ARTIKEL = /^(el|la|los|las|un|una|unos|unas|lo|der|die|das|den|dem|des|ein|eine|einen|einem|einer|le|les|l'|the|a|an|il|lo|gli|i)\s+/;

function ohneAkzente(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss");
}

function norm(s: string) {
  return s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[¿¡"„“'.,;:!?()]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Levenshtein-Abstand, abgebrochen ab `max` (kurze Wörter, schnell) */
function abstand(a: string, b: string, max = 3): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let vorher = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const jetzt = [i];
    let kleinste = i;
    for (let j = 1; j <= b.length; j++) {
      jetzt[j] = Math.min(vorher[j] + 1, jetzt[j - 1] + 1, vorher[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      kleinste = Math.min(kleinste, jetzt[j]);
    }
    if (kleinste > max) return max + 1;
    vorher = jetzt;
  }
  return vorher[b.length];
}

function textFehler(deine: string, richtig: string): Fehlerart | null {
  const d = norm(deine);
  const kandidaten = [richtig, ...richtig.split(/[;,/|]/)].map(norm).filter(Boolean);
  if (!d || !kandidaten.length || kandidaten.includes(d)) return null;
  // die ähnlichste richtige Antwort
  const l = kandidaten.reduce((best, k) => (abstand(d, k, 8) < abstand(d, best, 8) ? k : best), kandidaten[0]);
  if (ohneAkzente(d) === ohneAkzente(l)) return "akzente";
  const dOhne = d.replace(ARTIKEL, "");
  const lOhne = l.replace(ARTIKEL, "");
  if (dOhne === lOhne && d !== l) return "artikel";
  if (ohneAkzente(dOhne) === ohneAkzente(lOhne)) return "akzente";
  // gleicher Stamm, andere Endung (hablo – hablas, comemos – comen)
  let gemeinsam = 0;
  while (gemeinsam < Math.min(dOhne.length, lOhne.length) && dOhne[gemeinsam] === lOhne[gemeinsam]) gemeinsam++;
  if (gemeinsam >= 3 && !dOhne.includes(" ") && !lOhne.includes(" ") && dOhne.length - gemeinsam <= 4 && lOhne.length - gemeinsam <= 4 && dOhne.length >= 4) return "endungen";
  if (l.length >= 4 && abstand(ohneAkzente(d), ohneAkzente(l), 2) <= 2) return "rechtschreibung";
  return "verwechslung";
}

/**
 * Fehlerart einer falschen Antwort schätzen (oder null, wenn nichts Typisches erkennbar ist).
 * typ = Baustein-Typ der Übung.
 */
export function fehlerartErkennen(typ: string, deine: string, loesung: string): Fehlerart | null {
  if (!deine.trim()) return null;
  if (typ === "rechnen") {
    const d = eingabeLesen(deine);
    const l = zahlAus(loesung);
    return d !== null && l !== null ? zahlenFehler(d, l) : null;
  }
  if (typ === "lueckentext" || typ === "vokabeln") {
    // Zahlen in einer Lücke (z. B. Mathe-Lückentext)
    const d = eingabeLesen(deine);
    const l = zahlAus(loesung);
    if (d !== null && l !== null) return zahlenFehler(d, l);
    return textFehler(deine, loesung);
  }
  return null;
}

/** Die KI liefert bei Schreibaufgabe und Foto eine Fehlerart als Text – auf unsere Schlüssel abbilden */
export function fehlerartAusText(art: string): Fehlerart | null {
  const t = ohneAkzente(art.toLowerCase());
  if (istFehlerart(t)) return t;
  const regeln: [RegExp, Fehlerart][] = [
    [/vorzeichen/, "vorzeichen"],
    [/komma|zehner|stellenwert/, "komma"],
    [/rund/, "runden"],
    [/kehrwert|bruch/, "kehrwert"],
    [/klammer|vorrang/, "klammern"],
    [/einheit/, "einheiten"],
    [/abschreib/, "abschreiben"],
    [/ansatz|formel/, "ansatz"],
    [/rechen/, "rechenfehler"],
    [/akzent|tilde/, "akzente"],
    [/artikel|genus|geschlecht/, "artikel"],
    [/konjug|endung|verbform|zeit/, "endungen"],
    [/rechtschreib|schreibung|orthograf|tipp/, "rechtschreibung"],
    [/wortschatz|vokabel|ausdruck|wortwahl/, "wortschatz"],
    [/satzbau|wortstellung|syntax/, "satzbau"],
    [/zeichen|beistrich|komma/, "zeichensetzung"],
    [/inhalt|aufgabe/, "inhalt"],
    [/gramm/, "grammatik"],
  ];
  return regeln.find(([r]) => r.test(t))?.[1] ?? null;
}
