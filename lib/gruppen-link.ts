import "server-only";
import { eq } from "drizzle-orm";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { klasse } from "@/lib/db/schema";
import { gruppeMitRechten } from "@/lib/gruppen";
import { gruppenPfad, gruppenPfadLesen } from "@/lib/kurz-id";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Etappe 8: Gruppen-Links. Kanonisch ist /gruppen/<name>-<kurzid> (gruppenPfad in lib/kurz-id.ts); nur die Kurz-ID am
 * Ende zählt, der Name davor ist zum Lesen.
 *   - alte Links mit der Zahl (/gruppen/12, /gruppen/12/hochladen) → 308 auf den neuen Pfad (Unterseite bleibt)
 *   - anderer Name, gleiche ID (Gruppe umbenannt, Großschreibung) → Weiterleitung auf den aktuellen Pfad. Bewusst 307
 *     statt 308: sonst merkt sich der Browser „alt → neu“ für immer, und nach dem Zurück-Umbenennen gäbe es eine Schleife.
 *   - /g/<kurzid> (app/g/[id]) → aktueller Pfad
 * Weitergeleitet wird nur, wer die Gruppe sehen darf – sonst verriete die Weiterleitung den Namen (Fremde: „nicht gefunden“).
 */

/** Kanonischer Pfad einer Gruppe aus ihrer Zahl (für Weiterleitungen nach Server-Funktionen); null = gibt es nicht */
export async function gruppenPfadVon(klasseId: number): Promise<string | null> {
  const [g] = await db.select({ name: klasse.name, kurzId: klasse.kurzId }).from(klasse).where(eq(klasse.id, klasseId));
  return g ? gruppenPfad(g) : null;
}

/** Zahl der Gruppe zu einem Pfad-Stück („mathe-crew-4hq8tw“, „4HQ8TW“ oder alt „12“); null = gibt es nicht */
export async function gruppenIdAusPfad(teil: string): Promise<number | null> {
  const p = gruppenPfadLesen(teil);
  if (!p) return null;
  if ("altId" in p) return Number.isInteger(p.altId) && p.altId > 0 && p.altId <= 2_147_483_647 ? p.altId : null;
  const [g] = await db.select({ id: klasse.id }).from(klasse).where(eq(klasse.kurzId, p.kurzId));
  return g?.id ?? null;
}

/**
 * Für Seiten unter /gruppen/[id]: Gruppe mit Rechten (wie gruppeMitRechten) – oder „nicht gefunden“.
 * Steht nicht der aktuelle Pfad in der Adresse, wird weitergeleitet; `rest` ist die Unterseite („/hochladen“).
 */
export async function gruppeAusLink(ich: AktuellerNutzer, teil: string, rest = "", suche = "") {
  const id = await gruppenIdAusPfad(teil);
  const z = id ? await gruppeMitRechten(ich, id) : null;
  if (!z) notFound();
  const pfad = gruppenPfad(z.g);
  const jetzt = `/gruppen/${teil}`;
  if (jetzt !== pfad) {
    const ziel = `${pfad}${rest}${suche}`;
    if (/^\d+$/.test(teil)) permanentRedirect(ziel);
    redirect(ziel);
  }
  return z;
}

/** Nach Änderungen: alle Gruppenseiten neu laden (der Pfad hängt am Namen, deshalb das Muster statt eines Pfads) */
export function gruppenSeitenNeuLaden() {
  revalidatePath("/gruppen/[id]", "layout");
}

/** ?q=…&fach=… aus den searchParams einer Seite wieder als Text (für die Weiterleitung) */
export function sucheText(sp: Record<string, string | string[] | undefined>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) for (const w of Array.isArray(v) ? v : v === undefined ? [] : [v]) q.append(k, w);
  const t = q.toString();
  return t ? `?${t}` : "";
}
