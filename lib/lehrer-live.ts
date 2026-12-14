import "server-only";
import { and, eq, gt, inArray, max, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { alsSystem } from "@/lib/db/rls";
import { aufgabeAntwort, kursLehrkraft, mitschrift, seitenaufruf } from "@/lib/db/schema";
import { offeneEinreichungen } from "@/lib/einreichungen";
import { kurseDerLehrkraft } from "@/lib/kurse";
import type { AktuellerNutzer } from "@/lib/session";
import { schuelerDerKurse } from "@/lib/stolperstellen";

/**
 * Ausbau interaktiv · „Lehrer-Ansicht lebt“ (Schalter „lehrer_live“): was sich auf /unterricht, im Kurs und bei den
 * Einreichungen ohne Neuladen ändern darf. Der Browser fragt alle 25 s nach (nur bei sichtbarem Tab,
 * components/lehrer/LehrerLive.tsx → GET /api/unterricht/live).
 *   - Einreichungen: wie viele offen sind und die neueste Nummer (ändert sich etwas, lädt die Seite ihre Daten neu)
 *   - je eigenem Kurs: wie viele Schüler:innen des Kurses in den letzten AKTIV_MINUTEN am Kurs-Stoff gearbeitet haben
 *     (Lernseite geöffnet oder Aufgabe beantwortet) und an welchem Thema die meisten – nur Zahlen, keine Namen.
 * Rechte: nur Kurse, die die Person unterrichtet (Admin: die, in denen er selbst unterrichtet, sonst wären es zu viele).
 */

export const AKTIV_MINUTEN = 5;
/** Höchstens so viele Kurse je Abfrage */
const MAX_KURSE = 30;

export type KursLive = { aktiv: number; thema: string | null };
export type LiveStand = { offen: number; neueste: number; kurse: Record<number, KursLive> };

/** Kurse, deren Zahlen diese Person sehen darf */
async function eigeneKurse(ich: AktuellerNutzer) {
  const kurse = await kurseDerLehrkraft(ich);
  return (ich.rolle === "admin" ? kurse.filter((k) => k.lehrkraefte.some((l) => l.id === ich.id)) : kurse).slice(0, MAX_KURSE);
}

/** Neueste Einreichung an die eigenen Kurse (Admin: überhaupt) – 0 = keine */
async function neuesteEinreichung(ich: AktuellerNutzer): Promise<number> {
  const [z] =
    ich.rolle === "admin"
      ? await db.select({ id: max(mitschrift.id) }).from(mitschrift)
      : await db
          .select({ id: max(mitschrift.id) })
          .from(mitschrift)
          .innerJoin(kursLehrkraft, and(eq(kursLehrkraft.kursId, mitschrift.kursId), eq(kursLehrkraft.userId, ich.id)));
  return z?.id ?? 0;
}

/** Aktive Schüler:innen je Kurs (Zahl und häufigstes Thema "fach/thema") */
export async function aktiveJeKurs(kurse: { id: number; themen: string[] }[]): Promise<Record<number, KursLive>> {
  const aus: Record<number, KursLive> = {};
  for (const k of kurse) aus[k.id] = { aktiv: 0, thema: null };
  const mitStoff = kurse.filter((k) => k.themen.length);
  if (!mitStoff.length) return aus;
  const schueler = await schuelerDerKurse(mitStoff.map((k) => k.id));
  const alle = [...new Set([...schueler.values()].flat())];
  if (!alle.length) return aus;
  const seit = sql`now() - make_interval(mins => ${AKTIV_MINUTEN})`;
  const themaAusBereich = sql<string>`split_part(${seitenaufruf.themaId}, '/', 1) || '/' || split_part(${seitenaufruf.themaId}, '/', 2)`;
  const [geoeffnet, beantwortet] = await alsSystem(() =>
    Promise.all([
      db
        .selectDistinct({ userId: seitenaufruf.userId, thema: themaAusBereich })
        .from(seitenaufruf)
        .where(and(inArray(seitenaufruf.userId, alle), gt(seitenaufruf.erstelltAm, seit))),
      db
        .selectDistinct({ userId: aufgabeAntwort.userId, thema: aufgabeAntwort.themaId })
        .from(aufgabeAntwort)
        .where(and(inArray(aufgabeAntwort.userId, alle), gt(aufgabeAntwort.zuletztAm, seit))),
    ]),
  );
  const zeilen = [...geoeffnet, ...beantwortet].filter((z): z is { userId: string; thema: string } => Boolean(z.userId && z.thema));
  for (const k of mitStoff) {
    const ids = new Set(schueler.get(k.id) ?? []);
    const themen = new Set(k.themen);
    const personen = new Set<string>();
    const jeThema = new Map<string, Set<string>>();
    for (const z of zeilen) {
      if (!ids.has(z.userId) || !themen.has(z.thema)) continue;
      personen.add(z.userId);
      jeThema.set(z.thema, (jeThema.get(z.thema) ?? new Set()).add(z.userId));
    }
    const thema = [...jeThema.entries()].sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]))[0]?.[0] ?? null;
    aus[k.id] = { aktiv: personen.size, thema };
  }
  return aus;
}

/** Nur der Stand der Einreichungen (für Seiten ohne Kurs-Zahlen) */
export async function einreichungStand(ich: AktuellerNutzer): Promise<Pick<LiveStand, "offen" | "neueste">> {
  const [offen, neueste] = await Promise.all([offeneEinreichungen(ich), neuesteEinreichung(ich)]);
  return { offen, neueste };
}

export async function liveStand(ich: AktuellerNutzer): Promise<LiveStand> {
  const kurse = await eigeneKurse(ich);
  const [offen, neueste, jeKurs] = await Promise.all([offeneEinreichungen(ich), neuesteEinreichung(ich), aktiveJeKurs(kurse)]);
  return { offen, neueste, kurse: jeKurs };
}
