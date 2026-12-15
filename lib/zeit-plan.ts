/**
 * Schalter „zeit_plan“: „Wie viel Zeit hast du heute?“ → ein Plan aus 3–5 kurzen Schritten quer über die Fächer.
 * Reine Regeln ohne Server-Code (auch im Browser nutzbar); die Daten sammelt lib/dranbleiben-heute.ts, die Karte zeigt
 * app/ZeitPlan.tsx. Ohne KI.
 *
 * Bausteine (je höchstens einer, die Daten entscheiden, was es gibt):
 *   fehler      fällige Fehler aus dem Fehlerheft (Üben)             – Fehler-Training bzw. Kurz-Revanche auf „Heute“
 *   wiederholen Vokabeln, die heute fällig sind, sonst Lernkarten/Seite eines zuletzt gelernten Themas (Wiederholen)
 *   lesen       eine Lernseite zur nächsten Prüfung – zuerst eine, die noch nie offen war (Lesen)
 *   lesen2      nur bei 60 Minuten: eine Lernseite zur zweiten Prüfung (anderes Fach, falls möglich)
 *   quiz        kurze Abschluss-Übung zum Festigen: Übungen/Probetest eines Prüfungsthemas, sonst das letzte Übungsset
 * Reihenfolge wechselt Üben, Wiederholen und Lesen ab. Wie viele Schritte: 10 Min → 3, 25 Min → 4, 60 Min → 5.
 * Fehlt ein Baustein, fällt er weg; passt nicht alles hinein, fällt zuerst das weg, was am wenigsten dringend ist
 * (Rang unten). Die Minuten ergeben zusammen genau die gewählte Zeit (der Rest geht an die Lernseite).
 */

export const ZEIT_STUFEN = [10, 25, 60] as const;
export type ZeitStufe = (typeof ZEIT_STUFEN)[number];
export const ZEIT_VORGABE: ZeitStufe = 25;
/** Cookie mit der zuletzt gewählten Zeit (der Server liest es fürs erste Anzeigen) */
export const ZEIT_COOKIE = "zeit_plan_min";
/** Unter diesem Schlüssel steht im Browser, was im Plan eines Tages abgehakt ist */
export const planSchluessel = (tag: string) => `prepped-zeitplan-${tag}`;

export const istZeitStufe = (x: unknown): x is ZeitStufe => ZEIT_STUFEN.includes(Number(x) as ZeitStufe);

export type SchrittArt = "fehler" | "vokabeln" | "wiederholen" | "lesen" | "quiz";
/** Was man dabei tut – für die Abwechslung (und ein kleines Zeichen in der Karte) */
export type Tun = "ueben" | "wiederholen" | "lesen";

export type Baustein = {
  art: SchrittArt;
  /** Fachname („Englisch“), leer = gemischt */
  fach: string;
  /** Thema/Seite bzw. Set, um das es geht */
  titel: string;
  href: string;
  /** Anzahl (Fehler, Vokabeln) */
  anzahl?: number;
  /** Lernseite: noch nie offen */
  neu?: boolean;
};

export type Bausteine = { fehler: Baustein | null; wiederholen: Baustein | null; lesen: Baustein | null; lesen2: Baustein | null; quiz: Baustein | null };

export type PlanSchritt = Baustein & { id: string; minuten: number; tun: Tun };

type Platz = keyof Bausteine;
/** Grund-Minuten je Platz und Zeit (0 = gibt es bei dieser Zeit nicht) */
const MINUTEN: Record<ZeitStufe, Record<Platz, number>> = {
  10: { fehler: 2, wiederholen: 3, lesen: 5, lesen2: 0, quiz: 2 },
  25: { fehler: 2, wiederholen: 8, lesen: 10, lesen2: 0, quiz: 5 },
  60: { fehler: 5, wiederholen: 10, lesen: 20, lesen2: 15, quiz: 10 },
};
const ANZAHL: Record<ZeitStufe, number> = { 10: 3, 25: 4, 60: 5 };
/** Reihenfolge in der Karte (Üben → Wiederholen/Lesen abwechselnd → Üben) */
const REIHE: Record<ZeitStufe, Platz[]> = {
  10: ["fehler", "wiederholen", "lesen", "quiz"],
  25: ["fehler", "wiederholen", "lesen", "quiz"],
  60: ["fehler", "lesen", "wiederholen", "lesen2", "quiz"],
};
/** Was bleibt, wenn nicht alles Platz hat (vorne = wichtiger) */
const RANG: Platz[] = ["lesen", "fehler", "wiederholen", "quiz", "lesen2"];

const TUN: Record<SchrittArt, Tun> = { fehler: "ueben", quiz: "ueben", vokabeln: "wiederholen", wiederholen: "wiederholen", lesen: "lesen" };

/** Der Plan für eine Zeit. Weniger als 2 Schritte = kein Plan (dann helfen „Erste Schritte“ und „Weiterlernen“ mehr). */
export function planBauen(b: Bausteine, zeit: ZeitStufe): PlanSchritt[] {
  const min = MINUTEN[zeit];
  const da = RANG.filter((p) => b[p] && min[p] > 0).slice(0, ANZAHL[zeit]);
  const plaetze = REIHE[zeit].filter((p) => da.includes(p));
  if (plaetze.length < 2) return [];
  const schritte: PlanSchritt[] = plaetze.map((p) => {
    const x = b[p]!;
    return { ...x, id: `${p}:${x.href}`, minuten: min[p], tun: TUN[x.art] };
  });
  // genau auf die gewählte Zeit auffüllen: der Rest geht an die (erste) Lernseite, sonst an den längsten Schritt
  const rest = zeit - schritte.reduce((s, x) => s + x.minuten, 0);
  const ziel = schritte.find((x) => x.art === "lesen") ?? schritte.reduce((a, x) => (x.minuten > a.minuten ? x : a));
  ziel.minuten = Math.max(1, ziel.minuten + rest);
  return schritte;
}

/** Alle drei Pläne auf einmal (die Karte wechselt im Browser ohne Neuladen) */
export function alleZeitPlaene(b: Bausteine): Record<ZeitStufe, PlanSchritt[]> {
  return { 10: planBauen(b, 10), 25: planBauen(b, 25), 60: planBauen(b, 60) };
}
