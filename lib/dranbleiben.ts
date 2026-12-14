import "server-only";
/**
 * Etappe 14 „Dranbleiben“ (Schalter „tagesziel“): Tagesziel mit Fortschrittsring, Serie mit Joker-Tag, Lernplan rückwärts.
 *
 * Gezählt wird am Server, ohne Pings aus dem Browser:
 *   - Aufgaben: jede ausgewertete Aufgabe (Lernseite, Übungsset, Fehlerheft, Probeschularbeit) – lernAktivitaet()
 *   - Minuten: Zeit zwischen zwei ausgewerteten Aufgaben, wenn höchstens 5 Minuten dazwischen liegen (höchstens 2 Minuten
 *     je Abstand), dazu 30 Sekunden für die erste; bei der Probeschularbeit die echte Bearbeitungszeit.
 * Tabellen lern_tag und dranbleiben (RLS: nur die eigenen Zeilen). Rechnungen: lib/dranbleiben-rechnen.ts.
 */
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { dranbleiben, lernTag } from "@/lib/db/schema";
import { istZielArt, planVerteilen, serieRechnen, tagPlus, verpassteVerteilen, ZIEL_ARTEN, zielProzent, type PlanAnpassung, type PlanPunkt, type PlanTag, type ZielArt } from "@/lib/dranbleiben-rechnen";
import { schalterAn } from "@/lib/schalter";
import { heuteInWien } from "@/lib/zeit";

export type Tagesziel = { art: ZielArt; menge: number };
export type Lernplan = {
  pruefungRef: string;
  titel: string;
  fach: string;
  fachName: string;
  datum: string;
  tage: PlanTag[];
  erstelltAm: string;
  /** Schalter „plan_anpassen“: die letzte automatische Verteilung ausgelassener Tage */
  anpassung?: PlanAnpassung;
  /** Schalter „plan_anpassen“: ausgelassene Tage, deren Verteilung rückgängig gemacht wurde (werden nicht wieder verteilt) */
  behalten?: string[];
};

const LUECKE_MS = 5 * 60_000;
const MAX_SCHRITT_S = 120;
const ERSTE_S = 30;

async function zeileLesen(userId: string) {
  const [z] = await db.select().from(dranbleiben).where(eq(dranbleiben.userId, userId));
  return z ?? null;
}

export async function tageszielLesen(userId: string): Promise<Tagesziel> {
  const z = await zeileLesen(userId);
  const art = z && istZielArt(z.zielArt) ? z.zielArt : "minuten";
  const stufen: readonly number[] = ZIEL_ARTEN[art].stufen;
  return { art, menge: z && stufen.includes(z.zielMenge) ? z.zielMenge : ZIEL_ARTEN[art].vorgabe };
}

export async function tageszielSpeichern(userId: string, ziel: Tagesziel) {
  await db
    .insert(dranbleiben)
    .values({ userId, zielArt: ziel.art, zielMenge: ziel.menge })
    .onConflictDoUpdate({ target: dranbleiben.userId, set: { zielArt: ziel.art, zielMenge: ziel.menge, aktualisiertAm: new Date() } });
  // heute schon geschafft? (mit dem neuen Ziel)
  await erreichtSetzen(userId, heuteInWien(), ziel);
}

async function erreichtSetzen(userId: string, tag: string, ziel: Tagesziel) {
  const bedingung = ziel.art === "minuten" ? sql`${lernTag.sekunden} >= ${ziel.menge * 60}` : sql`${lernTag.aufgaben} >= ${ziel.menge}`;
  await db
    .update(lernTag)
    .set({ erreicht: true })
    .where(and(eq(lernTag.userId, userId), eq(lernTag.tag, tag), eq(lernTag.erreicht, false), bedingung));
}

/**
 * Etwas gelernt: aufgaben dazuzählen, Lernzeit aus dem Abstand zur letzten Aktivität (oder genau sekunden, z. B. die
 * Bearbeitungszeit einer Probeschularbeit). Nur mit Schalter „tagesziel“; Fehler hier dürfen das Üben nie stören.
 */
export async function lernAktivitaet(ich: { id: string; rolle: string }, d: { aufgaben: number; sekunden?: number }) {
  try {
    if (!(await schalterAn("tagesziel", ich))) return;
    const tag = heuteInWien();
    const jetzt = new Date();
    const aufgaben = Math.max(0, Math.min(500, Math.round(d.aufgaben)));
    const [alt] = await db.select({ letzte: lernTag.letzteAktivitaet }).from(lernTag).where(and(eq(lernTag.userId, ich.id), eq(lernTag.tag, tag)));
    let sekunden = d.sekunden !== undefined ? Math.max(0, Math.min(4 * 3600, Math.round(d.sekunden))) : ERSTE_S;
    if (d.sekunden === undefined && alt?.letzte) {
      const abstand = jetzt.getTime() - alt.letzte.getTime();
      sekunden = abstand <= LUECKE_MS ? Math.min(MAX_SCHRITT_S, Math.max(0, Math.round(abstand / 1000))) : ERSTE_S;
    }
    await db
      .insert(lernTag)
      .values({ userId: ich.id, tag, aufgaben, sekunden, letzteAktivitaet: jetzt })
      .onConflictDoUpdate({
        target: [lernTag.userId, lernTag.tag],
        set: { aufgaben: sql`${lernTag.aufgaben} + ${aufgaben}`, sekunden: sql`${lernTag.sekunden} + ${sekunden}`, letzteAktivitaet: jetzt },
      });
    await erreichtSetzen(ich.id, tag, await tageszielLesen(ich.id));
  } catch (e) {
    console.error("[dranbleiben]", e);
  }
}

export type DranbleibenStand = {
  ziel: Tagesziel;
  heute: { aufgaben: number; minuten: number; erreicht: boolean };
  prozent: number;
  serie: number;
  jokerFrei: boolean;
  /** die letzten 7 Tage (ältester zuerst): an = geschafft, joker = vom Joker gerettet */
  woche: { datum: string; an: boolean; joker: boolean; heute: boolean }[];
};

export async function dranbleibenStand(userId: string): Promise<DranbleibenStand> {
  const heute = heuteInWien();
  const seit = tagPlus(heute, -400);
  const [ziel, zeilen] = await Promise.all([
    tageszielLesen(userId),
    db
      .select({ tag: lernTag.tag, aufgaben: lernTag.aufgaben, sekunden: lernTag.sekunden, erreicht: lernTag.erreicht })
      .from(lernTag)
      .where(and(eq(lernTag.userId, userId), gte(lernTag.tag, seit)))
      .orderBy(desc(lernTag.tag)),
  ]);
  const h = zeilen.find((z) => z.tag === heute) ?? { aufgaben: 0, sekunden: 0, erreicht: false };
  const erreicht = new Set(zeilen.filter((z) => z.erreicht).map((z) => z.tag));
  const s = serieRechnen(erreicht, heute);
  const joker = new Set(s.joker);
  return {
    ziel,
    heute: { aufgaben: h.aufgaben, minuten: Math.floor(h.sekunden / 60), erreicht: h.erreicht },
    prozent: h.erreicht ? 100 : zielProzent(ziel.art, ziel.menge, h),
    serie: s.tage,
    jokerFrei: s.jokerFrei,
    woche: Array.from({ length: 7 }, (_, i) => {
      const datum = tagPlus(heute, i - 6);
      return { datum, an: erreicht.has(datum), joker: joker.has(datum), heute: datum === heute };
    }),
  };
}

/* ------------------------------ Lernplan rückwärts ------------------------------ */

function planeLesen(roh: unknown): Lernplan[] {
  return Array.isArray(roh) ? (roh as Lernplan[]).filter((p) => p && typeof p.pruefungRef === "string" && Array.isArray(p.tage)) : [];
}

/** Lernpläne der Person (abgelaufene, deren Prüfung vorbei ist, fallen weg) */
export async function lernplaeneLesen(userId: string): Promise<Lernplan[]> {
  const z = await zeileLesen(userId);
  const heute = heuteInWien();
  return planeLesen(z?.lernplaene)
    .filter((p) => p.datum >= heute)
    .sort((a, b) => (a.datum < b.datum ? -1 : 1));
}

async function planeSpeichern(userId: string, plaene: Lernplan[]) {
  await db
    .insert(dranbleiben)
    .values({ userId, lernplaene: plaene })
    .onConflictDoUpdate({ target: dranbleiben.userId, set: { lernplaene: plaene, aktualisiertAm: new Date() } });
}

/** Lernplan zu einer Prüfung anlegen (oder neu verteilen). Gibt den Plan zurück; leer, wenn kein Lerntag mehr übrig ist. */
export async function lernplanAnlegen(userId: string, p: { pruefungRef: string; titel: string; fach: string; fachName: string; datum: string; punkte: PlanPunkt[] }) {
  const tage = planVerteilen(p.punkte, heuteInWien(), p.datum);
  if (!tage.length) return null;
  const plan: Lernplan = { pruefungRef: p.pruefungRef, titel: p.titel.slice(0, 120), fach: p.fach, fachName: p.fachName, datum: p.datum, tage, erstelltAm: new Date().toISOString() };
  const andere = (await lernplaeneLesen(userId)).filter((x) => x.pruefungRef !== p.pruefungRef).slice(0, 9);
  await planeSpeichern(userId, [...andere, plan]);
  return plan;
}

export async function lernplanTagAbhaken(userId: string, pruefungRef: string, datum: string, erledigt: boolean) {
  const plaene = await lernplaeneLesen(userId);
  const plan = plaene.find((p) => p.pruefungRef === pruefungRef);
  const tag = plan?.tage.find((t) => t.datum === datum);
  if (!tag) return false;
  tag.erledigt = erledigt;
  await planeSpeichern(userId, plaene);
  return true;
}

export async function lernplanLoeschen(userId: string, pruefungRef: string) {
  const plaene = await lernplaeneLesen(userId);
  await planeSpeichern(
    userId,
    plaene.filter((p) => p.pruefungRef !== pruefungRef),
  );
}

/* ------------------------------ Plan passt sich an (Schalter „plan_anpassen“) ------------------------------ */

/**
 * Ausgelassene Lerntage aller Pläne auf die nächsten Tage verteilen (lib/dranbleiben-rechnen.ts verpassteVerteilen).
 * Läuft beim Anzeigen (Heute, Dranbleiben) am Server; idempotent – was einmal verteilt ist, ist danach leer und wird nicht
 * wieder geschoben. Gespeichert wird nur, wenn sich die Zeile seither nicht geändert hat (gleichzeitiges Laden/Abhaken).
 */
export async function planAnpassen(userId: string): Promise<Lernplan[]> {
  const z = await zeileLesen(userId);
  const heute = heuteInWien();
  const alle = planeLesen(z?.lernplaene);
  let geaendert = false;
  const neu = alle.map((p) => {
    if (p.datum < heute) return p;
    const r = verpassteVerteilen(p.tage, heute, p.behalten ?? []);
    if (!r) return p;
    geaendert = true;
    return { ...p, tage: r.tage, anpassung: r.anpassung };
  });
  if (geaendert && z) {
    await db
      .update(dranbleiben)
      .set({ lernplaene: neu, aktualisiertAm: new Date() })
      .where(and(eq(dranbleiben.userId, userId), sql`${dranbleiben.lernplaene} = ${JSON.stringify(z.lernplaene)}::jsonb`));
  }
  return neu.filter((p) => p.datum >= heute).sort((a, b) => (a.datum < b.datum ? -1 : 1));
}

/** „Rückgängig“: die Tage wie vor der Verteilung; diese ausgelassenen Tage bleiben, wo sie sind */
export async function planAnpassungZurueck(userId: string, pruefungRef: string) {
  const plaene = await lernplaeneLesen(userId);
  const plan = plaene.find((p) => p.pruefungRef === pruefungRef);
  if (!plan?.anpassung) return false;
  // seither abgehakte Tage bleiben abgehakt
  const erledigt = new Set(plan.tage.filter((t) => t.erledigt).map((t) => t.datum));
  plan.tage = plan.anpassung.vorher.map((t) => ({ ...t, erledigt: t.erledigt || erledigt.has(t.datum) }));
  plan.behalten = [...new Set([...(plan.behalten ?? []), ...plan.anpassung.von])];
  delete plan.anpassung;
  await planeSpeichern(userId, plaene);
  return true;
}

/** Hinweis gelesen („Passt“): die Verteilung bleibt, der Hinweis kommt nicht wieder */
export async function planAnpassungGesehen(userId: string, pruefungRef: string) {
  const plaene = await lernplaeneLesen(userId);
  const plan = plaene.find((p) => p.pruefungRef === pruefungRef);
  if (!plan?.anpassung) return false;
  plan.anpassung.gesehen = true;
  await planeSpeichern(userId, plaene);
  return true;
}
