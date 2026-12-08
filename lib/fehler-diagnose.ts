/**
 * „Warum falsch?“ (Schalter „mitdenken“): erkennt typische Fehler einer falschen Antwort – ohne KI, rein aus der
 * eigenen Antwort und der richtigen Lösung. Liefert einen kurzen, freundlichen Satz, der die Lösung NICHT verrät,
 * oder null (dann darf die KI erklären, app/uebungen/warum-falsch.ts).
 *
 * Zahlen: Vorzeichen, Faktor 10/100/1000 (Komma), Kehrwert, halb/doppelt, Zwischenergebnis (aus der Formel des
 * Rechnen-Bausteins), zwei Ziffern vertauscht, gerundet.
 * Text: Groß-/Kleinschreibung, Umlaute, Akzente, Artikel, Endung, Tippfehler (1–2 Buchstaben, auch vertauscht).
 * Terme: vergessenes oder falsches Mischglied bei binomischen Formeln.
 * Läuft im Browser und am Server.
 */
import { auswerten, eingabeLesen, type Werte } from "@/lib/rechnen";

export type DiagnoseArt =
  | "leer"
  | "vorzeichen"
  | "zehnerpotenz"
  | "kehrwert"
  | "halb_doppelt"
  | "teilergebnis"
  | "ziffern"
  | "runden"
  | "gross_klein"
  | "umlaut"
  | "akzent"
  | "artikel"
  | "endung"
  | "buchstaben_vertauscht"
  | "tippfehler"
  | "mischglied"
  | "mischglied_vorzeichen";

export type Diagnose = { art: DiagnoseArt; text: string };

export type DiagnoseEingabe = {
  deine: string;
  /** richtige Lösung(en) – bei Lücken mehrere erlaubte Antworten; Zahl darf eine Einheit dahinter haben („12,5 cm“) */
  richtig: string | string[];
  /** Rechnen-Baustein: Formel und eingesetzte Werte – damit lassen sich Zwischenergebnisse erkennen */
  formel?: string;
  werte?: Werte;
  /** Nachkommastellen, auf die verlangt gerundet wird */
  stellen?: number;
};

/* ------------------------------ Zahlen ------------------------------ */

const nahe = (a: number, b: number, rel = 1e-9) => Math.abs(a - b) <= Math.max(1e-9, Math.abs(b) * rel);

/** Zahl aus einer Lösung: „63“, „-2,5“, „1/4“, „12,5 cm“, „30 %“ – sonst null (z. B. „2ab“ ist keine Zahl) */
function zahlLoesung(text: string): { wert: number; ziffern: string } | null {
  const m = /^\s*([-+−]?\s*\d[\d.,/]*)(?:\s+\S.*|\s*[%°€])?\s*$/.exec(text);
  if (!m) return null;
  const wert = eingabeLesen(m[1].replace(/−/g, "-"));
  return wert === null ? null : { wert, ziffern: m[1].replace(/\D/g, "") };
}

function zahlEingabe(text: string): { wert: number; ziffern: string; roh: string } | null {
  const roh = text.trim().replace(/\s/g, "").replace(/−/g, "-");
  const wert = eingabeLesen(roh);
  return wert === null ? null : { wert, ziffern: roh.replace(/\D/g, ""), roh };
}

/** Genau zwei Ziffern getauscht (63 ↔ 36, 152 ↔ 251)? */
function zweiZiffernGetauscht(a: string, b: string): boolean {
  if (a.length !== b.length || a.length < 2 || a === b) return false;
  const anders: number[] = [];
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) anders.push(i);
  return anders.length === 2 && a[anders[0]] === b[anders[1]] && a[anders[1]] === b[anders[0]];
}

/**
 * Zwischenergebnisse einer Formel: Werte aller echten Teil-Ausdrücke (z. B. bei „a*b+3“ der Wert von a·b, nicht aber
 * „b+3“). Ein Teil zählt, wenn die Formel mit dem Wert in Klammern an seiner Stelle dasselbe ergibt.
 */
export function teilergebnisse(formel: string, werte: Werte = {}): number[] {
  const teile = formel.match(/\d*[.,]?\d+|[a-z]+|\S/gi) ?? [];
  if (teile.length < 3 || teile.length > 60) return [];
  let ganz: number;
  try {
    ganz = auswerten(formel, werte);
  } catch {
    return [];
  }
  const aus: number[] = [];
  for (let i = 0; i < teile.length; i++) {
    for (let j = i + 2; j <= teile.length; j++) {
      if (i === 0 && j === teile.length) continue;
      // nur echte Rechnungen, nicht „(a)“
      if (teile.slice(i, j).filter((t) => t !== "(" && t !== ")").length < 2) continue;
      try {
        const v = auswerten(teile.slice(i, j).join(" "), werte);
        if (nahe(v, ganz) || aus.some((x) => nahe(x, v))) continue;
        const ersetzt = [...teile.slice(0, i), `(${v})`, ...teile.slice(j)].join(" ");
        if (nahe(auswerten(ersetzt, werte), ganz, 1e-9)) aus.push(v);
      } catch {}
    }
  }
  return aus;
}

function zahlenDiagnose(d: { wert: number; ziffern: string; roh: string }, l: { wert: number; ziffern: string }, e: DiagnoseEingabe): Diagnose | null {
  const dw = d.wert;
  const lw = l.wert;
  if (nahe(dw, lw)) return null;
  if (lw !== 0 && nahe(dw, -lw)) return { art: "vorzeichen", text: "Fast! Die Zahl stimmt, nur das Vorzeichen nicht. Schau nochmal, wo ein Minus dazukommt oder wegfällt." };
  if (lw !== 0 && dw !== 0 && Math.sign(dw) === Math.sign(lw)) {
    const q = Math.log10(Math.abs(dw / lw));
    const k = Math.round(q);
    if (Math.abs(q - k) < 1e-6 && k !== 0 && Math.abs(k) <= 6) {
      const faktor = (10 ** Math.abs(k)).toLocaleString("de-AT");
      return { art: "zehnerpotenz", text: `Fast! Die Ziffern passen, aber dein Ergebnis ist ${faktor}-mal zu ${k > 0 ? "groß" : "klein"}. Prüf das Komma und die Einheiten.` };
    }
    if (Math.abs(lw) !== 1 && nahe(dw * lw, 1, 1e-4)) return { art: "kehrwert", text: "Da hast du den Kehrwert erwischt – Zähler und Nenner sind vertauscht. Was gehört nach oben, was nach unten?" };
    const r = dw / lw;
    if (nahe(r, 2, 1e-6)) return { art: "halb_doppelt", text: "Dein Ergebnis ist genau doppelt so groß. Fehlt ein ½ (Dreieck, Mittelwert …) oder hast du etwas doppelt gezählt?" };
    if (nahe(r, 0.5, 1e-6)) return { art: "halb_doppelt", text: "Dein Ergebnis ist genau halb so groß. Hast du durch 2 geteilt, obwohl es nicht nötig war, oder fehlt ein Teil?" };
  }
  if (e.formel) {
    const zwischen = teilergebnisse(e.formel, e.werte ?? {});
    const toleranz = e.stellen !== undefined ? 0.5 * 10 ** -e.stellen : 1e-9;
    if (zwischen.some((z) => Math.abs(z - dw) <= toleranz + 1e-12)) return { art: "teilergebnis", text: "Guter Anfang! Das ist ein Zwischenergebnis – ein Rechenschritt fehlt noch." };
  }
  if (zweiZiffernGetauscht(d.ziffern, l.ziffern)) return { art: "ziffern", text: "Fast! Zwei Ziffern sind vertauscht. Vergleich nochmal genau – passiert leicht beim Abschreiben." };
  // zu früh bzw. auf zu wenige Stellen gerundet (3,1 statt 3,14)
  const dez = (d.roh.split(/[.,]/)[1] ?? "").length;
  const zuWenig = !d.roh.includes("/") && dez < (e.stellen ?? 99) && nahe(Math.round(lw * 10 ** dez) / 10 ** dez, dw, 1e-9) && !Number.isInteger(lw);
  // gerundet: knapp daneben, und mindestens eine der Zahlen hat Nachkommastellen (62 statt 63 ist kein Rundungsfehler)
  const ganzzahlig = Number.isInteger(dw) && Number.isInteger(lw);
  const knapp = e.stellen !== undefined ? Math.abs(dw - lw) <= 1.5 * 10 ** -e.stellen + 1e-12 : Math.abs(dw - lw) <= Math.max(Math.abs(lw) * 0.01, 0.011);
  if (zuWenig || (!ganzzahlig && knapp)) {
    const wie = e.stellen !== undefined ? `auf ${e.stellen === 0 ? "ganze Zahlen" : `${e.stellen} Nachkommastelle${e.stellen === 1 ? "" : "n"}`}` : "auf die verlangte Stelle";
    return { art: "runden", text: `Ganz knapp! Schau aufs Runden: mit genauen Zwischenergebnissen rechnen und erst am Ende ${wie} runden.` };
  }
  return null;
}

/* ------------------------------ Terme (binomische Formeln) ------------------------------ */

/** „a^2 + 2ab + b²“ → Map Glied → Koeffizient (a2: 1, ab: 2, b2: 1); null, wenn es kein einfacher Summen-Term ist */
function gliederLesen(text: string): Map<string, number> | null {
  const t = text
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[·*⋅]/g, "")
    .replace(/−/g, "-")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/,/g, ".");
  if (!t || /[()]/.test(t)) return null;
  const teile = t.match(/[+-]?[^+-]+/g);
  if (!teile || teile.join("") !== t) return null;
  const aus = new Map<string, number>();
  for (const teil of teile) {
    const m = /^([+-]?)(\d*(?:\.\d+)?)((?:[a-z](?:\^\d+)?)*)$/.exec(teil);
    if (!m || (!m[2] && !m[3])) return null;
    const hoch = new Map<string, number>();
    for (const f of m[3].matchAll(/([a-z])(?:\^(\d+))?/g)) hoch.set(f[1], (hoch.get(f[1]) ?? 0) + Number(f[2] ?? 1));
    const schluessel = [...hoch.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([b, n]) => (n === 1 ? b : `${b}${n}`))
      .join("");
    const k = (m[1] === "-" ? -1 : 1) * (m[2] ? Number(m[2]) : 1);
    aus.set(schluessel, (aus.get(schluessel) ?? 0) + k);
  }
  for (const [s, k] of aus) if (k === 0) aus.delete(s);
  return aus;
}

/** Glied mit zwei verschiedenen Buchstaben, je hoch 1 (ab, xy) – das Mischglied */
const istMischglied = (s: string) => /^[a-z][a-z]$/.test(s) && s[0] !== s[1];

function termDiagnose(deine: string, richtig: string): Diagnose | null {
  const d = gliederLesen(deine);
  const l = gliederLesen(richtig);
  if (!d || !l || l.size < 3 || d.size < 2) return null;
  const misch = [...l.keys()].filter(istMischglied);
  if (misch.length !== 1) return null;
  const m = misch[0];
  const rest = [...l.entries()].filter(([s]) => s !== m);
  const restGleich = rest.every(([s, k]) => d.get(s) === k);
  if (!restGleich) return null;
  if (!d.has(m) && d.size === rest.length) return { art: "mischglied", text: "Fast! Bei binomischen Formeln kommen drei Glieder heraus – dir fehlt das Mischglied in der Mitte (das mit beiden Buchstaben)." };
  if (d.size === l.size && d.get(m) === -(l.get(m) ?? 0)) return { art: "mischglied_vorzeichen", text: "Fast! Die Quadrate stimmen, aber schau aufs Vorzeichen des Mischglieds in der Mitte." };
  return null;
}

/* ------------------------------ Text ------------------------------ */

const ARTIKEL = /^(der|die|das|den|dem|des|ein|eine|einen|einem|einer|el|la|los|las|un|una|unos|unas|lo|le|les|l'|the|a|an|il|gli|i)\s+/;

function umlauteAus(s: string) {
  return s.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss");
}
function ohneAkzente(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").normalize("NFC");
}
function textNorm(s: string) {
  return s
    .normalize("NFC")
    .replace(/[¿¡"„“”'.,;:!?]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Levenshtein-Abstand (kurze Antworten) */
export function abstand(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 8) return 99;
  let vorher = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const jetzt = [i];
    for (let j = 1; j <= b.length; j++) jetzt[j] = Math.min(vorher[j] + 1, jetzt[j - 1] + 1, vorher[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    vorher = jetzt;
  }
  return vorher[b.length];
}

/** Zwei benachbarte Buchstaben vertauscht (Wien ↔ Wein)? */
function nachbarnGetauscht(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const anders: number[] = [];
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) anders.push(i);
  return anders.length === 2 && anders[1] === anders[0] + 1 && a[anders[0]] === b[anders[1]] && a[anders[1]] === b[anders[0]];
}

function textDiagnose(deineRoh: string, richtigRoh: string): Diagnose | null {
  const dGross = textNorm(deineRoh);
  const lGross = textNorm(richtigRoh);
  if (!dGross || !lGross || dGross === lGross) return null;
  const d = dGross.toLowerCase();
  const l = lGross.toLowerCase();
  if (d === l) return { art: "gross_klein", text: "Fast! Nur die Groß- und Kleinschreibung stimmt nicht." };
  if (umlauteAus(d) === umlauteAus(l) || (ohneAkzente(d) === ohneAkzente(l) && /[äöü]/.test(d + l))) {
    return { art: "umlaut", text: "Fast! Nur die Umlaute stimmen nicht – achte auf ä, ö, ü und ß." };
  }
  if (ohneAkzente(d) === ohneAkzente(l)) return { art: "akzent", text: "Fast! Das Wort stimmt, nur ein Akzent fehlt oder sitzt falsch." };
  const dOhne = d.replace(ARTIKEL, "");
  const lOhne = l.replace(ARTIKEL, "");
  if (dOhne === lOhne || ohneAkzente(dOhne) === ohneAkzente(lOhne)) return { art: "artikel", text: "Das Wort selbst stimmt – schau dir den Artikel nochmal an." };
  if (nachbarnGetauscht(d, l)) return { art: "buchstaben_vertauscht", text: "Fast! Zwei Buchstaben sind vertauscht." };
  const n = abstand(ohneAkzente(d), ohneAkzente(l));
  // gleicher Stamm, andere Endung (hablo – hablas, gehst – geht)
  let gemeinsam = 0;
  while (gemeinsam < Math.min(dOhne.length, lOhne.length) && dOhne[gemeinsam] === lOhne[gemeinsam]) gemeinsam++;
  const endung = gemeinsam >= 3 && dOhne.length >= 4 && !dOhne.includes(" ") && !lOhne.includes(" ") && dOhne.length - gemeinsam <= 3 && lOhne.length - gemeinsam <= 3;
  if (n === 1 && l.length >= 3) return { art: "tippfehler", text: "Fast! Nur ein Buchstabe stimmt nicht – vergleich Buchstabe für Buchstabe." };
  if (endung && dOhne.length - gemeinsam >= 1 && lOhne.length - gemeinsam >= 1) return { art: "endung", text: "Der Wortanfang stimmt, nur die Endung noch nicht. Prüf Person, Zahl und Zeit." };
  if (n === 2 && l.length >= 5) return { art: "tippfehler", text: "Fast! Da sind zwei kleine Tippfehler drin – vergleich Buchstabe für Buchstabe." };
  return null;
}

/* ------------------------------ Einstieg ------------------------------ */

/** Mehrere erlaubte Antworten (Liste oder mit , ; / | getrennt) – Zahlen wie „3,5“ oder „1/4“ bleiben ganz */
function kandidaten(richtig: string | string[]): string[] {
  const liste = Array.isArray(richtig) ? richtig : [richtig];
  return [...new Set(liste.flatMap((r) => (zahlLoesung(r) ? [r] : [r, ...r.split(/[;,/|]/)])).map((r) => r.trim()).filter(Boolean))];
}

/** Typischen Fehler erkennen – oder null, wenn keine Regel passt. */
export function fehlerDiagnose(e: DiagnoseEingabe): Diagnose | null {
  const deine = e.deine.trim();
  if (!deine) return { art: "leer", text: "Hier fehlt noch deine Antwort – probier es einfach, auch ein Versuch hilft beim Lernen." };
  const liste = kandidaten(e.richtig);
  if (!liste.length) return null;
  // Zahlen
  const dZahl = zahlEingabe(deine);
  if (dZahl) {
    for (const r of liste) {
      const lZahl = zahlLoesung(r);
      if (!lZahl) continue;
      const diag = zahlenDiagnose(dZahl, lZahl, e);
      if (diag) return diag;
    }
  }
  // Terme
  for (const r of liste) {
    const diag = termDiagnose(deine, r);
    if (diag) return diag;
  }
  // Text: die ähnlichste richtige Antwort nehmen (nicht bei Termen wie „a^2+2ab+b^2“ – ein Tippfehler-Satz passt da nicht)
  const istTerm = (s: string) => /[+\-−^²³=]/.test(s) && gliederLesen(s) !== null;
  if (!dZahl && !istTerm(deine)) {
    const d = textNorm(deine).toLowerCase();
    const naechste = [...liste].sort((a, b) => abstand(d, textNorm(a).toLowerCase()) - abstand(d, textNorm(b).toLowerCase()));
    for (const r of naechste) {
      const diag = textDiagnose(deine, r);
      if (diag) return diag;
    }
  }
  return null;
}
