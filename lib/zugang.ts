import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { eq } from "drizzle-orm";
import { kursLehrkraft, kursThema, stoffThema, themaInfo } from "@/lib/db/schema";
import { kursIdsDesSchuelers } from "@/lib/kurse";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Wer welchen Stoff sieht:
 * - Admin und Lehrkräfte: alles (Lehrkräfte brauchen den Überblick, um Stoff zuzuweisen).
 * - Schüler: Themen, die einem ihrer Kurse zugewiesen sind, Themen „für alle“ und Themen, die noch
 *   niemandem gehören und keinem Kurs zugewiesen sind (so bleibt nach dem Umbau alles wie gewohnt sichtbar,
 *   bis der Admin den Stoff zuordnet).
 */
export type Zugang = { themaErlaubt: (themaId: string) => boolean; kursIds: Set<number> | null };

export const zugangLesen = cache(async (nutzer: AktuellerNutzer | null): Promise<Zugang> => {
  if (nutzer?.demo) return demoZugang(nutzer);
  if (!nutzer || nutzer.rolle !== "mitglied") return { themaErlaubt: () => true, kursIds: null };
  const [kursIds, infos, zuweisungen] = await Promise.all([
    kursIdsDesSchuelers(nutzer.id),
    db.select().from(themaInfo),
    db.select({ themaId: kursThema.themaId, kursId: kursThema.kursId }).from(kursThema),
  ]);
  const meine = new Set(kursIds);
  const fuerAlle = new Set(infos.filter((i) => i.fuerAlle).map((i) => i.themaId));
  const mitBesitzer = new Set(infos.filter((i) => i.besitzerId).map((i) => i.themaId));
  const zugewiesen = new Set(zuweisungen.map((z) => z.themaId));
  const erlaubt = new Set(zuweisungen.filter((z) => meine.has(z.kursId)).map((z) => z.themaId));
  return {
    themaErlaubt: (id) => fuerAlle.has(id) || erlaubt.has(id) || (!zugewiesen.has(id) && !mitBesitzer.has(id)),
    kursIds: meine,
  };
});

/** Optionen für die Inhalts-Funktionen (faecherLesen, themaLesen, bereichLesen, pruefungenLesen) */
export async function inhaltOptionen(nutzer: AktuellerNutzer | null) {
  const z = await zugangLesen(nutzer);
  return { auchUnsichtbare: nutzer?.rolle === "admin" && !nutzer.demo, zugang: z.themaErlaubt, kursIds: z.kursIds, nurKurse: Boolean(nutzer?.demo) };
}

/**
 * Demo (anonyme Besucher): nur der allgemeine Stoff aus dem Ordner inhalte/ – nichts, was eine Lehrkraft selbst
 * angelegt hat oder was jemandem gehört – und nur Prüfungen der eigenen Demo-Kurse.
 */
export function demoThemaErlaubtAus(infos: { themaId: string; besitzerId: string | null }[], dbThemen: { fach: string; slug: string }[]) {
  const gesperrt = new Set([...infos.filter((i) => i.besitzerId).map((i) => i.themaId), ...dbThemen.map((t) => `${t.fach}/${t.slug}`)]);
  return (id: string) => !gesperrt.has(id);
}

async function demoZugang(nutzer: AktuellerNutzer): Promise<Zugang> {
  const [infos, dbThemen, kursIds] = await Promise.all([
    db.select({ themaId: themaInfo.themaId, besitzerId: themaInfo.besitzerId }).from(themaInfo),
    db.select({ fach: stoffThema.fach, slug: stoffThema.slug }).from(stoffThema),
    nutzer.rolle === "mitglied"
      ? kursIdsDesSchuelers(nutzer.id)
      : db
          .select({ id: kursLehrkraft.kursId })
          .from(kursLehrkraft)
          .where(eq(kursLehrkraft.userId, nutzer.id))
          .then((z) => z.map((x) => x.id)),
  ]);
  return { themaErlaubt: demoThemaErlaubtAus(infos, dbThemen), kursIds: new Set(kursIds) };
}
