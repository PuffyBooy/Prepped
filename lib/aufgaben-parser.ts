/**
 * Zerlegt eine Aufgaben-Eingabe wie "2.16a-d 2.18 b 3.1-3.4, 7.19" in einzelne Beispiele.
 * (Ohne "server-only": wird auch im Browser für die Vorschau beim Anlegen benutzt.)
 *
 * Regeln:
 * - Es zählt die Nummer: "2.16a-d" ist EIN Beispiel (2.16) mit den Teilen a, b, c, d.
 * - Buchstaben allein gehören zur Nummer davor: "2.16a b" = 2.16 mit a und b.
 * - Bereiche von Nummern: "2.16-2.20" oder kurz "2.16-20" = 2.16, 2.17, 2.18, 2.19, 2.20.
 * - Trennzeichen: Leerzeichen, Komma, Strichpunkt, Zeilenumbruch, "und". "bis" ist ein Bereich.
 * - Wörter wie "Nr.", "Bsp.", "Aufgabe" werden ignoriert.
 * - Kommt eine Nummer mehrmals vor, werden die Teile zusammengelegt.
 */
import type { Beispiel, BonusGruppe } from "@/lib/db/schema";

export type { Beispiel, BonusGruppe };

const MAX_BEREICH = 200;
const MAX_BEISPIELE = 300;

export type Zerlegt = { beispiele: Beispiel[]; unbekannt: string[] };

function buchstabenBereich(von: string, bis: string): string[] | null {
  if (von.length !== 1 || bis.length !== 1) return null;
  const a = von.charCodeAt(0);
  const b = bis.charCodeAt(0);
  if (b < a || b - a > 25) return null;
  return Array.from({ length: b - a + 1 }, (_, i) => String.fromCharCode(a + i));
}

/** "ab" → ["a","b"], "a-d" → ["a","b","c","d"]; null, wenn es keine Teil-Angabe ist. */
function teileLesen(s: string): string[] | null {
  const bereich = /^([a-z])-([a-z])$/.exec(s);
  if (bereich) return buchstabenBereich(bereich[1], bereich[2]);
  // "ab", "acd": höchstens 4 Buchstaben, aufsteigend und ohne Wiederholung (so wird "hallo" nicht zu h, a, l, l, o)
  if (/^[a-z]{1,4}$/.test(s) && s.split("").every((c, i) => i === 0 || c > s[i - 1])) return s.split("");
  return null;
}

/** "2.16" bis "2.20" oder "20" → alle Nummern dazwischen; null bei Unsinn. */
function nummernBereich(von: string, bis: string): string[] | null {
  const a = von.split(".");
  let b = bis.split(".");
  if (b.length === 1 && a.length > 1) b = [...a.slice(0, -1), b[0]];
  if (a.length !== b.length) return null;
  if (a.slice(0, -1).join(".") !== b.slice(0, -1).join(".")) return null;
  const start = Number(a.at(-1));
  const ende = Number(b.at(-1));
  if (!Number.isInteger(start) || !Number.isInteger(ende) || ende < start || ende - start >= MAX_BEREICH) return null;
  const praefix = a.slice(0, -1);
  return Array.from({ length: ende - start + 1 }, (_, i) => [...praefix, String(start + i)].join("."));
}

export function aufgabenZerlegen(eingabe: string): Zerlegt {
  const text = eingabe
    .toLowerCase()
    .replace(/[–—]/g, "-")
    .replace(/\s+bis\s+/g, "-")
    .replace(/(?<![a-zäöüß])(und|nr|bsp|beispiele?|aufgaben?|übungen?)(?![a-zäöüß])\.?/g, " ")
    .replace(/[,;/\n\r\t]+/g, " ")
    .replace(/\s*-\s*/g, "-")
    .replace(/(\d)\s*\)/g, "$1")
    .replace(/([a-z])[).]/g, "$1");

  const reihenfolge: string[] = [];
  const teile = new Map<string, Set<string>>();
  const unbekannt: string[] = [];
  let letzte: string | null = null;

  const dazu = (id: string, neueTeile: string[] = []) => {
    if (!teile.has(id)) {
      if (reihenfolge.length >= MAX_BEISPIELE) return;
      teile.set(id, new Set());
      reihenfolge.push(id);
    }
    for (const t of neueTeile) teile.get(id)!.add(t);
    letzte = id;
  };

  for (const wort of text.split(/\s+/).filter(Boolean)) {
    // Nummer, optional mit Teilen: 2.16 · 2.16a · 2.16ab · 2.16a-d
    let m = /^(\d+(?:\.\d+)*)\.?([a-z](?:-[a-z]|[a-z]{0,3}))?$/.exec(wort);
    if (m) {
      const t = m[2] ? teileLesen(m[2]) : [];
      if (t) {
        dazu(m[1], t);
        continue;
      }
    }
    // Bereich von Nummern: 2.16-2.20 · 2.16-20
    m = /^(\d+(?:\.\d+)*)-(\d+(?:\.\d+)*)$/.exec(wort);
    if (m) {
      const liste = nummernBereich(m[1], m[2]);
      if (liste) {
        for (const id of liste) dazu(id);
        continue;
      }
    }
    // nur Buchstaben: gehören zur Nummer davor
    const t = teileLesen(wort);
    if (t && letzte) {
      dazu(letzte, t);
      continue;
    }
    unbekannt.push(wort);
  }

  return {
    beispiele: reihenfolge.map((id) => ({ id, teile: [...teile.get(id)!].sort() })),
    unbekannt,
  };
}

/** Wie viele Beispiele es mindestens braucht (z. B. 80 % von 7 = 6). */
export function noetigeAnzahl(anzahl: number, schwelle = 80) {
  return Math.ceil((anzahl * schwelle) / 100 - 1e-9);
}

/** "2.16 a–d" bzw. "2.16 a, c" bzw. "2.18" */
export function beispielText(b: Beispiel) {
  if (!b.teile.length) return b.id;
  const t = b.teile;
  const durchgehend = t.length > 2 && t.every((x, i) => i === 0 || x.charCodeAt(0) === t[i - 1].charCodeAt(0) + 1);
  return `${b.id} ${durchgehend ? `${t[0]}–${t.at(-1)}` : t.join(", ")}`;
}

/* ------------------------- Freiwillige Bonus-Beispiele ------------------------- */

/** Höchstens so viele Bonus-Stufen pro Blatt (z. B. Plus und Doppel-Plus) */
export const MAX_BONUS = 3;
export const MAX_BELOHNUNG = 30;
export const BELOHNUNG_VORSCHLAEGE = ["Plus", "Doppel-Plus", "Stern", "Mitarbeitsplus"];

/** Kurzform fürs Abzeichen: „Plus“ → „+“, „Doppel-Plus“ → „++“, sonst der Text */
export function belohnungKurz(belohnung: string) {
  const t = belohnung.trim().toLowerCase().replace(/\s+/g, "");
  if (t === "plus" || t === "+") return "+";
  if (t === "doppel-plus" || t === "doppelplus" || t === "++") return "++";
  return belohnung.trim();
}

/**
 * Bonus-Stufen aus dem Formular zerlegen und prüfen. Leere Zeilen fallen weg. Ein Beispiel darf nur einmal vorkommen –
 * entweder Pflicht oder in genau einer Bonus-Stufe (sonst wäre unklar, wofür ein Haken zählt).
 */
export function bonusZerlegen(roh: { belohnung: string; eingabe: string }[], pflichtIds: string[]): { gruppen: BonusGruppe[]; fehler?: string } {
  const vergeben = new Map(pflichtIds.map((id) => [id, "Pflicht"]));
  const gruppen: BonusGruppe[] = [];
  for (const r of roh) {
    const eingabe = r.eingabe.trim();
    if (!eingabe) continue;
    if (gruppen.length >= MAX_BONUS) return { gruppen, fehler: `Höchstens ${MAX_BONUS} Bonus-Stufen.` };
    const belohnung = (r.belohnung.trim() || "Plus").slice(0, MAX_BELOHNUNG);
    const z = aufgabenZerlegen(eingabe);
    if (z.unbekannt.length) return { gruppen, fehler: `Bonus „${belohnung}“: nicht verstanden: „${z.unbekannt.slice(0, 5).join("“, „")}“.` };
    if (!z.beispiele.length) continue;
    for (const b of z.beispiele) {
      const schon = vergeben.get(b.id);
      if (schon) return { gruppen, fehler: `${b.id} kommt doppelt vor (${schon === "Pflicht" ? "ist schon ein Pflicht-Beispiel" : `schon beim Bonus „${schon}“`}). Jedes Beispiel nur einmal.` };
      vergeben.set(b.id, belohnung);
    }
    gruppen.push({ belohnung, eingabe, beispiele: z.beispiele });
  }
  return { gruppen };
}

/** Welche Belohnungen jemand verdient hat: alle Beispiele einer Stufe abgehakt */
export function bonusVerdient(gruppen: BonusGruppe[], erledigt: (id: string) => boolean): string[] {
  return gruppen.filter((g) => g.beispiele.length > 0 && g.beispiele.every((b) => erledigt(b.id))).map((g) => g.belohnung);
}

/** Alle Beispiel-Nummern eines Blatts (Pflicht und Bonus) */
export function alleBeispielIds(blatt: { beispiele: Beispiel[]; bonus?: BonusGruppe[] | null }) {
  return [...blatt.beispiele, ...(blatt.bonus ?? []).flatMap((g) => g.beispiele)].map((b) => b.id);
}
