import "server-only";
import { cache } from "react";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { fachInfo, kursThema, material, stoffSeite, stoffSeiteVersion, stoffThema, themaInfo, themaSichtbarkeit } from "@/lib/db/schema";
import { bloeckeSchema, seitenBloeckeSchema, type Block, type SeitenBlock } from "@/lib/bloecke";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Stoff, der im Browser angelegt wird (Baukasten): Fächer, Themen und Seiten aus Bausteinen.
 * lib/inhalte.ts mischt das mit dem Stoff aus dem Ordner inhalte/ – für Schüler sieht beides gleich aus.
 */

export type DbThema = typeof stoffThema.$inferSelect;
export type DbSeiteKurz = Omit<typeof stoffSeite.$inferSelect, "bloecke">;

/** Alles für die Inhaltslisten, einmal pro Anfrage (ohne die Bausteine selbst) */
export const dbStoffLaden = cache(async () => {
  const [faecher, themen, seiten] = await Promise.all([
    db.select().from(fachInfo),
    db.select().from(stoffThema),
    db
      .select({
        id: stoffSeite.id,
        themaId: stoffSeite.themaId,
        slug: stoffSeite.slug,
        titel: stoffSeite.titel,
        beschreibung: stoffSeite.beschreibung,
        ordner: stoffSeite.ordner,
        reihenfolge: stoffSeite.reihenfolge,
        sichtbar: stoffSeite.sichtbar,
        erstelltVon: stoffSeite.erstelltVon,
        aktualisiertVon: stoffSeite.aktualisiertVon,
        erstelltAm: stoffSeite.erstelltAm,
        aktualisiertAm: stoffSeite.aktualisiertAm,
        kurzId: stoffSeite.kurzId,
        ansichtVorschlag: stoffSeite.ansichtVorschlag,
      })
      .from(stoffSeite),
  ]);
  const seitenNachThema = new Map<string, DbSeiteKurz[]>();
  for (const s of seiten) seitenNachThema.set(s.themaId, [...(seitenNachThema.get(s.themaId) ?? []), s]);
  return { faecher, themen, seitenNachThema };
});

/** Die Bausteine einer Seite */
export async function seiteLesen(id: number) {
  const [s] = await db.select().from(stoffSeite).where(eq(stoffSeite.id, id));
  if (!s) return null;
  const g = bloeckeSchema.safeParse(s.bloecke);
  return { ...s, bloecke: g.success ? g.data : ([] as Block[]) };
}

/**
 * Die Bausteine einer Seite so, wie sie gespeichert sind – mit Layout-Blöcken (Abschnitt, Spalten, Raster, Tabs,
 * Aufklappen). Für den neuen Baukasten und die Anzeige der Lernseite; alles andere nutzt seiteLesen (flach).
 */
export async function seiteRohLesen(id: number) {
  const [s] = await db.select().from(stoffSeite).where(eq(stoffSeite.id, id));
  if (!s) return null;
  const g = seitenBloeckeSchema.safeParse(s.bloecke);
  return { ...s, bloecke: g.success ? g.data : ([] as SeitenBlock[]) };
}

/* ------------------------------ Rechte ------------------------------ */

/** Darf diese Person ein Thema bearbeiten (Seiten anlegen, ändern)? Admin immer, Lehrkräfte ihre eigenen Themen. */
export async function darfThemaBearbeiten(nutzer: AktuellerNutzer, themaId: string) {
  if (nutzer.rolle === "admin") return true;
  if (nutzer.rolle !== "lehrkraft") return false;
  const [i] = await db.select({ b: themaInfo.besitzerId }).from(themaInfo).where(eq(themaInfo.themaId, themaId));
  return i?.b === nutzer.id;
}

export async function eigeneThemaIds(nutzer: AktuellerNutzer): Promise<Set<string>> {
  const z = await db.select({ id: themaInfo.themaId }).from(themaInfo).where(eq(themaInfo.besitzerId, nutzer.id));
  return new Set(z.map((x) => x.id));
}

/* ------------------------------ Adressen ------------------------------ */

const UMLAUTE: Record<string, string> = { ä: "ae", ö: "oe", ü: "ue", ß: "ss", Ä: "ae", Ö: "oe", Ü: "ue" };

/** „Übungen zu Kapitel 3“ → „uebungen-zu-kapitel-3“ */
export function slugAus(text: string) {
  const s = text
    .replace(/[äöüßÄÖÜ]/g, (c) => UMLAUTE[c] ?? c)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return s || "seite";
}

/** Freie Adresse: „uebungen“, sonst „uebungen-2“, „uebungen-3“ … */
export function freierSlug(wunsch: string, belegt: Set<string>, reserviert?: Set<string>) {
  let s = wunsch;
  for (let i = 2; belegt.has(s) || reserviert?.has(s); i++) s = `${wunsch}-${i}`;
  return s;
}

/* ------------------------------ Fächer ------------------------------ */

export async function fachAnlegen(nutzer: AktuellerNutzer, slug: string, name: string) {
  await db.insert(fachInfo).values({ slug, name, erstelltVon: nutzer.id }).onConflictDoNothing();
}

/* ------------------------------ Themen ------------------------------ */

export type ThemaDaten = { titel: string; datum: string; beschreibung: string; nachschlagen?: boolean };

export async function dbThemaLesen(fach: string, slug: string) {
  const [t] = await db.select().from(stoffThema).where(and(eq(stoffThema.fach, fach), eq(stoffThema.slug, slug)));
  return t ?? null;
}

export async function dbThemaAnlegen(nutzer: AktuellerNutzer, fach: string, slug: string, d: ThemaDaten, kursId?: number | null) {
  return db.transaction(async (tx) => {
    const [neu] = await tx
      .insert(stoffThema)
      .values({ fach, slug, titel: d.titel, datum: d.datum, beschreibung: d.beschreibung, nachschlagen: d.nachschlagen ?? false, erstelltVon: nutzer.id, sichtbar: true })
      .returning();
    const themaId = `${fach}/${slug}`;
    // Wer das Thema anlegt, dem gehört es. Ohne Kurs sehen Schüler es noch nicht (Thema mit Besitzer, ohne Kurs).
    await tx
      .insert(themaInfo)
      .values({ themaId, besitzerId: nutzer.id })
      .onConflictDoUpdate({ target: themaInfo.themaId, set: { besitzerId: nutzer.id, aktualisiertAm: new Date() } });
    if (kursId) await tx.insert(kursThema).values({ kursId, themaId }).onConflictDoNothing();
    return neu;
  });
}

export async function dbThemaAendern(id: number, d: ThemaDaten & { sichtbar: boolean }) {
  await db
    .update(stoffThema)
    .set({ titel: d.titel, datum: d.datum, beschreibung: d.beschreibung, nachschlagen: d.nachschlagen ?? false, sichtbar: d.sichtbar, aktualisiertAm: new Date() })
    .where(eq(stoffThema.id, id));
}

/** Thema samt Seiten löschen. Material bleibt in der Bibliothek der Lehrkraft (ohne Thema). */
export async function dbThemaLoeschen(t: DbThema) {
  const themaId = `${t.fach}/${t.slug}`;
  await db.transaction(async (tx) => {
    await tx.delete(stoffSeite).where(eq(stoffSeite.themaId, themaId));
    await tx.delete(kursThema).where(eq(kursThema.themaId, themaId));
    await tx.delete(themaInfo).where(eq(themaInfo.themaId, themaId));
    await tx.delete(themaSichtbarkeit).where(eq(themaSichtbarkeit.themaId, themaId));
    await tx.update(material).set({ themaId: null }).where(eq(material.themaId, themaId));
    await tx.delete(stoffThema).where(eq(stoffThema.id, t.id));
  });
}

/* ------------------------------ Seiten ------------------------------ */

export async function seitenDesThemas(themaId: string) {
  return db
    .select({
      id: stoffSeite.id,
      slug: stoffSeite.slug,
      titel: stoffSeite.titel,
      beschreibung: stoffSeite.beschreibung,
      ordner: stoffSeite.ordner,
      reihenfolge: stoffSeite.reihenfolge,
      sichtbar: stoffSeite.sichtbar,
      aktualisiertAm: stoffSeite.aktualisiertAm,
      kurzId: stoffSeite.kurzId,
    })
    .from(stoffSeite)
    .where(eq(stoffSeite.themaId, themaId))
    .orderBy(asc(stoffSeite.reihenfolge), asc(stoffSeite.titel));
}

export async function seiteAnlegen(
  nutzer: AktuellerNutzer,
  themaId: string,
  d: { slug: string; titel: string; beschreibung?: string; ordner?: string; bloecke?: SeitenBlock[]; sichtbar?: boolean; ansichtVorschlag?: string | null },
) {
  const [max] = await db
    .select({ r: sql<number>`coalesce(max(${stoffSeite.reihenfolge}), 0)` })
    .from(stoffSeite)
    .where(eq(stoffSeite.themaId, themaId));
  const [neu] = await db
    .insert(stoffSeite)
    .values({
      themaId,
      slug: d.slug,
      titel: d.titel,
      beschreibung: d.beschreibung ?? "",
      ordner: d.ordner ?? "",
      bloecke: d.bloecke ?? [],
      sichtbar: d.sichtbar ?? false,
      ansichtVorschlag: d.ansichtVorschlag ?? null,
      reihenfolge: Number(max?.r ?? 0) + 10,
      erstelltVon: nutzer.id,
      aktualisiertVon: nutzer.id,
    })
    .returning({ id: stoffSeite.id });
  return neu.id;
}

const MAX_VERSIONEN = 30;

/** Bausteine speichern; die alte Fassung kommt in die Versionen (zum Zurückholen). */
export async function seiteSpeichern(
  nutzer: AktuellerNutzer,
  id: number,
  d: { titel: string; beschreibung: string; ordner: string; sichtbar: boolean; bloecke: Block[] },
  grund: string,
) {
  // Die alte Fassung so, wie sie gespeichert ist (mit Layout-Blöcken), damit „Zurückholen“ nichts verliert
  const alt = await seiteRohLesen(id);
  if (!alt) return;
  await db.transaction(async (tx) => {
    const geaendert = JSON.stringify(alt.bloecke) !== JSON.stringify(d.bloecke) || alt.titel !== d.titel;
    if (geaendert && alt.bloecke.length > 0) {
      await tx.insert(stoffSeiteVersion).values({ seiteId: id, titel: alt.titel, bloecke: alt.bloecke, grund, von: nutzer.id });
    }
    await tx
      .update(stoffSeite)
      .set({ titel: d.titel, beschreibung: d.beschreibung, ordner: d.ordner, sichtbar: d.sichtbar, bloecke: d.bloecke, aktualisiertVon: nutzer.id, aktualisiertAm: new Date() })
      .where(eq(stoffSeite.id, id));
    // nur die letzten Fassungen behalten
    await tx.execute(sql`
      delete from ${stoffSeiteVersion} where ${stoffSeiteVersion.seiteId} = ${id} and ${stoffSeiteVersion.id} not in (
        select ${stoffSeiteVersion.id} from ${stoffSeiteVersion} where ${stoffSeiteVersion.seiteId} = ${id}
        order by ${stoffSeiteVersion.erstelltAm} desc limit ${MAX_VERSIONEN})`);
  });
}

/** Abstand, in dem das Autospeichern des Baukastens höchstens eine neue Version anlegt */
const BAUKASTEN_VERSION_MINUTEN = 10;

/**
 * Baukasten: Bausteine mit Layout-Blöcken speichern (Autospeichern). Eine Version der alten Fassung entsteht, wenn
 * `version` gesetzt ist (Strg+S, Version zurückholen) oder die letzte Version älter als 10 Minuten ist bzw. von
 * jemand anderem stammt – sonst würde jedes Autospeichern eine Version anlegen.
 */
export async function seiteBaukastenSpeichern(nutzer: AktuellerNutzer, id: number, bloecke: SeitenBlock[], opt: { version: boolean; grund?: string }) {
  const alt = await seiteRohLesen(id);
  if (!alt) return { version: false };
  const geaendert = JSON.stringify(alt.bloecke) !== JSON.stringify(bloecke);
  let version = false;
  await db.transaction(async (tx) => {
    if (geaendert && alt.bloecke.length > 0) {
      const [letzte] = await tx
        .select({ von: stoffSeiteVersion.von, am: stoffSeiteVersion.erstelltAm })
        .from(stoffSeiteVersion)
        .where(eq(stoffSeiteVersion.seiteId, id))
        .orderBy(desc(stoffSeiteVersion.erstelltAm))
        .limit(1);
      const alterMin = letzte ? (Date.now() - letzte.am.getTime()) / 60_000 : Infinity;
      // Fassung von vor dem letzten Speichern durch eine andere Person oder durch den alten Editor: immer sichern
      const fremd = alt.aktualisiertVon !== nutzer.id;
      if (opt.version || fremd || !letzte || letzte.von !== nutzer.id || alterMin >= BAUKASTEN_VERSION_MINUTEN) {
        await tx.insert(stoffSeiteVersion).values({ seiteId: id, titel: alt.titel, bloecke: alt.bloecke, grund: opt.grund ?? "Baukasten", von: nutzer.id });
        version = true;
      }
    }
    if (geaendert) await tx.update(stoffSeite).set({ bloecke, aktualisiertVon: nutzer.id, aktualisiertAm: new Date() }).where(eq(stoffSeite.id, id));
    if (version)
      await tx.execute(sql`
        delete from ${stoffSeiteVersion} where ${stoffSeiteVersion.seiteId} = ${id} and ${stoffSeiteVersion.id} not in (
          select ${stoffSeiteVersion.id} from ${stoffSeiteVersion} where ${stoffSeiteVersion.seiteId} = ${id}
          order by ${stoffSeiteVersion.erstelltAm} desc limit ${MAX_VERSIONEN})`);
  });
  return { version, geaendert };
}

export async function seiteEinstellungen(id: number, d: { sichtbar?: boolean; ordner?: string; reihenfolge?: number }) {
  await db.update(stoffSeite).set(d).where(eq(stoffSeite.id, id));
}

export async function seiteLoeschen(id: number) {
  await db.delete(stoffSeite).where(eq(stoffSeite.id, id));
}

export async function versionenLesen(seiteId: number) {
  return db
    .select({ id: stoffSeiteVersion.id, titel: stoffSeiteVersion.titel, grund: stoffSeiteVersion.grund, erstelltAm: stoffSeiteVersion.erstelltAm })
    .from(stoffSeiteVersion)
    .where(eq(stoffSeiteVersion.seiteId, seiteId))
    .orderBy(desc(stoffSeiteVersion.erstelltAm));
}

export async function versionLesen(seiteId: number, versionId: number) {
  const [v] = await db
    .select()
    .from(stoffSeiteVersion)
    .where(and(eq(stoffSeiteVersion.id, versionId), eq(stoffSeiteVersion.seiteId, seiteId)));
  if (!v) return null;
  const g = bloeckeSchema.safeParse(v.bloecke);
  return g.success ? { titel: v.titel, bloecke: g.data } : null;
}

/** Eine Version mit ihren Layout-Blöcken (für den Baukasten) */
export async function versionRohLesen(seiteId: number, versionId: number) {
  const [v] = await db
    .select()
    .from(stoffSeiteVersion)
    .where(and(eq(stoffSeiteVersion.id, versionId), eq(stoffSeiteVersion.seiteId, seiteId)));
  if (!v) return null;
  const g = seitenBloeckeSchema.safeParse(v.bloecke);
  return g.success ? { titel: v.titel, bloecke: g.data } : null;
}

/** Reihenfolge der Seiten eines Themas setzen (ids in der neuen Reihenfolge) */
export async function seitenOrdnen(themaId: string, ids: number[]) {
  await db.transaction(async (tx) => {
    for (const [i, id] of ids.entries()) {
      await tx
        .update(stoffSeite)
        .set({ reihenfolge: (i + 1) * 10 })
        .where(and(eq(stoffSeite.id, id), eq(stoffSeite.themaId, themaId)));
    }
  });
}

/** Seiten-ids, die ein Material verwenden (für die Freigabe an Schüler) */
export async function seitenMitMaterial(materialId: number) {
  return db
    .select({ id: stoffSeite.id, themaId: stoffSeite.themaId, slug: stoffSeite.slug, sichtbar: stoffSeite.sichtbar })
    .from(stoffSeite)
    // auch in Layout-Blöcken (Spalten, Tabs …) – deshalb rekursiv über alle Ebenen
    .where(sql`jsonb_path_exists(${stoffSeite.bloecke}, 'strict $.** ? (@.materialId == $m)', jsonb_build_object('m', ${materialId}::int))`);
}

export async function seitenByIds(ids: number[]) {
  if (!ids.length) return [];
  return db.select({ id: stoffSeite.id, themaId: stoffSeite.themaId }).from(stoffSeite).where(inArray(stoffSeite.id, ids));
}
