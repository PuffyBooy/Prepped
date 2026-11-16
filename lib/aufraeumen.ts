import "server-only";
import { lt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { einladung, schulAnfrage, seitenaufruf, session, tutorChat, tutorFrage } from "@/lib/db/schema";
import { ANFRAGE_AUFBEWAHRUNG_MONATE } from "@/lib/anfragen";
import { chatAufbewahrungLesen } from "@/lib/einstellungen";

/**
 * Datensparsamkeit: löscht bzw. anonymisiert alte Daten.
 * - Tutor-Gespräche nach der eingestellten Frist (Admin → Einstellungen)
 * - Seitenaufrufe und Tutor-Fragen verlieren nach STATISTIK_TAGE den Personenbezug (userId → leer)
 * - abgelaufene Login-Sitzungen (mit IP-Adresse und Browser-Kennung) werden gelöscht
 * - Schul-Anfragen von der Startseite nach 12 Monaten
 * - Einladungen (mit der E-Mail-Adresse der eingeladenen Person) 30 Tage nach Ablauf
 * Läuft höchstens einmal pro Stunde, ausgelöst von normalen Seitenaufrufen.
 */
export const STATISTIK_TAGE = 30;
const ABSTAND_MS = 60 * 60 * 1000;
let zuletzt = 0;

export async function datenAufraeumen() {
  const chatTage = await chatAufbewahrungLesen();
  await db.delete(tutorChat).where(lt(tutorChat.aktualisiertAm, sql`now() - make_interval(days => ${chatTage})`));
  await db
    .update(seitenaufruf)
    .set({ userId: null })
    .where(sql`${seitenaufruf.userId} is not null and ${seitenaufruf.erstelltAm} < now() - make_interval(days => ${STATISTIK_TAGE})`);
  await db
    .update(tutorFrage)
    .set({ userId: null })
    .where(sql`${tutorFrage.userId} is not null and ${tutorFrage.erstelltAm} < now() - make_interval(days => ${STATISTIK_TAGE})`);
  await db.delete(session).where(lt(session.expiresAt, new Date()));
  await db.delete(schulAnfrage).where(lt(schulAnfrage.erstelltAm, sql`now() - make_interval(months => ${ANFRAGE_AUFBEWAHRUNG_MONATE})`));
  await db.delete(einladung).where(lt(einladung.gueltigBis, sql`now() - interval '30 days'`));
}

/** Für Seitenaufrufe: räumt auf, wenn die letzte Runde über eine Stunde her ist. Fehler stören die Seite nicht. */
export function aufraeumenWennFaellig() {
  const jetzt = Date.now();
  if (jetzt - zuletzt < ABSTAND_MS) return;
  zuletzt = jetzt;
  datenAufraeumen().catch((e) => console.warn("[aufraeumen] fehlgeschlagen:", e));
}
