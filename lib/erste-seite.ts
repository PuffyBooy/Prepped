import "server-only";
import { and, asc, desc, eq, isNotNull, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { stoffSeite, stoffThema, themaInfo, user } from "@/lib/db/schema";
import { kiSperreStreng } from "@/lib/eltern";
import { schalterAn } from "@/lib/schalter";
import { selbstBauenAn } from "@/lib/selbst-bauen";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Mitmach-Tutorial „Deine erste Seite“ (Schalter „erste_seite“, Wunsch 14.12.2026): Beim ersten Login fragt Prepped statt
 * der Rundgang-Tour, ob es gleich mit der Person ihre erste Lernseite baut. Drei Wege: bauen (/erste-seite), kurz
 * umschauen (die bisherige Tour, components/Tour.tsx) oder später (Karte „Weitermachen“ auf Heute).
 *
 * Gebaut wird mit den Abläufen, die es schon gibt – nichts doppelt:
 *   - Schüler:innen: Selbst bauen (app/hochladen/aktionen.ts selbstStartenAktion), Fach „nur für mich“, eigenes Material
 *     ist Pflicht (Datei, Foto oder eingefügter Text), ohne Klär-Chat. Der Stapel zählt normal zum Monatslimit.
 *   - Lehrkräfte: Stoff hochladen im Baukasten (lehrerStoffBauStartenAktion) mit Kurs, danach Thema für den Kurs freigeben.
 * Unter 14 gibt es keinen eigenen Weg: Wer die KI nicht nutzen darf (kiSperre, KI-Einwilligung fehlt nicht – die geht
 * hier direkt), bekommt wie bisher die Tour.
 *
 * Stand pro Person steckt in user.hinweise_gesehen (wie die Seiten-Touren), ohne neue Spalte:
 *   „erste-seite-spaeter“  = „Später“ gewählt → Karte auf Heute
 *   „erste-seite-bau-<id>“ = dieser Stapel wurde im Tutorial gestartet (zum Weitermachen nach dem Neuladen)
 *   „erste-seite-fertig“   = fertig oder Karte weggeklickt → nichts mehr zeigen
 */

export const ES_SPAETER = "erste-seite-spaeter";
export const ES_FERTIG = "erste-seite-fertig";
const ES_BAU = "erste-seite-bau-";

export type ErsteSeiteStand = {
  /** Tutorial überhaupt anbieten (Schalter an, Rolle passt, KI darf genutzt werden) */
  an: boolean;
  spaeter: boolean;
  fertig: boolean;
  /** im Tutorial gestarteter Stapel */
  bauId: number | null;
};

/** Gibt es für diese Person das Tutorial? (ohne Blick auf den gespeicherten Stand) */
export async function ersteSeiteMoeglich(ich: AktuellerNutzer): Promise<boolean> {
  if (ich.demo || ich.ansichtVon) return false;
  if (ich.rolle !== "mitglied" && ich.rolle !== "lehrkraft") return false;
  if (!(await schalterAn("erste_seite", ich))) return false;
  if (ich.rolle === "lehrkraft") return schalterAn("stoff", ich);
  if (!(await selbstBauenAn(ich))) return false;
  // unter 14 ohne Eltern-OK oder Alter noch nicht angegeben (streng, wie die neuen KI-Funktionen): die Tour wie bisher
  return !(await kiSperreStreng(ich));
}

export function standAus(hinweise: string[]): Omit<ErsteSeiteStand, "an"> {
  const bau = hinweise.filter((h) => h.startsWith(ES_BAU)).map((h) => Number(h.slice(ES_BAU.length))).filter((n) => Number.isInteger(n) && n > 0);
  return { spaeter: hinweise.includes(ES_SPAETER), fertig: hinweise.includes(ES_FERTIG), bauId: bau.length ? Math.max(...bau) : null };
}

export async function ersteSeiteStand(ich: AktuellerNutzer): Promise<ErsteSeiteStand> {
  const an = await ersteSeiteMoeglich(ich);
  const [z] = await db.select({ h: user.hinweiseGesehen }).from(user).where(eq(user.id, ich.id));
  return { an, ...standAus(z?.h ?? []) };
}

/** Eintrag in hinweise_gesehen setzen (doppelte fallen weg); alte Stapel-Einträge ersetzt ein neuer */
export async function standMerken(userId: string, eintrag: string) {
  const neu = JSON.stringify([eintrag]);
  const ohneAlteBau = eintrag.startsWith(ES_BAU)
    ? sql`(select coalesce(jsonb_agg(x), '[]'::jsonb) from jsonb_array_elements_text(${user.hinweiseGesehen}) as x where x not like ${ES_BAU + "%"})`
    : sql`${user.hinweiseGesehen}`;
  await db
    .update(user)
    .set({ hinweiseGesehen: sql`(select coalesce(jsonb_agg(distinct x), '[]'::jsonb) from jsonb_array_elements_text(${ohneAlteBau} || ${neu}::jsonb) as x)` })
    .where(eq(user.id, userId));
}

export const bauEintrag = (id: number) => `${ES_BAU}${id}`;

/**
 * Wohin „Lernseite öffnen“ führt (PA-004): die echte Lernseite (/fach/thema/seite), sobald Thema und Seite sichtbar sind
 * (Selbst bauen gibt sie gleich frei) – sonst die Vorschau unter /hochladen (auch Entwürfe, nur für die Person selbst).
 */
export async function seitenHref(seiteId: number): Promise<string> {
  const [z] = await db
    .select({ slug: stoffSeite.slug, themaId: stoffSeite.themaId, sichtbar: stoffSeite.sichtbar, themaSichtbar: stoffThema.sichtbar })
    .from(stoffSeite)
    .leftJoin(stoffThema, sql`${stoffThema.fach} || '/' || ${stoffThema.slug} = ${stoffSeite.themaId}`)
    .where(eq(stoffSeite.id, seiteId));
  return z?.sichtbar && z.themaSichtbar ? `/${z.themaId}/${z.slug}` : `/hochladen/vorschau/${seiteId}`;
}

export type EigeneSeite = { titel: string; href: string; themaId: string; fach: string };

/**
 * Die zuletzt selbst gebaute Lernseite (Selbst bauen: Thema gehört der Person, privat oder in einer Lerngruppe) – für die
 * Karte „Deine Seite … ist fertig“ und „Weiterlernen“ auf Heute. Vom Thema die erste Seite (Reihenfolge), null = noch keine.
 */
export async function eigeneLernseite(userId: string): Promise<EigeneSeite | null> {
  const [t] = await db
    .select({ themaId: stoffSeite.themaId })
    .from(stoffSeite)
    .innerJoin(themaInfo, eq(themaInfo.themaId, stoffSeite.themaId))
    .where(and(eq(themaInfo.besitzerId, userId), or(eq(themaInfo.privat, true), isNotNull(themaInfo.klasseId))))
    .groupBy(stoffSeite.themaId)
    .orderBy(desc(sql`max(${stoffSeite.erstelltAm})`))
    .limit(1);
  if (!t) return null;
  const [fach, slug] = t.themaId.split("/");
  const [[seite], [thema]] = await Promise.all([
    db.select({ id: stoffSeite.id }).from(stoffSeite).where(eq(stoffSeite.themaId, t.themaId)).orderBy(asc(stoffSeite.reihenfolge), asc(stoffSeite.id)).limit(1),
    db.select({ titel: stoffThema.titel }).from(stoffThema).where(and(eq(stoffThema.fach, fach), eq(stoffThema.slug, slug ?? ""))),
  ]);
  if (!seite) return null;
  return { titel: thema?.titel ?? slug ?? t.themaId, href: await seitenHref(seite.id), themaId: t.themaId, fach };
}
