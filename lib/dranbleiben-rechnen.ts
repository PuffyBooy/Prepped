/**
 * Etappe 14 „Dranbleiben“: Rechnungen ohne Server-Code – Serie mit Joker-Tag und Lernplan rückwärts ab einer Prüfung.
 * Daten und Speichern: lib/dranbleiben.ts.
 */

export const ZIEL_ARTEN = {
  minuten: { name: "Minuten", einheit: "Min.", stufen: [5, 10, 15, 20, 30, 45, 60], vorgabe: 10 },
  aufgaben: { name: "Aufgaben", einheit: "Aufg.", stufen: [5, 10, 20, 30, 50], vorgabe: 20 },
} as const;
export type ZielArt = keyof typeof ZIEL_ARTEN;
export const istZielArt = (x: unknown): x is ZielArt => typeof x === "string" && Object.hasOwn(ZIEL_ARTEN, x);

/** Datum (JJJJ-MM-TT) um n Tage verschieben */
export function tagPlus(datum: string, n: number): string {
  return new Date(Date.parse(`${datum}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
}

/** Montag der Woche (ISO-Woche: Montag bis Sonntag) */
export function wochenStart(datum: string): string {
  const wt = new Date(`${datum}T00:00:00Z`).getUTCDay(); // 0 = Sonntag
  return tagPlus(datum, -((wt + 6) % 7));
}

export type Serie = {
  /** Tage in Folge mit erreichtem Tagesziel (heute zählt mit, sobald es geschafft ist) */
  tage: number;
  /** Tage, die ein Joker gerettet hat (höchstens einer pro Woche) */
  joker: string[];
  /** Ist der Joker dieser Woche noch frei? */
  jokerFrei: boolean;
};

/**
 * Serie rückwärts ab heute: ein Tag mit erreichtem Ziel zählt; ein verpasster Tag wird von einem Joker überbrückt, wenn in
 * seiner Woche noch keiner verbraucht ist. Heute noch nicht geschafft bricht die Serie nicht (der Tag läuft ja noch).
 * Joker vor dem ersten gezählten Tag (ganz am Anfang der Serie) gelten nicht.
 */
export function serieRechnen(erreicht: Set<string>, heute: string, maxTage = 400): Serie {
  let tag = erreicht.has(heute) ? heute : tagPlus(heute, -1);
  let tage = 0;
  const joker: string[] = [];
  const jokerWochen = new Set<string>();
  // Joker, die (noch) zwischen zwei gezählten Tagen liegen müssen – sonst fallen sie am Ende weg
  let offeneJoker: string[] = [];
  for (let i = 0; i < maxTage; i++) {
    if (erreicht.has(tag)) {
      tage++;
      joker.push(...offeneJoker);
      offeneJoker = [];
    } else {
      const woche = wochenStart(tag);
      if (jokerWochen.has(woche)) break;
      jokerWochen.add(woche);
      offeneJoker.push(tag);
    }
    tag = tagPlus(tag, -1);
  }
  // nicht verbrauchte Joker am Ende zurückgeben (die Wochen sind dann wieder frei)
  for (const j of offeneJoker) jokerWochen.delete(wochenStart(j));
  return { tage, joker, jokerFrei: !jokerWochen.has(wochenStart(heute)) };
}

export type PlanPunkt = { id: string; titel: string; unter: string; href: string };
export type PlanTag = { datum: string; punkte: PlanPunkt[]; wiederholen: boolean; erledigt: boolean };

/** Höchstens so viele Lerntage vor der Prüfung plant man (sonst wird der Plan zu lang zum Abhaken) */
export const MAX_PLAN_TAGE = 42;

/**
 * Lernplan rückwärts: die Lerntage von heute bis zum Tag vor der Prüfung. Der letzte Tag vor der Prüfung ist zum Wiederholen
 * (Probeschularbeit, Fehlerheft); die Punkte (Bereiche der Themen) werden der Reihe nach gleichmäßig auf die Tage davor
 * verteilt. Gibt es mehr Tage als Punkte, bleiben Tage zum Wiederholen dazwischen. Leer, wenn die Prüfung heute oder vorbei ist.
 */
export function planVerteilen(punkte: PlanPunkt[], heute: string, pruefung: string): PlanTag[] {
  const bis = tagPlus(pruefung, -1);
  if (bis < heute) return [];
  const start = heute < tagPlus(bis, -(MAX_PLAN_TAGE - 1)) ? tagPlus(bis, -(MAX_PLAN_TAGE - 1)) : heute;
  const tage: string[] = [];
  for (let d = start; d <= bis; d = tagPlus(d, 1)) tage.push(d);
  // nur ein Tag: alles an diesem Tag
  if (tage.length === 1) return [{ datum: tage[0], punkte, wiederholen: punkte.length === 0, erledigt: false }];
  const lernTage = tage.slice(0, -1);
  const plan: PlanTag[] = lernTage.map((datum) => ({ datum, punkte: [], wiederholen: false, erledigt: false }));
  const n = lernTage.length;
  if (punkte.length >= n) {
    // mehr Punkte als Tage: Blöcke gleicher Größe (die ersten Tage bekommen den Rest)
    const pro = Math.floor(punkte.length / n);
    let rest = punkte.length % n;
    let i = 0;
    for (const t of plan) {
      const k = pro + (rest > 0 ? 1 : 0);
      if (rest > 0) rest--;
      t.punkte = punkte.slice(i, i + k);
      i += k;
    }
  } else {
    // mehr Tage als Punkte: gleichmäßig verteilen, dazwischen Wiederholungstage
    punkte.forEach((p, j) => plan[Math.floor((j * n) / punkte.length)].punkte.push(p));
  }
  for (const t of plan) if (!t.punkte.length) t.wiederholen = true;
  plan.push({ datum: bis, punkte: [], wiederholen: true, erledigt: false });
  return plan;
}

/** Wie weit ist ein Tagesziel? (0–100) */
export function zielProzent(art: ZielArt, menge: number, tag: { aufgaben: number; sekunden: number }): number {
  const ist = art === "minuten" ? Math.floor(tag.sekunden / 60) : tag.aufgaben;
  return menge > 0 ? Math.min(100, Math.round((ist / menge) * 100)) : 0;
}
