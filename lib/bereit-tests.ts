import "server-only";
import { and, eq, like, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { aufgabeAntwort, erklaerVersuch, fehlerheft, seitenaufruf, uebungsset, uebungsVersuch } from "@/lib/db/schema";
import type { Pruefung } from "@/lib/pruefungen";
import { standRechnen, type Rohdaten, type ThemaStand } from "@/lib/wissenslandkarte";

/**
 * Schalter „bereit_tests“: Karte „Bereit für die Tests“ auf „Heute“ – für die nächsten 3 Prüfungen ein Prozentwert.
 * Ohne KI, nachvollziehbar, nur aus Daten der Person (alle Tabellen mit RLS):
 *
 *   Bereitschaft einer Prüfung = Mittelwert der Stände ihrer Themen (Nachschlage-Themen wie die Formelsammlung zählen nicht).
 *   Stand eines Themas (0–100) = dieselbe Regel wie die Wissenslandkarte (lib/wissenslandkarte.ts standRechnen):
 *     Anschauen  Lernseiten des Themas geöffnet: 1. Aufruf 12, jeder weitere +4, höchstens 20
 *     Üben       beste Trefferquote × 55 – aus dem Prüfungsmodus eines Sets mit dem Thema ODER aus den Antworten je
 *                Aufgabe (aufgabe_antwort, erster Versuch richtig; erst ab 5 Antworten); oder 10–35 aus dem Fehlerheft
 *                (je mehr Fehler erledigt, desto mehr)
 *     Erklären   beste Abdeckung bei „Erklär's mir zurück“ × 0,35
 *     Abzug      je offenem Fehler im Fehlerheft 5, höchstens 15
 *   Unterschied zur Wissenslandkarte: Aufrufe zählen auch, wenn eine einzelne Lernseite („fach/thema/bereich“) offen war,
 *   und die Antworten je Aufgabe fließen in die Quote ein.
 * Eine Prüfung ohne Themen bekommt keinen Wert (null) – die Karte sagt dann „Themen fehlen“.
 */

export const BEREIT_ANZAHL = 3;
/** ab so vielen beantworteten Aufgaben zählt die Quote aus aufgabe_antwort */
const MIN_ANTWORTEN = 5;

export type Bereitschaft = { id: string; titel: string; fachName: string; datum: string; prozent: number | null; themen: number };

/** Mittelwert der Themen-Stände (gerundet); ohne Themen null */
export function bereitschaftRechnen(staende: (ThemaStand | undefined)[]): number | null {
  if (!staende.length) return null;
  return Math.round(staende.reduce((s, x) => s + (x?.stand ?? 0), 0) / staende.length);
}

const themaVon = (id: string) => id.split("/").slice(0, 2).join("/");

/** Stände der Themen (Regel oben) */
export async function themenStandLesen(userId: string, themaIds: string[]): Promise<Map<string, ThemaStand>> {
  const ids = [...new Set(themaIds)];
  if (!ids.length) return new Map();
  const faecher = [...new Set(ids.map((id) => id.split("/")[0]))];
  const imFach = <T extends Parameters<typeof like>[0]>(spalte: T) => or(...faecher.map((f) => like(spalte, `${f}/%`)));
  const [aufrufe, versuche, antworten, fehler, erklaer] = await Promise.all([
    db
      .select({ id: seitenaufruf.themaId, n: sql<number>`count(*)::int` })
      .from(seitenaufruf)
      .where(and(eq(seitenaufruf.userId, userId), imFach(seitenaufruf.themaId)))
      .groupBy(seitenaufruf.themaId),
    db
      .select({ themen: uebungsset.themen, richtig: uebungsVersuch.richtig, gesamt: uebungsVersuch.gesamt })
      .from(uebungsVersuch)
      .innerJoin(uebungsset, eq(uebungsset.id, uebungsVersuch.setId))
      .where(eq(uebungsVersuch.userId, userId)),
    db
      .select({ id: aufgabeAntwort.themaId, richtig: sql<number>`count(*) filter (where ${aufgabeAntwort.richtig})::int`, n: sql<number>`count(*)::int` })
      .from(aufgabeAntwort)
      .where(and(eq(aufgabeAntwort.userId, userId), imFach(aufgabeAntwort.themaId)))
      .groupBy(aufgabeAntwort.themaId),
    db
      .select({ id: fehlerheft.themaId, erledigt: fehlerheft.erledigt, n: sql<number>`count(*)::int` })
      .from(fehlerheft)
      .where(and(eq(fehlerheft.userId, userId), imFach(fehlerheft.themaId)))
      .groupBy(fehlerheft.themaId, fehlerheft.erledigt),
    db
      .select({ id: erklaerVersuch.themaId, best: sql<number>`max(${erklaerVersuch.abdeckung})::int` })
      .from(erklaerVersuch)
      .where(and(eq(erklaerVersuch.userId, userId), imFach(erklaerVersuch.themaId)))
      .groupBy(erklaerVersuch.themaId),
  ]);
  const roh = new Map<string, Rohdaten>(ids.map((id) => [id, { aufrufe: 0, quote: null, fehlerOffen: 0, fehlerErledigt: 0, erklaert: null }]));
  for (const a of aufrufe) {
    const r = roh.get(themaVon(a.id));
    if (r) r.aufrufe += Number(a.n);
  }
  for (const v of versuche) {
    if (v.gesamt <= 0) continue;
    const q = Math.min(1, Math.max(0, v.richtig / v.gesamt));
    for (const id of Array.isArray(v.themen) ? v.themen : []) {
      const r = roh.get(id);
      if (r) r.quote = Math.max(r.quote ?? 0, q);
    }
  }
  for (const a of antworten) {
    const r = a.id ? roh.get(themaVon(a.id)) : undefined;
    if (r && Number(a.n) >= MIN_ANTWORTEN) r.quote = Math.max(r.quote ?? 0, Number(a.richtig) / Number(a.n));
  }
  for (const f of fehler) {
    const r = f.id ? roh.get(themaVon(f.id)) : undefined;
    if (!r) continue;
    if (f.erledigt) r.fehlerErledigt += Number(f.n);
    else r.fehlerOffen += Number(f.n);
  }
  for (const e of erklaer) {
    const r = roh.get(themaVon(e.id));
    if (r) r.erklaert = Math.max(r.erklaert ?? 0, Number(e.best));
  }
  return new Map([...roh].map(([id, r]) => [id, standRechnen(id, r)]));
}

/** Bereitschaft der nächsten Prüfungen (schon nach Datum sortiert, nur kommende) */
export async function bereitschaftLesen(userId: string, kommend: Pruefung[]): Promise<Bereitschaft[]> {
  const liste = kommend.slice(0, BEREIT_ANZAHL).map((p) => ({ p, themen: p.themen.filter((t) => !t.nachschlagen).map((t) => t.id) }));
  const stand = await themenStandLesen(
    userId,
    liste.flatMap((x) => x.themen),
  );
  return liste.map(({ p, themen }) => ({ id: p.id, titel: p.titel, fachName: p.fachName, datum: p.datum, prozent: bereitschaftRechnen(themen.map((id) => stand.get(id))), themen: themen.length }));
}
