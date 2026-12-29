"use server";
/** Einführungs-Tour (components/Tour.tsx): gesehen oder übersprungen → nicht mehr automatisch zeigen */
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { istTippId, tippErledigtListe } from "@/lib/funktions-tipps-regeln";
import { nutzerPflicht } from "@/lib/session";

export async function tourErledigt() {
  const ich = await nutzerPflicht();
  // beim „Als Nutzer ansehen“ nichts für die andere Person ändern
  if (ich.ansichtVon) return;
  await db.update(user).set({ tourGesehenAm: new Date() }).where(eq(user.id, ich.id));
}

/** „Was ist neu?“ weggeklickt */
export async function neuigkeitenGelesen() {
  const ich = await nutzerPflicht();
  if (ich.ansichtVon) return;
  await db.update(user).set({ neuigkeitenGesehenAm: new Date() }).where(eq(user.id, ich.id));
}

/** Kurz-Tour einer Seite gesehen (components/SeitenTour.tsx) */
export async function hinweisGesehen(id: string) {
  if (typeof id !== "string" || !/^[a-z-]{2,30}$/.test(id)) return;
  const ich = await nutzerPflicht();
  if (ich.ansichtVon) return;
  await db
    .update(user)
    .set({ hinweiseGesehen: sql`(select coalesce(jsonb_agg(distinct x), '[]'::jsonb) from jsonb_array_elements_text(${user.hinweiseGesehen} || ${JSON.stringify([id])}::jsonb) as x)` })
    .where(eq(user.id, ich.id));
}

/** Funktions-Tipp (components/FunktionsTipp.tsx) weggeklickt oder ausprobiert → nie wieder, und heute kein weiterer Tipp */
export async function tippErledigt(id: string) {
  if (!istTippId(id)) return;
  const ich = await nutzerPflicht();
  if (ich.ansichtVon || ich.demo) return;
  const [z] = await db.select({ h: user.hinweiseGesehen }).from(user).where(eq(user.id, ich.id));
  if (!z) return;
  await db.update(user).set({ hinweiseGesehen: tippErledigtListe(z.h, id, new Date()) }).where(eq(user.id, ich.id));
}
