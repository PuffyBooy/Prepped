/**
 * Reine Regeln (ohne Datenbank, ohne KI) für zwei Schalter aus „Prepped arbeitet mit dir“:
 *
 * „naechster_schritt“ – die Ergebniskarte am Ende eines Übungssets, Quiz-Blocks, Fehler-Trainings oder einer
 * Probeschularbeit zeigt genau EINEN Vorschlag mit Knopf:
 *   alles richtig            → „Nächstes Thema: …“ (oder ein anderes Ziel, falls es kein nächstes Thema gibt)
 *   knapp (1 Fehler / ≥ 85 %) → „Nochmal mit neuen Zahlen“ (wenn das geht)
 *   sonst Fehler da          → „2 Fehler sind im Fehlerheft – 5 Min. wiederholen“ (Fehler-Training, falls an)
 * Das nächste Thema: zuerst ein Thema, das laut Wissenslandkarte eines der aktuellen Themen voraussetzt, sonst das
 * Thema nach dem letzten aktuellen in der Reihenfolge des Fachs.
 *
 * „selbst_einschaetzen“ – vorher 😬 / 🙂 / 😎, nachher der Vergleich mit dem Ergebnis.
 *
 * Kein "server-only": die Ergebniskarten im Browser rechnen damit. Tests: tests/einheit/naechster-schritt.ts
 */
import { bloeckeFlach, lueckenTeilen, type SeitenBlock } from "@/lib/bloecke";

/* ------------------------------ Nächster Schritt ------------------------------ */

export type Ziel = { titel: string; href: string; art: "thema" | "set" };

export type Vorschlag =
  | { art: "fehler"; fehler: number; minuten: number; href: string; training: boolean }
  | { art: "weiter"; ziel: Ziel }
  | { art: "nochmal"; neueZahlen: boolean };

export type VorschlagEingabe = {
  richtig: number;
  gesamt: number;
  /** nächstes Thema (oder anderes Ziel) bei 100 % */
  ziel?: Ziel | null;
  /** wohin mit den Fehlern (Fehler-Training oder Fehlerheft); null = Fehlerheft aus */
  fehlerHref?: string | null;
  /** führt fehlerHref ins Fehler-Training (sonst ins Fehlerheft)? */
  training?: boolean;
  /** kann man die Runde gleich nochmal machen? */
  nochmal?: boolean;
  /** … und kommen dabei neue Zahlen? */
  neueZahlen?: boolean;
};

/** Wie lange das Wiederholen ungefähr dauert: 2,5 Minuten je Fehler, mindestens 5, höchstens 20 */
export function wiederholMinuten(fehler: number): number {
  return Math.min(20, Math.max(5, Math.round(fehler * 2.5)));
}

/** „Knapp“: nur ein Fehler oder mindestens 85 % richtig */
export function istKnapp(richtig: number, gesamt: number): boolean {
  const fehler = gesamt - richtig;
  return fehler > 0 && (fehler === 1 || richtig / gesamt >= 0.85);
}

/** Genau ein Vorschlag (oder keiner, wenn nichts passt) */
export function vorschlagWaehlen(e: VorschlagEingabe): Vorschlag | null {
  const gesamt = Math.max(0, Math.trunc(e.gesamt));
  const richtig = Math.min(gesamt, Math.max(0, Math.trunc(e.richtig)));
  if (gesamt === 0) return null;
  const fehler = gesamt - richtig;
  if (fehler === 0) return e.ziel ? { art: "weiter", ziel: e.ziel } : null;
  if (istKnapp(richtig, gesamt) && e.nochmal) return { art: "nochmal", neueZahlen: Boolean(e.neueZahlen) };
  if (e.fehlerHref) return { art: "fehler", fehler, minuten: wiederholMinuten(fehler), href: e.fehlerHref, training: Boolean(e.training) };
  if (e.nochmal) return { art: "nochmal", neueZahlen: Boolean(e.neueZahlen) };
  return null;
}

export type Kante = { themaId: string; brauchtId: string };

/**
 * Das nächste Thema nach den aktuellen (Ids „fach/thema“). reihenfolge = die Themen des Fachs, wie die Person sie sieht.
 * 1. Wissenslandkarte: das erste Thema (in der Reihenfolge), das eines der aktuellen voraussetzt
 * 2. sonst das Thema direkt nach dem letzten aktuellen
 */
export function naechstesThemaWaehlen(reihenfolge: string[], aktuell: string[], kanten: Kante[] = []): string | null {
  const jetzt = new Set(aktuell.filter((id) => reihenfolge.includes(id)));
  if (!jetzt.size) return null;
  const aufbauend = new Set(kanten.filter((k) => jetzt.has(k.brauchtId) && !jetzt.has(k.themaId)).map((k) => k.themaId));
  const ausKarte = reihenfolge.find((id) => aufbauend.has(id));
  if (ausKarte) return ausKarte;
  const letzter = Math.max(...[...jetzt].map((id) => reihenfolge.indexOf(id)));
  return reihenfolge.slice(letzter + 1).find((id) => !jetzt.has(id)) ?? null;
}

/* ------------------------------ Ende eines Übungssets (Übungsmodus) ------------------------------ */

/**
 * Wie viele Aufgaben jeder Baustein beim „Prüfen“ meldet – nur Bausteine, die alles auf einmal auswerten. Andere
 * (Vokabeln, Aufgaben mit Selbsteinschätzung, In eigenen Worten, Lernkarten …) zählen für „fertig“ nicht mit.
 */
export function erwarteteAufgaben(bloecke: SeitenBlock[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const b of bloeckeFlach(bloecke)) {
    const n =
      b.typ === "quiz"
        ? b.fragen.length
        : b.typ === "lueckentext"
          ? lueckenTeilen(b.text).filter((t) => t.art === "luecke").length
          : b.typ === "zuordnen"
            ? b.paare.length
            : b.typ === "reihenfolge"
              ? b.schritte.filter((s) => s.trim()).length >= 2
                ? 1
                : 0
              : b.typ === "richtigfalsch"
                ? b.aussagen.length
                : b.typ === "rechnen" || b.typ === "fehlersuche"
                  ? b.aufgaben.length
                  : 0;
    if (n > 0) m.set(b.id, n);
  }
  return m;
}

/**
 * Ist eine Runde im Übungsmodus fertig – hat jeder auswertbare Baustein alle Aufgaben gemeldet? Dann das Ergebnis
 * (nur diese Bausteine, je Aufgabe die letzte Meldung, ohne Varianten aus „Anpassen“). Sonst null.
 */
export function rundeFertig(erwartet: Map<string, number>, ergebnisse: Iterable<{ blockId: string; nr: number; richtig: boolean; variante?: boolean }>): { richtig: number; gesamt: number } | null {
  if (!erwartet.size) return null;
  const je = new Map<string, Map<number, boolean>>();
  for (const e of ergebnisse) {
    if (e.variante || !erwartet.has(e.blockId)) continue;
    const m = je.get(e.blockId) ?? new Map<number, boolean>();
    m.set(e.nr, e.richtig);
    je.set(e.blockId, m);
  }
  let richtig = 0;
  let gesamt = 0;
  for (const [id, n] of erwartet) {
    const m = je.get(id);
    if (!m || m.size < n) return null;
    gesamt += m.size;
    for (const ok of m.values()) if (ok) richtig++;
  }
  return { richtig, gesamt };
}

/* ------------------------------ Vorher schätzen, nachher staunen ------------------------------ */

export const GEFUEHLE = ["unsicher", "mittel", "sicher"] as const;
export type Gefuehl = (typeof GEFUEHLE)[number];
export const GEFUEHL_EMOJI: Record<Gefuehl, string> = { unsicher: "😬", mittel: "🙂", sicher: "😎" };

export function istGefuehl(x: unknown): x is Gefuehl {
  return typeof x === "string" && (GEFUEHLE as readonly string[]).includes(x);
}

/** unterschaetzt: kann mehr als gedacht · passt: gut eingeschätzt · ueberschaetzt: Fehler anschauen */
export type Vergleich = "unterschaetzt" | "passt" | "ueberschaetzt";

/** Einschätzung gegen Ergebnis: ab 75 % gilt „gut“, unter 50 % „schwach“, dazwischen „mittel“ */
export function einschaetzungVergleichen(g: Gefuehl, richtig: number, gesamt: number): Vergleich | null {
  if (gesamt <= 0) return null;
  const q = Math.max(0, Math.min(1, richtig / gesamt));
  const ergebnis = q >= 0.75 ? 2 : q >= 0.5 ? 1 : 0;
  const erwartet = g === "sicher" ? 2 : g === "mittel" ? 1 : 0;
  // 🙂 und 7 von 8 ist kein „unterschätzt“ – erst ganz oben (alles oder fast alles richtig)
  if (g === "mittel" && ergebnis === 2) return q >= 0.9 ? "unterschaetzt" : "passt";
  return ergebnis > erwartet ? "unterschaetzt" : ergebnis < erwartet ? "ueberschaetzt" : "passt";
}
