"use server";
/**
 * Sprache wählen (Etappe 2, lib/sprache.ts): merkt die Wahl im Cookie (für alle Seiten ohne eigene Sprach-Adresse) und,
 * wenn angemeldet, im Konto (user.sprache – für Mails). Aufgerufen vom Umschalter in der Fußzeile und im Konto.
 */
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { nutzerLesen } from "@/lib/session";
import { istSprache, SPRACH_COOKIE } from "@/lib/sprache";

export async function spracheWaehlen(sprache: unknown): Promise<{ ok: boolean }> {
  if (!istSprache(sprache)) return { ok: false };
  (await cookies()).set(SPRACH_COOKIE, sprache, { maxAge: 60 * 60 * 24 * 365, path: "/", sameSite: "lax", secure: process.env.NODE_ENV === "production" });
  const ich = await nutzerLesen();
  // nicht in der Demo und nicht beim „Als Nutzer ansehen“ (nur lesen) – dort reicht das Cookie
  if (ich && !ich.demo && !ich.ansichtVon) await db.update(user).set({ sprache }).where(eq(user.id, ich.id));
  return { ok: true };
}
