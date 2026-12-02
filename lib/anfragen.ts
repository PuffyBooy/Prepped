import "server-only";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { schulAnfrage } from "@/lib/db/schema";

export const ROLLEN = ["Lehrkraft", "Schulleitung", "Administration/IT", "Bildungsdirektion / Träger", "Schülerin/Schüler", "Eltern", "Sonstiges"] as const;
export const ANFRAGE_STATUS = ["neu", "in Kontakt", "erledigt"] as const;
export const ANFRAGE_AUFBEWAHRUNG_MONATE = 12;

export const anfrageSchema = z.object({
  schule: z.string().trim().min(2, "Bitte den Namen der Schule angeben.").max(160),
  ort: z.string().trim().max(120).default(""),
  name: z.string().trim().min(2, "Bitte deinen Namen angeben.").max(120),
  rolle: z.enum(ROLLEN),
  email: z.string().trim().max(200).email("Bitte eine gültige E-Mail-Adresse angeben."),
  nachricht: z.string().trim().max(3000).default(""),
});

export type Anfrage = typeof schulAnfrage.$inferSelect;

export async function anfrageSpeichern(daten: z.infer<typeof anfrageSchema>) {
  await db.insert(schulAnfrage).values(daten);
}

export async function anfragenLesen(): Promise<Anfrage[]> {
  return db.select().from(schulAnfrage).orderBy(desc(schulAnfrage.erstelltAm));
}

export async function anfrageStatusSetzen(id: number, status: (typeof ANFRAGE_STATUS)[number]) {
  await db.update(schulAnfrage).set({ status }).where(eq(schulAnfrage.id, id));
}

export async function anfrageLoeschen(id: number) {
  await db.delete(schulAnfrage).where(eq(schulAnfrage.id, id));
}

/* Spam-Schutz: GRENZEN.anfrage in lib/versuchsbremse.ts */
