import "server-only";
import type { ThemaZurWahl } from "@/components/PruefungThemenWahl";
import { tageBis } from "@/lib/erinnerungen";
import type { faecherLesen } from "@/lib/inhalte";
import { prepPunkte, type PrepPunkt } from "@/lib/lernplan";
import type { Pruefung } from "@/lib/pruefungen";
import { heuteInWien } from "@/lib/zeit";

/**
 * Etappe 5 · Prüfungskalender in Gruppen (Schalter „pruefungskalender“): Countdown, Monatsansicht und „Mein Lernplan“
 * pro Prüfung oben auf der Gruppenseite (components/GruppenKalender.tsx). Die Prüfungen kommen wie bisher aus
 * pruefungenLesen (lib/pruefungen.ts), der Lernplan aus lib/lernplan.ts – hier nur, was der Kalender dazu braucht:
 * - welche Themen man beim Eintragen einer Gruppen-Prüfung ankreuzen darf (und die Prüfung dieser Auswahl am Server)
 * - die kommenden Prüfungen mit Tagen bis dahin und den Punkten der Checkliste
 * Die Rechte (wer eintragen darf) prüft weiter lib/gruppen.ts (gruppePruefen „pruefungen“).
 */

type Faecher = Awaited<ReturnType<typeof faecherLesen>>;
type Infos = Map<string, { klasseId: number | null }>;

/**
 * Themen, die man für eine Prüfung der Gruppe auswählen kann: sichtbarer Stoff, den die Person sieht (faecher mit ihren
 * Rechten gelesen), ohne Nachschlage-Themen und ohne Lernstoff ANDERER Gruppen (der gehört nicht in diese Gruppe).
 */
export function themenZurWahl(faecher: Faecher, infos: Infos, klasseId: number): ThemaZurWahl[] {
  return faecher.flatMap((f) =>
    f.themen
      .filter((t) => t.sichtbar && !t.nachschlagen)
      .filter((t) => {
        const g = infos.get(t.id)?.klasseId ?? null;
        return g === null || g === klasseId;
      })
      .map((t) => ({ fach: f.slug, slug: t.slug, titel: t.titel, gruppe: infos.get(t.id)?.klasseId === klasseId })),
  );
}

/** Auswahl aus dem Formular am Server prüfen: nur Themen aus themenZurWahl im gewählten Fach, ohne Doppelte, höchstens 30 */
export function pruefungsThemenAuswahl(roh: unknown[], erlaubt: ThemaZurWahl[], fach: string): string[] {
  const gueltig = new Set(erlaubt.filter((t) => t.fach === fach).map((t) => t.slug));
  return [...new Set(roh.filter((x): x is string => typeof x === "string" && gueltig.has(x)))].slice(0, 30);
}

export type KalenderPruefung = {
  id: string;
  titel: string;
  art: string;
  fachName: string;
  datum: string;
  /** Tage bis zur Prüfung (0 = heute) */
  tage: number;
  punkte: PrepPunkt[];
};

/** Die kommenden Prüfungen (nächste zuerst) für den Kalender – Themen schon mit den Rechten der Person aufgelöst */
export function kalenderPruefungen(kommend: Pruefung[]): KalenderPruefung[] {
  const heute = heuteInWien();
  return kommend.map((p) => ({ id: p.id, titel: p.titel, art: p.art, fachName: p.fachName, datum: p.datum, tage: tageBis(p.datum, heute), punkte: prepPunkte(p) }));
}

/** „heute“, „morgen“, „noch 5 Tage“ */
export function countdownText(tage: number): string {
  if (tage <= 0) return "heute";
  if (tage === 1) return "morgen";
  return `noch ${tage} Tage`;
}

export type KalenderTag = { datum: string; tag: number; imMonat: boolean; heute: boolean };
export type KalenderMonat = { titel: string; wochen: KalenderTag[][] };

const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Monatsblatt (Montag zuerst) für den Monat, in dem das Datum liegt */
export function monatsblatt(datum: string, heute: string = heuteInWien()): KalenderMonat {
  const [j, m] = datum.split("-").map(Number);
  const erster = Date.UTC(j, m - 1, 1);
  const tage = new Date(Date.UTC(j, m, 0)).getUTCDate();
  const versatz = (new Date(erster).getUTCDay() + 6) % 7; // Montag = 0
  const start = erster - versatz * 86_400_000;
  const anzahl = Math.ceil((versatz + tage) / 7) * 7;
  const zellen: KalenderTag[] = Array.from({ length: anzahl }, (_, i) => {
    const d = iso(start + i * 86_400_000);
    return { datum: d, tag: Number(d.slice(8)), imMonat: d.slice(0, 7) === datum.slice(0, 7), heute: d === heute };
  });
  const titel = new Date(erster + 12 * 3_600_000).toLocaleDateString("de-AT", { month: "long", year: "numeric", timeZone: "UTC" });
  return { titel, wochen: Array.from({ length: anzahl / 7 }, (_, w) => zellen.slice(w * 7, w * 7 + 7)) };
}

/** Diesen Monat und – wenn dort eine Prüfung liegt – den nächsten */
export function kalenderMonate(pruefungen: { datum: string }[], heute: string = heuteInWien()): KalenderMonat[] {
  const [j, m] = heute.split("-").map(Number);
  const naechster = iso(Date.UTC(j, m, 1));
  const monate = [monatsblatt(heute, heute)];
  if (pruefungen.some((p) => p.datum.slice(0, 7) === naechster.slice(0, 7))) monate.push(monatsblatt(naechster, heute));
  return monate;
}
