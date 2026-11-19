"use server";
/** Einführungs-Tour (components/Tour.tsx): gesehen oder übersprungen → nicht mehr automatisch zeigen */
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { nutzerPflicht } from "@/lib/session";

export async function tourErledigt() {
  const ich = await nutzerPflicht();
  // beim „Als Nutzer ansehen“ nichts für die andere Person ändern
  if (ich.ansichtVon) return;
  await db.update(user).set({ tourGesehenAm: new Date() }).where(eq(user.id, ich.id));
}
