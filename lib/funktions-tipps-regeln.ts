/**
 * Funktions-Tipps (components/FunktionsTipp.tsx): die reinen Regeln, ohne Datenbank – damit sie sich einfach testen lassen.
 * Gespeichert wird in user.hinweiseGesehen (wie die Kurz-Touren): „tipp-<id>“ = Tipp erledigt (weggeklickt oder ausprobiert),
 * „tippdatum-JJJJMMTT“ = heute wurde schon ein Tipp gezeigt und erledigt (höchstens einer pro Tag).
 */

export const TIPP_IDS = ["tutor", "unklar", "erklaeren", "pruefung", "fehlertraining"] as const;
export type TippId = (typeof TIPP_IDS)[number];
export type TippOrt = "lernseite" | "uebungen";

/** Wie viele Tage ein Konto mindestens alt sein muss, bevor Tipps kommen (vorher läuft die Einführung) */
export const MIN_KONTO_TAGE = 3;

const TAG = "tippdatum-";

export function istTippId(x: unknown): x is TippId {
  return typeof x === "string" && (TIPP_IDS as readonly string[]).includes(x);
}

/** „20261228“ nach Wiener Zeit */
export function tippTag(jetzt: Date): string {
  const t = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Vienna", year: "numeric", month: "2-digit", day: "2-digit" }).format(jetzt);
  return t.replaceAll("-", "");
}

/** Darf dieser Tipp jetzt gezeigt werden? (noch nicht erledigt, heute noch keiner erledigt, Konto alt genug, Einführung vorbei) */
export function tippErlaubt(d: { gesehen: string[]; id: TippId; jetzt: Date; kontoErstellt: Date; tourGesehen: boolean }): boolean {
  if (!d.tourGesehen) return false;
  if (d.gesehen.includes(`tipp-${d.id}`)) return false;
  if (d.gesehen.includes(`${TAG}${tippTag(d.jetzt)}`)) return false;
  const tage = (d.jetzt.getTime() - d.kontoErstellt.getTime()) / 86_400_000;
  return tage >= MIN_KONTO_TAGE;
}

/** Neue Liste nach „Tipp erledigt“: Tipp merken, Tagesmarke von heute setzen, alte Tagesmarken entfernen */
export function tippErledigtListe(gesehen: string[], id: TippId, jetzt: Date): string[] {
  const rest = gesehen.filter((x) => !x.startsWith(TAG) && x !== `tipp-${id}`);
  return [...rest, `tipp-${id}`, `${TAG}${tippTag(jetzt)}`];
}
