import "server-only";
import { cache } from "react";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { fachTyp } from "@/lib/db/schema";
import { fachTypAusName, istFachTyp, type FachTyp } from "@/lib/fach-typ";
import { eigeneThemaIds } from "@/lib/stoff";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Etappe 10: Fach-Typ aus der Datenbank (Tabelle fach_typ) – sonst aus dem Fachnamen abgeleitet (lib/fach-typ.ts).
 */

const gesetzteTypen = cache(async (): Promise<Map<string, FachTyp>> => {
  const zeilen = await db.select({ slug: fachTyp.slug, typ: fachTyp.typ }).from(fachTyp);
  return new Map(zeilen.filter((z) => istFachTyp(z.typ)).map((z) => [z.slug, z.typ as FachTyp]));
});

/** Typ eines Fachs: gesetzt (Admin/Lehrkraft) oder aus dem Namen abgeleitet. `gesetzt` = von Hand eingestellt. */
export async function fachTypLesen(fach: { slug: string; name: string }): Promise<{ typ: FachTyp; gesetzt: boolean; abgeleitet: FachTyp }> {
  const abgeleitet = fachTypAusName(fach.name || fach.slug);
  const g = (await gesetzteTypen()).get(fach.slug);
  return { typ: g ?? abgeleitet, gesetzt: Boolean(g), abgeleitet };
}

/** Typ setzen; null = wieder aus dem Namen ableiten */
export async function fachTypSetzen(slug: string, typ: FachTyp | null, von: string) {
  if (!typ) {
    await db.delete(fachTyp).where(eq(fachTyp.slug, slug));
    return;
  }
  await db
    .insert(fachTyp)
    .values({ slug, typ, geaendertVon: von })
    .onConflictDoUpdate({ target: fachTyp.slug, set: { typ, geaendertVon: von, geaendertAm: sql`now()` } });
}

/** Admin immer; Lehrkräfte bei Fächern, in denen sie ein eigenes Thema haben */
export async function darfFachTypAendern(nutzer: AktuellerNutzer, slug: string) {
  if (nutzer.rolle === "admin") return true;
  if (nutzer.rolle !== "lehrkraft" || nutzer.demo) return false;
  return [...(await eigeneThemaIds(nutzer))].some((id) => id.startsWith(`${slug}/`));
}
