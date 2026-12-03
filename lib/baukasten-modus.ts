import "server-only";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { stoffSeite, user } from "@/lib/db/schema";
import { tageslimitFuer } from "@/lib/einstellungen";
import { startphaseStand } from "@/lib/plaene";
import type { BaukastenZugang } from "@/lib/baukasten-schueler";
import type { PlusPhase } from "@/lib/plus-funktionen";
import { schalterAn } from "@/lib/schalter";
import { frageBuchen, frageStornieren } from "@/lib/tutor-kontingent";
import { fragenHeute } from "@/lib/tutor";

/**
 * Etappe 15 (Schalter „baukasten_modi“): Baukasten-Modus pro Person, Startphase fürs Plus-Abzeichen und der KI-Zähler.
 *   Modus: gemerkt in user.baukasten_modus; ohne Wahl starten Lehrkräfte und Admin in „profi“, alle anderen in „einfach“.
 *   Ausnahme (anfängerfreundlich): neue Lehrkräfte ohne eigene Seiten starten beim ersten Öffnen in „einfach“ – das wird
 *   gleich gemerkt, Profi bleibt einen Klick entfernt (modusBeimOeffnen).
 *   KI-Zähler: die vorhandene Tagesgrenze aus dem Plan („tutor_fragen_tag“, lib/einstellungen.ts tageslimitFuer – mit
 *   eigenem Limit, Bonus und Kostenbremse) minus die heute gebuchten Fragen (tutor_frage). Tutor-Fragen und die KI-Knöpfe
 *   der Schüler:innen im Baukasten zählen in dasselbe Tageskontingent; ein Fehlversuch der KI zählt nie.
 */

export const MODI = ["einfach", "profi"] as const;
export type BaukastenModus = (typeof MODI)[number];

export function vorgabeModus(rolle: string): BaukastenModus {
  return rolle === "lehrkraft" || rolle === "admin" ? "profi" : "einfach";
}

export async function modusLesen(ich: { id: string; rolle: string }): Promise<BaukastenModus> {
  const [z] = await db.select({ m: user.baukastenModus }).from(user).where(eq(user.id, ich.id));
  return z?.m === "einfach" || z?.m === "profi" ? z.m : vorgabeModus(ich.rolle);
}

/**
 * Modus beim Öffnen einer Seite im Baukasten: wie modusLesen, aber eine Lehrkraft ohne gemerkten Modus und ohne andere
 * eigene Seiten (= neu) startet in „einfach“. Das wird gemerkt (nicht beim „Ansehen als“/Demo), damit es beim nächsten
 * Mal nicht plötzlich wechselt.
 */
export async function modusBeimOeffnen(ich: { id: string; rolle: string; ansichtVon?: unknown; demo?: unknown }, seiteId: number): Promise<BaukastenModus> {
  const [z] = await db.select({ m: user.baukastenModus }).from(user).where(eq(user.id, ich.id));
  if (z?.m === "einfach" || z?.m === "profi") return z.m;
  if (ich.rolle !== "lehrkraft") return vorgabeModus(ich.rolle);
  const [andere] = await db
    .select({ id: stoffSeite.id })
    .from(stoffSeite)
    .where(and(eq(stoffSeite.erstelltVon, ich.id), ne(stoffSeite.id, seiteId)))
    .limit(1);
  if (andere) return vorgabeModus(ich.rolle);
  if (!ich.ansichtVon && !ich.demo) await modusMerken(ich.id, "einfach");
  return "einfach";
}

export async function modusMerken(userId: string, modus: BaukastenModus) {
  await db.update(user).set({ baukastenModus: modus }).where(eq(user.id, userId));
}

/** Startphase fürs Abzeichen „Plus · gerade gratis“ (Admin → Pläne) */
export async function plusPhase(): Promise<PlusPhase> {
  const s = await startphaseStand();
  return { gratis: s.aktiv, bis: s.aktiv ? s.bis : null };
}

export type KiZaehler = { uebrig: number; limit: number };

/** „heute noch X von Y“ */
export async function kiZaehler(userId: string): Promise<KiZaehler> {
  const [limit, bisher] = await Promise.all([tageslimitFuer(userId), fragenHeute(userId)]);
  return { uebrig: Math.max(0, limit - bisher), limit };
}

/**
 * KI-Aktion im Baukasten ins Tageskontingent buchen – nur Schüler:innen auf Gruppen-Lernstoff (Lehrkräfte bauen mit dem
 * Monatsbudget, lib/ki-bau.ts) und nur mit Schalter. null = nichts gebucht; schlägt die KI fehl → stornieren().
 */
export async function kiBuchen(
  ich: { id: string; rolle: string },
  zugang: BaukastenZugang,
): Promise<null | { ok: false; text: string } | { ok: true; stornieren: () => Promise<void> }> {
  if (zugang.art !== "gruppe" || !(await schalterAn("baukasten_modi", ich))) return null;
  const b = await frageBuchen(ich.id, "baukasten");
  if (!b.erlaubt)
    return {
      ok: false,
      text: b.grund || `Du hast heute schon alle ${b.limit} KI-Fragen verbraucht. Morgen geht es weiter!`,
    };
  return { ok: true, stornieren: () => frageStornieren(b.id) };
}
