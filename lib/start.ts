import "server-only";
/** Daten für die Startseite „Heute“ (app/Heute.tsx), die es sonst nirgends gibt. */
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { fehlerheft, seitenaufruf, user } from "@/lib/db/schema";
import type { Fach, Thema } from "@/lib/inhalte";

/**
 * Zuletzt geöffnete Themen (nur solche, die man noch sehen darf) – zum Weiterlernen, mit der zuletzt offenen Seite.
 * In `seitenaufruf` steht der Bereich („fach/thema/bereich“).
 */
export async function zuletztGelernt(userId: string, faecher: (Fach & { themen: Thema[] })[], max = 4) {
  const zeilen = await db
    .select({ bereichId: seitenaufruf.themaId })
    .from(seitenaufruf)
    .where(eq(seitenaufruf.userId, userId))
    .groupBy(seitenaufruf.themaId)
    .orderBy(desc(sql`max(${seitenaufruf.erstelltAm})`))
    .limit(60);
  const themen = new Map(faecher.flatMap((f) => f.themen.map((t) => [t.id, { thema: t, fach: f }] as const)));
  const gesehen = new Set<string>();
  const liste: { thema: Thema; fach: Fach; bereich: Thema["bereiche"][number] | null }[] = [];
  for (const { bereichId } of zeilen) {
    const themaId = bereichId.split("/").slice(0, 2).join("/");
    const t = themen.get(themaId);
    if (!t || gesehen.has(themaId)) continue;
    gesehen.add(themaId);
    liste.push({ ...t, bereich: t.thema.bereiche.find((b) => b.id === bereichId) ?? null });
    if (liste.length >= max) break;
  }
  return liste;
}

/** Wie viele Aufgaben im Fehlerheft noch offen sind */
export async function fehlerOffen(userId: string) {
  const [z] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(fehlerheft)
    .where(and(eq(fehlerheft.userId, userId), eq(fehlerheft.erledigt, false)));
  return z?.n ?? 0;
}

/** Jetzt in Millisekunden (eigene Funktion – Date.now darf nicht direkt im Rendern stehen) */
export function jetztMs() {
  return Date.now();
}

/** „Guten Morgen“ usw. nach der Uhrzeit in Wien */
export function gruss(jetzt = new Date()) {
  const h = Number(new Intl.DateTimeFormat("de-AT", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Vienna" }).format(jetzt));
  return h < 5 ? "Gute Nacht" : h < 11 ? "Guten Morgen" : h < 18 ? "Hallo" : "Guten Abend";
}

/** Für die Startseite: Einführungs-Tour offen? Seit wann gibt es den Account, bis wann ist „Was ist neu?“ gelesen? */
export async function startStand(userId: string) {
  const [z] = await db.select({ t: user.tourGesehenAm, erstellt: user.createdAt, neu: user.neuigkeitenGesehenAm }).from(user).where(eq(user.id, userId));
  return { tourOffen: Boolean(z) && !z.t, erstelltAm: z?.erstellt ?? new Date(), neuigkeitenGelesen: z?.neu ?? null };
}

/** Kurz-Tour dieser Seite zeigen? (neuer Account, Seite zum ersten Mal, nicht beim „Als Nutzer ansehen“) */
export async function hinweisOffen(ich: { id: string; ansichtVon?: unknown; demo?: unknown }, id: string) {
  if (ich.ansichtVon) return false;
  const [z] = await db.select({ h: user.hinweiseGesehen }).from(user).where(eq(user.id, ich.id));
  return Boolean(z) && !z.h.includes("*") && !z.h.includes(id);
}
