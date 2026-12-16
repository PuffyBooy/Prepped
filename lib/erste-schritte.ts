import "server-only";
/**
 * „Erste Schritte“ auf Heute (Schüler:innen, components/ErsteSchritte.tsx): welche der vier Schritte schon erledigt sind.
 * Reihenfolge auf Heute (PA-005): Lernseite aus dem Heft → Prüfung → erste Fragen → Klasse.
 *   foto     – mit „Selbst bauen“ (selbstBauen = true): eine eigene Lernseite gebaut (Thema gehört der Person, privat oder
 *              in einer Lerngruppe, mit mindestens einer Seite). Ohne „Selbst bauen“ wie bisher: Mitschrift oder eigenes
 *              Material hochgeladen.
 *   pruefung – eine Prüfung eingetragen oder eine kommende Prüfung (z. B. von der Klasse) in Sicht
 *   uebung   – erste Fragen beantwortet: ein Übungsset gebaut, eine Aufgabe auf einer Lernseite ausgewertet
 *              (aufgabe_antwort, Fehlerheft) oder der Kurz-Check in der Vorschau der eigenen Seite („erste-fragen“ in
 *              user.hinweise_gesehen, app/erste-seite/aktionen.ts ersteFragenBeantwortet)
 *   klasse   – in einer Klasse oder Gruppe mit Lehrkraft (lib/kurse.ts hatLehrkraft). Eine reine Lerngruppe ohne
 *              Lehrkraft zählt nicht: dort gibt es keine Prüfungen und Abgaben der Schule.
 * Ausgeblendet: „erste-schritte“ in user.hinweise_gesehen (oder „*“ wie bei den Seiten-Touren älterer Accounts).
 */
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { hatLehrkraft } from "@/lib/kurse";

export const ERSTE_SCHRITTE_ID = "erste-schritte";
/** Kurz-Check o. ä. beantwortet (auch in der Vorschau der eigenen Seite, wo nichts ins Fehlerheft geht) */
export const ERSTE_FRAGEN_ID = "erste-fragen";
/** Karte „Deine Seite … ist fertig“ auf Heute weggeklickt */
export const SEITE_FERTIG_WEG_ID = "seite-fertig-weg";

export type ErsteSchritteStand = {
  klasse: boolean;
  foto: boolean;
  uebung: boolean;
  pruefung: boolean;
  ausgeblendet: boolean;
  /** älteres Konto („*“ in hinweise_gesehen): keine Einstiegs-Karten */
  alt: boolean;
  /** Karte „Deine Seite … ist fertig“ weggeklickt */
  fertigKarteWeg: boolean;
};

export async function ersteSchritteStand(
  userId: string,
  { sets, kommendePruefungen, selbstBauen = false }: { sets: number; kommendePruefungen: number; selbstBauen?: boolean },
): Promise<ErsteSchritteStand> {
  const [klasse, [z]] = await Promise.all([
    hatLehrkraft(userId),
    db
      .select({
        hinweise: user.hinweiseGesehen,
        foto: selbstBauen
          ? sql<boolean>`exists (select 1 from thema_info ti join stoff_seite s on s.thema_id = ti.thema_id where ti.besitzer_id = ${userId} and (ti.privat or ti.klasse_id is not null))`
          : sql<boolean>`(exists (select 1 from mitschrift m where m.user_id = ${userId}) or exists (select 1 from material x where x.besitzer_id = ${userId}))`,
        eigene: sql<boolean>`exists (select 1 from pruefung p where p.nur_fuer = ${userId})`,
        beantwortet: sql<boolean>`(exists (select 1 from aufgabe_antwort a where a.user_id = ${userId}) or exists (select 1 from fehlerheft f where f.user_id = ${userId}))`,
      })
      .from(user)
      .where(eq(user.id, userId)),
  ]);
  const hinweise = z?.hinweise ?? [];
  return {
    klasse,
    foto: Boolean(z?.foto),
    uebung: sets > 0 || Boolean(z?.beantwortet) || hinweise.includes(ERSTE_FRAGEN_ID),
    pruefung: Boolean(z?.eigene) || kommendePruefungen > 0,
    ausgeblendet: !z || hinweise.includes("*") || hinweise.includes(ERSTE_SCHRITTE_ID),
    alt: !z || hinweise.includes("*"),
    fertigKarteWeg: hinweise.includes(SEITE_FERTIG_WEG_ID),
  };
}

/** Eintrag in hinweise_gesehen setzen – nur, wenn er noch fehlt (sonst ändert das Update nichts) */
export async function schrittMerken(userId: string, id: typeof ERSTE_FRAGEN_ID | typeof SEITE_FERTIG_WEG_ID) {
  await db
    .update(user)
    .set({ hinweiseGesehen: sql`${user.hinweiseGesehen} || ${JSON.stringify([id])}::jsonb` })
    .where(and(eq(user.id, userId), sql`not (${user.hinweiseGesehen} ? ${id})`));
}
