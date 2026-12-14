/**
 * „Heute weiß, was gestern war“ (Schalter „heute_gestern“): aus dem letzten Lernen eine persönliche Zeile mit einem
 * Knopf genau dorthin – nur Regeln, keine KI. Ohne Server-Code (Einheitentest tests/einheit/heute-gestern.ts);
 * die Daten holt lib/heute-gestern-daten.ts, die Texte stehen in app/heute-interaktiv-texte.ts.
 *
 * Regeln:
 *   - Quelle ist das jüngste von: Prüfungsmodus-Ergebnis eines Übungssets, offene Fehler (gleiche Quelle/Titel), zuletzt
 *     gelesene Seite – höchstens 30 Tage zurück. Am selben Tag gewinnt eine Übung vor dem Lesen (konkreter).
 *   - Ergebnis-Zahlen nur ab 50 %, sonst freundlich ohne Zahl. Nie „x Tage nicht gelernt“.
 *   - 3+ Tage her: eigener Gruß („Schön, dass du wieder da bist“) und „Zuletzt am Montag …“.
 *   - Nichts mehr offen und heute steht etwas im Lernplan: der Lernplan kommt dazu, der Knopf führt dorthin.
 *   - Gibt es gar nichts: null → die alte Begrüßung bleibt.
 *   - Die Satz-Variante hängt von Person und Tag ab (bleibt den Tag über gleich).
 */
import type { HEUTE_INTERAKTIV } from "@/app/heute-interaktiv-texte";

type Texte = (typeof HEUTE_INTERAKTIV)["de"]["gestern"];

export type GesternEingabe = {
  /** heute in Wien (JJJJ-MM-TT) */
  heute: string;
  /** für die Wahl der Satz-Variante (z. B. die Nutzer-id) */
  wer: string;
  versuch: { setId: number; titel: string; fach: string; richtig: number; gesamt: number; tag: string; offen: number } | null;
  fehler: { titel: string; fach: string; offen: number; tag: string } | null;
  seite: { bereich: string; thema: string; href: string; tag: string } | null;
  planHeute: { titel: string; href: string; mehr: number } | null;
  /** Schalter „fehler_training“ an: „Die offenen üben“ führt ins Training */
  training: boolean;
};

export type GesternZeile = { gruss: string | null; text: string; knopf: { href: string; text: string } | null; art: "versuch" | "fehler" | "seite" | "plan" };

/** so weit zurück schaut die Zeile */
export const MAX_TAGE = 30;
/** ab so vielen Tagen Abstand: „Schön, dass du wieder da bist“ */
export const PAUSE_TAGE = 3;
/** geschätzte Minuten pro offener Aufgabe */
const MIN_PRO_AUFGABE = 1.5;

/** Tage zwischen zwei Daten (JJJJ-MM-TT) */
export function tageZwischen(von: string, bis: string): number {
  return Math.round((Date.parse(`${bis}T00:00:00Z`) - Date.parse(`${von}T00:00:00Z`)) / 86_400_000);
}

/** kleine, stabile Zahl aus einem Text (für die Satz-Variante) */
function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export const minutenFuer = (offen: number) => Math.max(1, Math.ceil(offen * MIN_PRO_AUFGABE));

const kurz = (t: string, n = 60) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);

export function gesternZeile(e: GesternEingabe, t: Texte, datumKurz: (tag: string) => string): GesternZeile | null {
  const n = hash(`${e.wer}|${e.heute}`);
  const wahl = <T>(liste: readonly T[]) => liste[n % liste.length];
  const gueltig = (tag: string | undefined) => tag !== undefined && tageZwischen(tag, e.heute) >= 0 && tageZwischen(tag, e.heute) <= MAX_TAGE;
  const versuch = e.versuch && gueltig(e.versuch.tag) ? e.versuch : null;
  // Fehler derselben Übung zählen zum Versuch
  const fehler = e.fehler && gueltig(e.fehler.tag) && e.fehler.offen > 0 && !(versuch && versuch.titel === e.fehler.titel && versuch.tag >= e.fehler.tag) ? e.fehler : null;
  const seite = e.seite && gueltig(e.seite.tag) ? e.seite : null;
  const plan = e.planHeute;
  const fehlerKnopf = (fach: string, offen: number) => ({ href: `${e.training ? "/uebungen/fehlerheft/training" : "/uebungen/fehlerheft"}${fach ? `?fach=${encodeURIComponent(fach)}` : ""}`, text: t.knopfOffen(offen) });

  // jüngste Quelle; bei gleichem Tag: Versuch > Fehler > Seite
  const kandidaten = [
    versuch && { art: "versuch" as const, tag: versuch.tag, rang: 0 },
    fehler && { art: "fehler" as const, tag: fehler.tag, rang: 1 },
    seite && { art: "seite" as const, tag: seite.tag, rang: 2 },
  ].filter((x): x is { art: "versuch" | "fehler" | "seite"; tag: string; rang: number } => Boolean(x));
  kandidaten.sort((a, b) => (a.tag === b.tag ? a.rang - b.rang : a.tag < b.tag ? 1 : -1));
  const letzte = kandidaten[0];

  if (!letzte) {
    if (!plan) return null;
    return { gruss: null, text: t.plan(kurz(plan.titel), plan.mehr), knopf: { href: plan.href, text: t.knopfPlan }, art: "plan" };
  }

  const abstand = tageZwischen(letzte.tag, e.heute);
  const pause = abstand >= PAUSE_TAGE;
  const wann = pause ? t.zuletzt(abstand < 7 ? t.wochentage[new Date(`${letzte.tag}T00:00:00Z`).getUTCDay()] : datumKurz(letzte.tag)) : t.wann(abstand);
  const gruss = pause ? wahl(t.pauseGruss) : null;
  // nichts offen: der Lernplan von heute darf dazu
  const mitPlan = (text: string, knopf: GesternZeile["knopf"]): Pick<GesternZeile, "text" | "knopf"> => (plan ? { text: `${text} ${t.plan(kurz(plan.titel), plan.mehr)}`, knopf: { href: plan.href, text: t.knopfPlan } } : { text, knopf });

  if (letzte.art === "versuch" && versuch) {
    const titel = kurz(versuch.titel);
    const zahl = versuch.gesamt > 0 && versuch.richtig / versuch.gesamt >= 0.5;
    if (versuch.offen > 0) {
      const min = t.minuten(minutenFuer(versuch.offen));
      const text = zahl ? wahl(t.ergebnisOffen)(wann, titel, versuch.richtig, versuch.gesamt, versuch.offen, min) : wahl(t.ohneZahlOffen)(wann, titel, versuch.offen, min);
      return { gruss, text, knopf: fehlerKnopf(versuch.fach, versuch.offen), art: "versuch" };
    }
    const text = zahl ? wahl(t.ergebnisFertig)(wann, titel, versuch.richtig, versuch.gesamt) : t.ohneZahlFertig(wann, titel);
    return { gruss, ...mitPlan(text, zahl ? { href: "/uebungen/neu", text: t.knopfNeu } : { href: `/uebungen/${versuch.setId}`, text: t.knopfSet }), art: "versuch" };
  }
  if (letzte.art === "fehler" && fehler) {
    const text = wahl(t.ohneZahlOffen)(wann, kurz(fehler.titel), fehler.offen, t.minuten(minutenFuer(fehler.offen)));
    return { gruss, text, knopf: fehlerKnopf(fehler.fach, fehler.offen), art: "fehler" };
  }
  if (seite) {
    return { gruss, ...mitPlan(wahl(t.seite)(wann, kurz(seite.bereich), kurz(seite.thema, 40)), { href: seite.href, text: t.knopfWeiter }), art: "seite" };
  }
  return null;
}
