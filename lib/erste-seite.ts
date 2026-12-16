import "server-only";
import { and, asc, desc, eq, inArray, isNotNull, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { material, stoffSeite, stoffThema, themaInfo, user } from "@/lib/db/schema";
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
 *   „erste-seite-entwurf:{…}“ = Stand des offenen Assistenten (Schritt, Fach, Kurs, Wofür/Prüfung, hochgeladene Dateien,
 *                            kurzer Text) als JSON – nach dem Neuladen oder einem Umweg (z. B. Zustimmung woanders) geht
 *                            es dort weiter. Fällt weg, sobald gebaut wird oder das Tutorial fertig ist.
 */

export const ES_SPAETER = "erste-seite-spaeter";
export const ES_FERTIG = "erste-seite-fertig";
const ES_BAU = "erste-seite-bau-";
const ES_ENTWURF = "erste-seite-entwurf:";

/** Stand des offenen Assistenten (app/erste-seite/Assistent.tsx) */
export type ErsteSeiteEntwurf = {
  schritt: number;
  fach: string;
  kurs: string;
  erlaubt: boolean;
  dateien: { id: number; name: string }[];
  mitText: boolean;
  /** eingefügter Text – nur bis TEXT_MAX Zeichen gemerkt (sonst leer, dann geht es beim Stoff weiter) */
  text: string;
  wofuer: string;
  datum: string;
  zeit: string;
};
const TEXT_MAX = 4000;

const kurz = (x: unknown, n: number) => (typeof x === "string" ? x.slice(0, n) : "");

/** Entwurf aus dem Browser bzw. der Datenbank prüfen: nur bekannte Felder, Längen begrenzt; null = unbrauchbar */
export function entwurfPruefen(x: unknown): ErsteSeiteEntwurf | null {
  if (!x || typeof x !== "object") return null;
  const e = x as Record<string, unknown>;
  const schritt = Number(e.schritt);
  const dateien = Array.isArray(e.dateien)
    ? e.dateien
        .map((d) => ({ id: Number((d as { id?: unknown })?.id), name: kurz((d as { name?: unknown })?.name, 120) }))
        .filter((d) => Number.isInteger(d.id) && d.id > 0)
        .slice(0, 20)
    : [];
  const text = typeof e.text === "string" && e.text.length <= TEXT_MAX ? e.text : "";
  return {
    schritt: Number.isInteger(schritt) && schritt >= 0 && schritt <= 5 ? schritt : 0,
    fach: kurz(e.fach, 60),
    kurs: /^\d{0,10}$/.test(String(e.kurs ?? "")) ? String(e.kurs ?? "") : "",
    erlaubt: e.erlaubt === true,
    dateien,
    mitText: e.mitText === true,
    text,
    wofuer: kurz(e.wofuer, 60),
    datum: /^\d{4}-\d{2}-\d{2}$/.test(String(e.datum ?? "")) ? String(e.datum) : "",
    zeit: /^\d{2}:\d{2}$/.test(String(e.zeit ?? "")) ? String(e.zeit) : "",
  };
}

export const entwurfEintrag = (e: ErsteSeiteEntwurf) => ES_ENTWURF + JSON.stringify(e);

/** Gemerkte Dateien nur, wenn es das Material noch gibt und es der Person gehört */
export async function entwurfDateienPruefen(userId: string, e: ErsteSeiteEntwurf): Promise<ErsteSeiteEntwurf> {
  if (!e.dateien.length) return e;
  const da = await db
    .select({ id: material.id })
    .from(material)
    .where(and(eq(material.besitzerId, userId), inArray(material.id, e.dateien.map((d) => d.id))));
  const ids = new Set(da.map((d) => d.id));
  return { ...e, dateien: e.dateien.filter((d) => ids.has(d.id)) };
}

export type ErsteSeiteStand = {
  /** Tutorial überhaupt anbieten (Schalter an, Rolle passt, KI darf genutzt werden) */
  an: boolean;
  spaeter: boolean;
  fertig: boolean;
  /** im Tutorial gestarteter Stapel */
  bauId: number | null;
  /** offener Assistent (noch nicht gebaut) */
  entwurf: ErsteSeiteEntwurf | null;
};

/** Gibt es für diese Person das Tutorial? (ohne Blick auf den gespeicherten Stand) */
export async function ersteSeiteMoeglich(ich: AktuellerNutzer): Promise<boolean> {
  if (!(await ohneAlter(ich))) return false;
  if (ich.rolle === "lehrkraft") return true;
  // unter 14 ohne Eltern-OK oder Alter noch nicht angegeben (streng, wie die neuen KI-Funktionen): die Tour wie bisher
  return !(await kiSperreStreng(ich));
}

/** Alles außer dem Alter: Rolle, Schalter, Selbst bauen */
async function ohneAlter(ich: AktuellerNutzer): Promise<boolean> {
  if (ich.demo || ich.ansichtVon) return false;
  if (ich.rolle !== "mitglied" && ich.rolle !== "lehrkraft") return false;
  if (!(await schalterAn("erste_seite", ich))) return false;
  if (ich.rolle === "lehrkraft") return schalterAn("stoff", ich);
  return selbstBauenAn(ich);
}

/**
 * Wer /erste-seite direkt aufruft, aber (noch) keine KI nutzen darf (unter 14 ohne Eltern-OK, Alter offen): statt 404 der
 * ehrliche Grund und der bestehende Weg über Alter und Eltern. null = keine solche Sperre (dann gilt ersteSeiteMoeglich).
 */
export async function ersteSeiteElternSperre(ich: AktuellerNutzer) {
  if (ich.rolle !== "mitglied" || !(await ohneAlter(ich))) return null;
  return kiSperreStreng(ich);
}

export function standAus(hinweise: string[]): Omit<ErsteSeiteStand, "an"> {
  const bau = hinweise.filter((h) => h.startsWith(ES_BAU)).map((h) => Number(h.slice(ES_BAU.length))).filter((n) => Number.isInteger(n) && n > 0);
  const roh = hinweise.find((h) => h.startsWith(ES_ENTWURF));
  let entwurf: ErsteSeiteEntwurf | null = null;
  if (roh) {
    try {
      entwurf = entwurfPruefen(JSON.parse(roh.slice(ES_ENTWURF.length)));
    } catch {
      entwurf = null;
    }
  }
  return { spaeter: hinweise.includes(ES_SPAETER), fertig: hinweise.includes(ES_FERTIG), bauId: bau.length ? Math.max(...bau) : null, entwurf };
}

export async function ersteSeiteStand(ich: AktuellerNutzer): Promise<ErsteSeiteStand> {
  const an = await ersteSeiteMoeglich(ich);
  const [z] = await db.select({ h: user.hinweiseGesehen }).from(user).where(eq(user.id, ich.id));
  return { an, ...standAus(z?.h ?? []) };
}

/**
 * Eintrag in hinweise_gesehen setzen (doppelte fallen weg). Ein neuer Stapel ersetzt alte Stapel-Einträge, ein neuer
 * Entwurf den alten; mit Stapel oder „fertig“ fällt der Entwurf weg.
 */
export async function standMerken(userId: string, eintrag: string) {
  const neu = JSON.stringify([eintrag]);
  const weg = eintrag.startsWith(ES_BAU) ? [ES_BAU, ES_ENTWURF] : eintrag.startsWith(ES_ENTWURF) || eintrag === ES_FERTIG ? [ES_ENTWURF] : [];
  const ohneAlte = weg.length
    ? sql`(select coalesce(jsonb_agg(x), '[]'::jsonb) from jsonb_array_elements_text(${user.hinweiseGesehen}) as x where ${sql.join(
        weg.map((w) => sql`x not like ${w + "%"}`),
        sql` and `,
      )})`
    : sql`${user.hinweiseGesehen}`;
  await db
    .update(user)
    .set({ hinweiseGesehen: sql`(select coalesce(jsonb_agg(distinct x), '[]'::jsonb) from jsonb_array_elements_text(${ohneAlte} || ${neu}::jsonb) as x)` })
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
