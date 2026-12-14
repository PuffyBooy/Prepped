import "server-only";
import { and, eq, like, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { erklaerVersuch, fehlerheft, seitenaufruf, themaVoraussetzung, uebungsset, uebungsVersuch } from "@/lib/db/schema";
import type { Kante, Stufe } from "@/lib/wissenslandkarte-netz";

/**
 * Wissenslandkarte (Schalter „wissenslandkarte“, Seiten app/wissenslandkarte/): die Themen eines Fachs als Netz.
 * Hier: Kanten lesen und der Stand jedes Themas für eine Person. Das Netz selbst (Schichten, Kreise, „Als Nächstes“)
 * rechnet lib/wissenslandkarte-netz.ts.
 *
 * Woraus der Stand (0–100) eines Themas entsteht – nur aus Daten, die es schon gibt (alle mit RLS, nur die Person selbst):
 *   Anschauen   seitenaufruf: 1. Aufruf 12, jeder weitere +4, höchstens 20
 *   Üben        uebungs_versuch (Prüfungsmodus/Probeschularbeit eines Sets, das das Thema enthält): beste Quote × 55.
 *               Auf Lernseiten wird nur Falsches gespeichert (fehlerheft, quelle „seite:…“). Gibt es Fehlerheft-Einträge
 *               zum Thema, wurde geübt: 10 + 25 × Anteil der erledigten Einträge (höchstens 35). Es zählt der höhere Wert.
 *   Erklären    erklaer_versuch („Erklär's mir zurück“): beste Abdeckung × 0,35 (höchstens 35)
 *   Abzug       je offenem Fehlerheft-Eintrag 5, höchstens 15 (oranger Punkt „Fehler offen“)
 * Stufen:
 *   sitzt        Stand ab 70 und kein Fehler offen (z. B. angeschaut + 90 % im Prüfungsmodus, oder geübt + gut erklärt)
 *   geuebt       geübt oder erklärt
 *   angeschaut   nur angeschaut
 *   neu          nichts davon
 */

export const SITZT_AB = 70;

export type ThemaStand = {
  themaId: string;
  stand: number;
  stufe: Stufe;
  aufrufe: number;
  /** beste Quote im Prüfungsmodus (0–1) oder null */
  quote: number | null;
  fehlerOffen: number;
  fehlerErledigt: number;
  /** beste Abdeckung bei „Erklär's mir zurück“ (0–100) oder null */
  erklaert: number | null;
};

export type Rohdaten = { aufrufe: number; quote: number | null; fehlerOffen: number; fehlerErledigt: number; erklaert: number | null };

/** Stand und Stufe aus den Rohdaten (Regeln oben) */
export function standRechnen(themaId: string, r: Rohdaten): ThemaStand {
  const ansehen = r.aufrufe > 0 ? Math.min(20, 12 + 4 * (r.aufrufe - 1)) : 0;
  const fehler = r.fehlerOffen + r.fehlerErledigt;
  const ausFehlerheft = fehler > 0 ? 10 + 25 * (r.fehlerErledigt / fehler) : 0;
  const ueben = Math.max(r.quote !== null ? 55 * r.quote : 0, ausFehlerheft);
  const erklaeren = r.erklaert !== null ? 0.35 * r.erklaert : 0;
  const abzug = Math.min(15, 5 * r.fehlerOffen);
  const stand = Math.max(0, Math.min(100, Math.round(ansehen + ueben + erklaeren - abzug)));
  const geuebt = r.quote !== null || fehler > 0 || r.erklaert !== null;
  const stufe: Stufe = stand >= SITZT_AB && r.fehlerOffen === 0 ? "sitzt" : geuebt ? "geuebt" : r.aufrufe > 0 ? "angeschaut" : "neu";
  return { themaId, stand, stufe, ...r };
}

/**
 * Stand aller Themen einer Person (optional nur eines Fachs). Läuft über die normale db (RLS: nur eigene Zeilen),
 * zusätzlich ausdrücklich nach userId gefiltert.
 */
export async function standLesen(userId: string, themaIds: string[], fach?: string): Promise<Map<string, ThemaStand>> {
  const muster = fach ? `${fach}/%` : "%/%";
  const [aufrufe, versuche, fehler, erklaer] = await Promise.all([
    db
      .select({ themaId: seitenaufruf.themaId, n: sql<number>`count(*)::int` })
      .from(seitenaufruf)
      .where(and(eq(seitenaufruf.userId, userId), like(seitenaufruf.themaId, muster)))
      .groupBy(seitenaufruf.themaId),
    db
      .select({ themen: uebungsset.themen, richtig: uebungsVersuch.richtig, gesamt: uebungsVersuch.gesamt })
      .from(uebungsVersuch)
      .innerJoin(uebungsset, eq(uebungsset.id, uebungsVersuch.setId))
      .where(and(eq(uebungsVersuch.userId, userId), fach ? eq(uebungsset.fach, fach) : undefined)),
    db
      .select({ themaId: fehlerheft.themaId, erledigt: fehlerheft.erledigt, n: sql<number>`count(*)::int` })
      .from(fehlerheft)
      .where(and(eq(fehlerheft.userId, userId), like(fehlerheft.themaId, muster)))
      .groupBy(fehlerheft.themaId, fehlerheft.erledigt),
    db
      .select({ themaId: erklaerVersuch.themaId, best: sql<number>`max(${erklaerVersuch.abdeckung})::int` })
      .from(erklaerVersuch)
      .where(and(eq(erklaerVersuch.userId, userId), like(erklaerVersuch.themaId, muster)))
      .groupBy(erklaerVersuch.themaId),
  ]);
  const roh = new Map<string, Rohdaten>(themaIds.map((id) => [id, { aufrufe: 0, quote: null, fehlerOffen: 0, fehlerErledigt: 0, erklaert: null }]));
  for (const a of aufrufe) {
    const r = roh.get(a.themaId);
    if (r) r.aufrufe = Number(a.n);
  }
  for (const v of versuche) {
    if (v.gesamt <= 0) continue;
    const q = Math.min(1, Math.max(0, v.richtig / v.gesamt));
    for (const id of Array.isArray(v.themen) ? v.themen : []) {
      const r = roh.get(id);
      if (r) r.quote = Math.max(r.quote ?? 0, q);
    }
  }
  for (const f of fehler) {
    const r = f.themaId ? roh.get(f.themaId) : undefined;
    if (!r) continue;
    if (f.erledigt) r.fehlerErledigt += Number(f.n);
    else r.fehlerOffen += Number(f.n);
  }
  for (const e of erklaer) {
    const r = roh.get(e.themaId);
    if (r) r.erklaert = Math.max(r.erklaert ?? 0, Number(e.best));
  }
  return new Map([...roh].map(([id, r]) => [id, standRechnen(id, r)]));
}

/** Leerer Stand (z. B. beim „Ansehen als“ – fremde Lerndaten zeigen wir nicht) */
export function leererStand(themaIds: string[]): Map<string, ThemaStand> {
  return new Map(themaIds.map((id) => [id, standRechnen(id, { aufrufe: 0, quote: null, fehlerOffen: 0, fehlerErledigt: 0, erklaert: null })]));
}

/** Alle Kanten eines Fachs (auch zu Themen, die die Person nicht sieht – gefiltert wird beim Zeichnen) */
export async function kantenLesen(fach: string): Promise<(Kante & { herkunft: string })[]> {
  return db
    .select({ themaId: themaVoraussetzung.themaId, brauchtId: themaVoraussetzung.brauchtId, herkunft: themaVoraussetzung.herkunft })
    .from(themaVoraussetzung)
    .where(like(themaVoraussetzung.themaId, `${fach}/%`));
}

/** Kanten mehrerer Fächer auf einmal (Übersicht) */
export async function alleKantenLesen(): Promise<Kante[]> {
  return db.select({ themaId: themaVoraussetzung.themaId, brauchtId: themaVoraussetzung.brauchtId }).from(themaVoraussetzung);
}
