import "server-only";
/**
 * Texte der Schüler:innen aus Schreibaufgaben (Baustein „schreiben“) für die Lehrkraft.
 * Die Tabelle hat RLS (nur die Person selbst und der Admin); die Lehrkraft liest hier über die App –
 * nur Texte zu Lernseiten, die sie bearbeiten darf (darfThemaBearbeiten), und nur von Schüler:innen.
 */
import { and, desc, eq, gte, inArray, isNotNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { schreibversuch, user } from "@/lib/db/schema";
import { alsSystem } from "@/lib/db/rls";
import type { AktuellerNutzer } from "@/lib/session";
import { darfThemaBearbeiten, seiteLesen } from "@/lib/stoff";
import type { Korrektur } from "@/app/uebungen/lernhilfen";

/** Wie lange Texte aufgehoben werden (danach löscht das Aufräumen sie) */
export const TEXTE_AUFBEWAHRUNG_MONATE = 12;

export type TextEintrag = { id: number; name: string; text: string; korrektur: Korrektur; punkte: number; maxPunkte: number; am: Date };
export type TextGruppe = { seiteId: number; seiteTitel: string; themaId: string; slug: string; aufgaben: { blockId: string; titel: string; texte: TextEintrag[] }[] };

export async function texteFuerLehrkraft(ich: AktuellerNutzer): Promise<TextGruppe[]> {
  return alsSystem(async () => {
    const seiten = await db
      .selectDistinct({ seiteId: schreibversuch.seiteId })
      .from(schreibversuch)
      .where(and(isNotNull(schreibversuch.seiteId), gte(schreibversuch.erstelltAm, sql`now() - interval '180 days'`)));
    const erlaubt: { id: number; titel: string; themaId: string; slug: string; aufgaben: Map<string, string> }[] = [];
    for (const { seiteId } of seiten) {
      const s = seiteId ? await seiteLesen(seiteId) : null;
      if (!s || !(await darfThemaBearbeiten(ich, s.themaId))) continue;
      const aufgaben = new Map(s.bloecke.filter((b) => b.typ === "schreiben").map((b) => [b.id, b.typ === "schreiben" ? b.titel || b.auftrag.slice(0, 80) : ""]));
      erlaubt.push({ id: s.id, titel: s.titel, themaId: s.themaId, slug: s.slug, aufgaben });
    }
    if (!erlaubt.length) return [];
    const zeilen = await db
      .select({
        id: schreibversuch.id,
        seiteId: schreibversuch.seiteId,
        blockId: schreibversuch.blockId,
        text: schreibversuch.text,
        ergebnis: schreibversuch.ergebnis,
        punkte: schreibversuch.punkte,
        maxPunkte: schreibversuch.maxPunkte,
        am: schreibversuch.erstelltAm,
        name: sql<string>`coalesce(nullif(trim(${user.vorname} || ' ' || ${user.nachname}), ''), ${user.username}, 'gelöscht')`,
      })
      .from(schreibversuch)
      .innerJoin(user, eq(user.id, schreibversuch.userId))
      .where(and(inArray(schreibversuch.seiteId, erlaubt.map((s) => s.id)), eq(user.role, "mitglied")))
      .orderBy(desc(schreibversuch.erstelltAm))
      .limit(500);
    return erlaubt
      .map((s) => {
        const eigene = zeilen.filter((z) => z.seiteId === s.id);
        const blockIds = [...new Set(eigene.map((z) => z.blockId))];
        return {
          seiteId: s.id,
          seiteTitel: s.titel,
          themaId: s.themaId,
          slug: s.slug,
          aufgaben: blockIds.map((blockId) => ({
            blockId,
            titel: s.aufgaben.get(blockId) || "Schreibaufgabe (nicht mehr auf der Seite)",
            texte: eigene.filter((z) => z.blockId === blockId).map((z) => ({ id: z.id, name: z.name, text: z.text, korrektur: z.ergebnis as Korrektur, punkte: z.punkte, maxPunkte: z.maxPunkte, am: z.am })),
          })),
        };
      })
      .filter((g) => g.aufgaben.length);
  });
}
