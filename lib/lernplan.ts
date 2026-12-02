/**
 * Lernplan zu einer Prüfung – an EINER Stelle, damit Checkliste (components/PrepListe.tsx), „Mein Lernplan“ im
 * Prüfungskalender der Gruppe (components/MeinLernplan.tsx) und die Erinnerungs-Mail (lib/erinnerungen.ts lernplanZeilen)
 * gleich rechnen:
 * - Punkte: ein Punkt pro Bereich der Prüfungsthemen (ohne Nachschlage-Themen wie die Formelsammlung). Das gilt für
 *   allgemeinen Stoff genauso wie für den Lernstoff einer Gruppe (thema_info.klasse_id) – pruefungenLesen löst die Themen
 *   mit den Rechten der Person auf, Gruppen-Lernstoff sehen dabei nur die Mitglieder.
 * - Plan: die offenen Punkte gleichmäßig auf die Tage bis zur Prüfung verteilen; der letzte Tag bleibt zum Wiederholen.
 * Abgehakt wird nur im Browser (localStorage, Schlüssel checklisteSchluessel) – am Server liegt kein Lernfortschritt.
 * Ohne Server-Code: auch im Browser nutzbar.
 */
import type { Pruefung } from "@/lib/pruefungen";

export type PrepPunkt = { id: string; titel: string; unter: string; href: string };

/** Unter diesem Schlüssel steht im Browser, was in der Checkliste einer Prüfung abgehakt ist */
export const checklisteSchluessel = (pruefungId: string) => `prepped-liste-${pruefungId}`;

/** Die Punkte der Checkliste: ein Punkt pro Bereich der Prüfungsthemen (ohne Nachschlage-Themen) */
export function prepPunkte(p: Pick<Pruefung, "themen">): PrepPunkt[] {
  return p.themen
    .filter((t) => !t.nachschlagen)
    .flatMap((t) => t.bereiche.map((b) => ({ id: b.id, titel: b.titel, unter: t.titel, href: `/${b.fach}/${b.thema}/${b.slug}` })));
}

/** Wie viele offene Punkte pro Tag, wenn bis zum Vortag alles durch sein soll (null = kein Lerntag mehr übrig) */
export function proTagFuer(offen: number, tage: number): number | null {
  if (tage < 2) return null;
  return Math.max(1, Math.ceil(offen / (tage - 1)));
}

export type Lernplan = {
  fertig: number;
  offen: number;
  prozent: number;
  /** der erste offene Punkt */
  naechster: PrepPunkt | null;
  /** Punkte pro Tag (0 = kein Lernplan, z. B. Prüfung morgen oder unbekannte Tage) */
  proTag: number;
  /** die Punkte für heute */
  heute: PrepPunkt[];
};

/** Lernplan für eine Person: was ist abgehakt, was ist heute dran? tage = Tage bis zur Prüfung (undefined = ohne Plan) */
export function lernplanRechnen(punkte: PrepPunkt[], erledigt: Set<string>, tage?: number): Lernplan {
  const offenePunkte = punkte.filter((p) => !erledigt.has(p.id));
  const fertig = punkte.length - offenePunkte.length;
  const proTag = tage !== undefined ? (proTagFuer(offenePunkte.length, tage) ?? 0) : 0;
  return {
    fertig,
    offen: offenePunkte.length,
    prozent: punkte.length ? Math.round((fertig / punkte.length) * 100) : 0,
    naechster: offenePunkte[0] ?? null,
    proTag,
    heute: offenePunkte.slice(0, proTag),
  };
}
