import "server-only";
import { headers } from "next/headers";
import { and, desc, eq, gt, isNull, ne } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { session as sitzungTabelle } from "@/lib/db/schema";

/**
 * Konto → Sicherheit: „Angemeldete Geräte“. Jede Anmeldung ist eine Zeile in der Tabelle session.
 * Hier stehen nur Gerät, Browser und Zeiten – IP-Adresse und Token verlassen den Server nie.
 */

export type Geraet = {
  id: string;
  /** z. B. „iPhone“, „Windows-PC“ */
  geraet: string;
  /** z. B. „Safari“, „Chrome“ */
  browser: string;
  /** zuletzt benutzt */
  zuletzt: Date;
  /** angemeldet seit */
  erstellt: Date;
  /** die Sitzung, mit der man gerade hier ist */
  aktuell: boolean;
};

/** id der eigenen Sitzung (dieses Gerät) oder null */
export async function aktuelleSitzungId(): Promise<string | null> {
  const sitzung = await auth.api.getSession({ headers: await headers() });
  return sitzung?.session.id ?? null;
}

/** Einfacher Leser für den User-Agent: Gerät und Browser mit freundlichem Namen. Reihenfolge ist wichtig (Edge gibt sich auch als Chrome aus usw.). */
export function geraetAusUserAgent(ua: string | null | undefined): { geraet: string; browser: string } {
  const t = ua ?? "";
  let geraet = "Unbekanntes Gerät";
  if (/iPhone/i.test(t)) geraet = "iPhone";
  else if (/iPad/i.test(t)) geraet = "iPad";
  else if (/Android/i.test(t)) geraet = /Mobile/i.test(t) ? "Android-Handy" : "Android-Tablet";
  else if (/Macintosh|Mac OS X/i.test(t)) geraet = "Mac";
  else if (/Windows/i.test(t)) geraet = "Windows-PC";
  else if (/CrOS/i.test(t)) geraet = "Chromebook";
  else if (/Linux/i.test(t)) geraet = "Linux-PC";

  let browser = "Browser";
  if (/Edg(e|A|iOS)?\//.test(t)) browser = "Edge";
  else if (/Firefox\/|FxiOS\//.test(t)) browser = "Firefox";
  else if (/Chrome\/|CriOS\//.test(t)) browser = "Chrome";
  else if (/Safari\//.test(t)) browser = "Safari";
  return { geraet, browser };
}

/** Alle gültigen Anmeldungen einer Person, die zuletzt benutzte zuerst. „Als Nutzer ansehen“ vom Admin zählt nicht dazu. */
export async function geraeteVon(userId: string): Promise<Geraet[]> {
  const [zeilen, aktuellId] = await Promise.all([
    db
      .select({ id: sitzungTabelle.id, userAgent: sitzungTabelle.userAgent, updatedAt: sitzungTabelle.updatedAt, createdAt: sitzungTabelle.createdAt })
      .from(sitzungTabelle)
      .where(and(eq(sitzungTabelle.userId, userId), gt(sitzungTabelle.expiresAt, new Date()), isNull(sitzungTabelle.impersonatedBy)))
      .orderBy(desc(sitzungTabelle.updatedAt)),
    aktuelleSitzungId(),
  ]);
  return zeilen.map((z) => ({
    id: z.id,
    ...geraetAusUserAgent(z.userAgent),
    zuletzt: z.updatedAt,
    erstellt: z.createdAt,
    aktuell: z.id === aktuellId,
  }));
}

/** Meldet ein Gerät ab – nur eine eigene Sitzung und nie die, mit der man gerade da ist. true = abgemeldet. */
export async function geraetAbmelden(userId: string, sitzungId: string): Promise<boolean> {
  const aktuellId = await aktuelleSitzungId();
  if (!aktuellId || sitzungId === aktuellId) return false;
  const weg = await db
    .delete(sitzungTabelle)
    .where(and(eq(sitzungTabelle.id, sitzungId), eq(sitzungTabelle.userId, userId)))
    .returning({ id: sitzungTabelle.id });
  return weg.length > 0;
}

/** Meldet alle anderen Geräte ab, nur dieses bleibt angemeldet. Gibt die Anzahl zurück. */
export async function andereAbmelden(userId: string, aktuelleId: string): Promise<number> {
  const weg = await db
    .delete(sitzungTabelle)
    .where(and(eq(sitzungTabelle.userId, userId), ne(sitzungTabelle.id, aktuelleId), isNull(sitzungTabelle.impersonatedBy)))
    .returning({ id: sitzungTabelle.id });
  return weg.length;
}

const WIEN = "Europe/Vienna";

/** „jetzt aktiv“ · „vor 5 Minuten“ · „vor 2 Stunden“ · „gestern“ · „vor 3 Tagen“ · „am 3.11.2026“ */
export function zuletztText(d: Date, jetzt = new Date()): string {
  const minuten = Math.floor((jetzt.getTime() - d.getTime()) / 60_000);
  if (minuten < 5) return "jetzt aktiv";
  if (minuten < 60) return `vor ${minuten} Minuten`;
  const stunden = Math.floor(minuten / 60);
  if (stunden < 24) return stunden === 1 ? "vor 1 Stunde" : `vor ${stunden} Stunden`;
  // Kalendertage in Wien zählen (nicht 24-Stunden-Blöcke)
  const tag = (x: Date) => Date.parse(x.toLocaleDateString("en-CA", { timeZone: WIEN }));
  const tage = Math.round((tag(jetzt) - tag(d)) / 86_400_000);
  if (tage <= 1) return "gestern";
  if (tage < 7) return `vor ${tage} Tagen`;
  return `am ${d.toLocaleDateString("de-AT", { timeZone: WIEN, day: "numeric", month: "numeric", year: "numeric" })}`;
}
