import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { account, user } from "@/lib/db/schema";
import { geraetLesen } from "@/lib/geraet-merken";
import { schalterAn, schalterStufe } from "@/lib/schalter";
import { anbieterKonfiguriert, SOZIAL_ANBIETER, type SozialAnbieter } from "@/lib/sozial-anbieter";

/**
 * Etappe 9 · Welche Knöpfe „Mit Google/Apple weiter“ sieht man? Nur wenn der Anbieter konfiguriert ist
 * (lib/sozial-anbieter.ts) UND sein Schalter (google_login, apple_login) an ist.
 *
 * Auf Anmelden/Registrieren ist meist niemand angemeldet. Dann gilt: „Alle“/„Dauerhaft“ → sichtbar, „Aus“ → nicht.
 * Bei „Nur Tester“ bzw. „Eine Schule“ zählt die Person, die sich dieses Gerät gemerkt hat („Willkommen zurück“,
 * lib/geraet-merken.ts) – so sehen Tester den Knopf, alle anderen nicht. Das Anmelden selbst ist nie abgeschaltet.
 */

const SCHALTER = { google: "google_login", apple: "apple_login" } as const;

async function gemerktePerson(): Promise<{ id: string; rolle: string } | null> {
  const g = await geraetLesen();
  if (!g) return null;
  const [u] = await db
    .select({ id: user.id, rolle: user.role })
    .from(user)
    .where(sql`lower(coalesce(${user.displayUsername}, ${user.username})) = ${g.benutzername.toLowerCase()}`)
    .limit(1);
  return u ? { id: u.id, rolle: u.rolle } : null;
}

/** Sichtbare Anbieter – mit angemeldeter Person (Konto) oder ohne (Anmelden, Registrieren, Einladung) */
export async function sozialSichtbar(ich: { id: string; rolle: string } | null = null): Promise<SozialAnbieter[]> {
  const konfiguriert = SOZIAL_ANBIETER.filter(anbieterKonfiguriert);
  if (!konfiguriert.length) return [];
  let gemerkt: { id: string; rolle: string } | null | undefined;
  const sichtbar: SozialAnbieter[] = [];
  for (const a of konfiguriert) {
    const stufe = await schalterStufe(SCHALTER[a]);
    if (stufe === "aus") continue;
    if (stufe === "alle" || stufe === "fertig") {
      sichtbar.push(a);
      continue;
    }
    if (gemerkt === undefined) gemerkt = ich ?? (await gemerktePerson());
    if (gemerkt && (await schalterAn(SCHALTER[a], gemerkt))) sichtbar.push(a);
  }
  return sichtbar;
}

/** Ist der Anbieter überhaupt erlaubt (konfiguriert und Schalter nicht „Aus“)? Für die Sperre in lib/auth.ts. */
export async function anbieterErlaubt(a: SozialAnbieter): Promise<boolean> {
  return anbieterKonfiguriert(a) && (await schalterStufe(SCHALTER[a])) !== "aus";
}

/** Verbundene Anbieter einer Person (Konto → Sicherheit) */
export async function verbundeneAnbieter(userId: string): Promise<{ anbieter: SozialAnbieter; seit: Date; kontoId: string }[]> {
  const z = await db.select({ id: account.id, p: account.providerId, am: account.createdAt }).from(account).where(eq(account.userId, userId));
  return z
    .filter((x): x is { id: string; p: SozialAnbieter; am: Date } => (SOZIAL_ANBIETER as readonly string[]).includes(x.p))
    .map((x) => ({ anbieter: x.p, seit: x.am, kontoId: x.id }));
}
