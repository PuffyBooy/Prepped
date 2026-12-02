import "server-only";
import { randomBytes } from "node:crypto";
import { and, asc, eq, gt, inArray, isNull, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { klasse, klassenMitglied, stoffSeite, stoffThema, themaInfo, user, weitergabe } from "@/lib/db/schema";
import { NutzerFehler } from "@/lib/fehler";
import { tokenHash } from "@/lib/geheim";
import { nameGueltig, schuljahrVon } from "@/lib/gruppen";
import { neuerCode } from "@/lib/klassen";
import { schalterAn } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";
import { freierSlug } from "@/lib/stoff";
import { MAX_STUFE } from "@/lib/stufen";

/**
 * Etappe 5 (Schalter „teilen“): Lernstoff einer Gruppe weitergeben.
 *
 * 1. Parallelgruppen: Der Gruppen-Admin gibt ein Thema der Gruppe (thema_info.klasse_id) für die Parallelgruppen frei
 *    (thema_info.teilen = "parallel"). Parallel = Gruppen UND offizielle Klassen derselben Schule (klasse.schule_id) und
 *    derselben Schulstufe (klasse.stufe). Ohne Schule oder ohne Stufe gibt es keine Parallelgruppen.
 *    Deren Mitglieder sehen das Thema NUR LESEND. Entschieden wird das an EINER Stelle: lib/zugang.ts (zugangLesen) ruft
 *    parallelGeteilteThemen() – damit gilt es für Seiten, API, Suche und Tutor gleich. Bearbeiten, Hochladen und
 *    Freigeben hängen weiter an der Mitgliedschaft in der Gruppe (lib/gruppen.ts, lib/stoff-bau.ts) – nicht am Lesen.
 *    Schalter aus (für die Person, die liest) → wie bisher nur die eigene Gruppe.
 *
 * 2. Weitergabe an den nächsten Jahrgang: Der Gruppen-Admin erzeugt einen Link /gruppen/weitergabe/<token> (Tabelle
 *    weitergabe, nur der SHA-256 des Tokens wird gespeichert, 60 Tage gültig, einmal einlösbar). Wer ihn öffnet, legt eine
 *    NEUE Gruppe an (vorgaenger_id = alte Gruppe) und ist dort Gruppen-Admin. Die Themen werden KOPIERT (neue Thema-ids,
 *    alle Seiten) – ohne Mitglieder, Fortschritt, Prüfungen und Dateien (Bausteine mit Dateien/Bildern fallen weg).
 */

export const WEITERGABE_TAGE = 60;

/* ------------------------------ Parallelgruppen ------------------------------ */

type GruppeKurz = { id: number; schuleId: number | null; stufe: number | null; demoWelt: number | null };

/** Warum es keine Parallelgruppen gibt (null = es gibt welche, oder es könnte welche geben) */
export function parallelGrund(g: GruppeKurz): string | null {
  if (g.demoWelt !== null) return "In der Demo gibt es keine Parallelgruppen.";
  if (g.schuleId === null && g.stufe === null) return "Die Gruppe gehört zu keiner Schule und hat keine Schulstufe – deshalb gibt es keine Parallelgruppen.";
  if (g.schuleId === null) return "Die Gruppe gehört zu keiner Schule – deshalb gibt es keine Parallelgruppen.";
  if (g.stufe === null) return "Die Gruppe hat keine Schulstufe – leg sie unten fest, dann gibt es Parallelgruppen.";
  return null;
}

/** Gruppen und Klassen derselben Schule und Stufe (ohne die Gruppe selbst) */
export async function parallelGruppen(g: GruppeKurz) {
  if (parallelGrund(g)) return [];
  return db
    .select({ id: klasse.id, name: klasse.name, art: klasse.art })
    .from(klasse)
    .where(and(eq(klasse.schuleId, g.schuleId!), eq(klasse.stufe, g.stufe!), ne(klasse.id, g.id), isNull(klasse.demoWelt)))
    .orderBy(asc(klasse.name));
}

/**
 * Für lib/zugang.ts: Welche Themen darf diese Person lesen, weil eine Parallelgruppe sie freigegeben hat?
 * infos = alle Zeilen aus thema_info (hat zugangLesen schon geladen).
 */
export async function parallelGeteilteThemen(
  nutzer: Pick<AktuellerNutzer, "id" | "rolle" | "demo">,
  infos: { themaId: string; klasseId: number | null; teilen: string }[],
): Promise<Set<string>> {
  const geteilt = infos.filter((i) => i.klasseId !== null && i.teilen === "parallel");
  if (!geteilt.length || nutzer.demo) return new Set();
  if (!(await schalterAn("teilen", nutzer))) return new Set();
  const meine = await db
    .select({ schuleId: klasse.schuleId, stufe: klasse.stufe })
    .from(klasse)
    .innerJoin(klassenMitglied, eq(klassenMitglied.klasseId, klasse.id))
    .where(and(eq(klassenMitglied.userId, nutzer.id), isNull(klasse.demoWelt)));
  const paare = new Set(meine.filter((k) => k.schuleId !== null && k.stufe !== null).map((k) => `${k.schuleId}:${k.stufe}`));
  if (!paare.size) return new Set();
  const herkunft = await db
    .select({ id: klasse.id, schuleId: klasse.schuleId, stufe: klasse.stufe })
    .from(klasse)
    .where(and(inArray(klasse.id, [...new Set(geteilt.map((i) => i.klasseId as number))]), eq(klasse.art, "gruppe"), isNull(klasse.demoWelt)));
  const passt = new Set(herkunft.filter((h) => h.schuleId !== null && h.stufe !== null && paare.has(`${h.schuleId}:${h.stufe}`)).map((h) => h.id));
  return new Set(geteilt.filter((i) => passt.has(i.klasseId as number)).map((i) => i.themaId));
}

/** Themen der Gruppe mit Freigabe-Stand (für den Gruppen-Admin) */
export async function themenDerGruppe(klasseId: number) {
  return db
    .select({ themaId: themaInfo.themaId, teilen: themaInfo.teilen, geteiltAm: themaInfo.geteiltAm })
    .from(themaInfo)
    .where(eq(themaInfo.klasseId, klasseId));
}

/** Von Parallelgruppen freigegebene Themen (themaId → Name der Herkunftsgruppe) – für den Abschnitt in der Gruppe */
export async function vonParallelGeteilt(g: GruppeKurz): Promise<Map<string, string>> {
  const parallel = await parallelGruppen(g);
  const gruppen = parallel.filter((p) => p.art === "gruppe");
  if (!gruppen.length) return new Map();
  const name = new Map(gruppen.map((p) => [p.id, p.name]));
  const zeilen = await db
    .select({ themaId: themaInfo.themaId, klasseId: themaInfo.klasseId })
    .from(themaInfo)
    .where(and(eq(themaInfo.teilen, "parallel"), inArray(themaInfo.klasseId, [...name.keys()])));
  return new Map(zeilen.map((z) => [z.themaId, name.get(z.klasseId as number) ?? ""]));
}

/** Thema für die Parallelgruppen freigeben (an) oder zurücknehmen. Die aufrufende Funktion hat das Recht „teilen“ geprüft. */
export async function themaTeilen(ich: AktuellerNutzer, g: GruppeKurz, themaId: string, an: boolean) {
  const [info] = await db
    .select({ themaId: themaInfo.themaId })
    .from(themaInfo)
    .where(and(eq(themaInfo.themaId, themaId), eq(themaInfo.klasseId, g.id)));
  if (!info) throw new NutzerFehler("Dieses Thema gehört nicht zur Gruppe.");
  if (an) {
    const grund = parallelGrund(g);
    if (grund) throw new NutzerFehler(grund);
  }
  await db
    .update(themaInfo)
    .set(an ? { teilen: "parallel", geteiltVon: ich.id, geteiltAm: new Date(), aktualisiertAm: new Date() } : { teilen: "gruppe", geteiltVon: null, geteiltAm: null, aktualisiertAm: new Date() })
    .where(eq(themaInfo.themaId, themaId));
}

/** Schulstufe einer Gruppe setzen (null = keine) */
export async function gruppeStufeSetzen(klasseId: number, stufe: number | null) {
  await db
    .update(klasse)
    .set({ stufe })
    .where(and(eq(klasse.id, klasseId), eq(klasse.art, "gruppe")));
}

/* ------------------------------ Weitergabe ------------------------------ */

export type WeitergabeStatus = "gueltig" | "abgelaufen" | "eingeloest";

/** Zahl der freigegebenen (sichtbaren) Themen einer Gruppe */
export async function themenAnzahl(klasseId: number): Promise<number> {
  const [z] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(themaInfo)
    .innerJoin(stoffThema, sql`${themaInfo.themaId} = ${stoffThema.fach} || '/' || ${stoffThema.slug}`)
    .where(and(eq(themaInfo.klasseId, klasseId), eq(stoffThema.sichtbar, true)));
  return z?.n ?? 0;
}

/** Neuen Link anlegen – gibt den Token zurück (wird nur jetzt angezeigt, gespeichert ist nur der SHA-256) */
export async function weitergabeAnlegen(ich: AktuellerNutzer, klasseId: number): Promise<{ token: string; gueltigBis: Date }> {
  const token = randomBytes(18).toString("base64url");
  const gueltigBis = new Date(Date.now() + WEITERGABE_TAGE * 24 * 60 * 60 * 1000);
  await db.insert(weitergabe).values({ vonKlasseId: klasseId, tokenHash: tokenHash(token), erstelltVon: ich.id, gueltigBis });
  return { token, gueltigBis };
}

/** Noch offene Links der Gruppe (nicht eingelöst, nicht abgelaufen) */
export async function offeneWeitergaben(klasseId: number) {
  return db
    .select({ id: weitergabe.id, gueltigBis: weitergabe.gueltigBis, erstelltAm: weitergabe.erstelltAm })
    .from(weitergabe)
    .where(and(eq(weitergabe.vonKlasseId, klasseId), isNull(weitergabe.eingeloestAm), gt(weitergabe.gueltigBis, new Date())))
    .orderBy(asc(weitergabe.erstelltAm));
}

/** Alle offenen Links der Gruppe ungültig machen */
export async function weitergabenLoeschen(klasseId: number) {
  await db.delete(weitergabe).where(and(eq(weitergabe.vonKlasseId, klasseId), isNull(weitergabe.eingeloestAm)));
}

/** Zum Anzeigen der Seite hinter dem Link: Weitergabe + Gruppe, oder null wenn der Token unbekannt ist */
export async function weitergabeZuToken(token: string) {
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return null;
  const [z] = await db
    .select({ w: weitergabe, gruppe: { id: klasse.id, name: klasse.name, schuljahr: klasse.schuljahr, stufe: klasse.stufe, schuleId: klasse.schuleId, demoWelt: klasse.demoWelt } })
    .from(weitergabe)
    .innerJoin(klasse, eq(klasse.id, weitergabe.vonKlasseId))
    .where(eq(weitergabe.tokenHash, tokenHash(token)));
  if (!z || z.gruppe.demoWelt !== null) return null;
  const status: WeitergabeStatus = z.w.eingeloestAm ? "eingeloest" : z.w.gueltigBis <= new Date() ? "abgelaufen" : "gueltig";
  return { ...z, status, themen: await themenAnzahl(z.gruppe.id) };
}

/** Vorschlag für die neue Gruppe: Stufe + 1 (wenn es die gibt) und die Zahl vorne im Namen mitziehen („4b Mathe“ → „5b Mathe“) */
export function weitergabeVorschlag(alt: { name: string; stufe: number | null }): { name: string; stufe: number | null } {
  const stufe = alt.stufe !== null && alt.stufe + 1 <= MAX_STUFE ? alt.stufe + 1 : null;
  const m = alt.name.match(/^(\d{1,2})(?!\d)/);
  const name = stufe !== null && m && Number(m[1]) === alt.stufe ? `${stufe}${alt.name.slice(m[1].length)}` : alt.name;
  return { name, stufe };
}

/** Bausteine ohne Dateien (Bild, Video aus der Mediathek, Videostelle, Datei) – auch in Spalten, Tabs usw. */
export function ohneDateien(wert: unknown): unknown {
  if (Array.isArray(wert)) {
    return wert.filter((x) => !(x && typeof x === "object" && typeof (x as { materialId?: unknown }).materialId === "number" && (x as { materialId: number }).materialId > 0)).map(ohneDateien);
  }
  if (wert && typeof wert === "object") return Object.fromEntries(Object.entries(wert).map(([k, v]) => [k, ohneDateien(v)]));
  return wert;
}

/**
 * Link einlösen: neue Gruppe anlegen (die Person ist Gruppen-Admin), Themen kopieren, Link als eingelöst markieren –
 * alles in einer Transaktion (zweimal einlösen geht nicht, auch nicht gleichzeitig). Gibt die id der neuen Gruppe zurück.
 */
export async function weitergabeEinloesen(ich: AktuellerNutzer, token: string, d: { name: string; stufe: number | null }): Promise<{ klasseId: number; themen: number; vonName: string }> {
  const z = await weitergabeZuToken(token);
  if (!z) throw new NutzerFehler("Diesen Link gibt es nicht.");
  if (z.status === "eingeloest") throw new NutzerFehler("Dieser Link wurde schon eingelöst.");
  if (z.status === "abgelaufen") throw new NutzerFehler("Dieser Link ist abgelaufen. Bitte frag nach einem neuen.");
  const name = nameGueltig(d.name);
  const [u] = await db.select({ schuleId: user.hauptSchuleId }).from(user).where(eq(user.id, ich.id));
  const schuleId = z.gruppe.schuleId ?? u?.schuleId ?? null;
  // belegte Themen-Adressen aus dem Ordner inhalte/ (die aus der Datenbank kommen in der Transaktion dazu)
  const { faecherLesen } = await import("@/lib/inhalte");
  const ausOrdner = new Map((await faecherLesen({ auchUnsichtbare: true, auchLeere: true })).map((f) => [f.slug, new Set(f.themen.map((t) => t.slug))]));

  return db.transaction(async (tx) => {
    const [w] = await tx
      .update(weitergabe)
      .set({ eingeloestVon: ich.id, eingeloestAm: new Date() })
      .where(and(eq(weitergabe.id, z.w.id), isNull(weitergabe.eingeloestAm), gt(weitergabe.gueltigBis, new Date())))
      .returning({ id: weitergabe.id });
    if (!w) throw new NutzerFehler("Dieser Link wurde gerade schon eingelöst.");
    const [neu] = await tx
      .insert(klasse)
      .values({ name, schuljahr: schuljahrVon(), code: neuerCode(), art: "gruppe", besitzerId: ich.id, schuleId, stufe: d.stufe, vorgaengerId: z.gruppe.id })
      .returning({ id: klasse.id });
    await tx.insert(klassenMitglied).values({ klasseId: neu.id, userId: ich.id, rolle: "gruppen_admin" });

    const infos = await tx.select().from(themaInfo).where(eq(themaInfo.klasseId, z.gruppe.id));
    let themen = 0;
    for (const info of infos) {
      const [fach, slug] = info.themaId.split("/");
      if (!fach || !slug) continue;
      const [t] = await tx.select().from(stoffThema).where(and(eq(stoffThema.fach, fach), eq(stoffThema.slug, slug)));
      // Entwürfe (noch nicht freigegeben) bleiben, wo sie sind
      if (!t || !t.sichtbar) continue;
      const belegt = new Set([...(ausOrdner.get(fach) ?? []), ...(await tx.select({ s: stoffThema.slug }).from(stoffThema).where(eq(stoffThema.fach, fach))).map((x) => x.s)]);
      const neuSlug = freierSlug(t.slug, belegt);
      const neuId = `${fach}/${neuSlug}`;
      await tx.insert(stoffThema).values({
        fach,
        slug: neuSlug,
        titel: t.titel,
        datum: t.datum,
        beschreibung: t.beschreibung,
        sichtbar: true,
        nachschlagen: t.nachschlagen,
        erstelltVon: ich.id,
      });
      const seiten = await tx.select().from(stoffSeite).where(eq(stoffSeite.themaId, info.themaId));
      if (seiten.length) {
        await tx.insert(stoffSeite).values(
          seiten.map((s) => ({
            themaId: neuId,
            slug: s.slug,
            titel: s.titel,
            beschreibung: s.beschreibung,
            ordner: s.ordner,
            reihenfolge: s.reihenfolge,
            sichtbar: s.sichtbar,
            bloecke: ohneDateien(s.bloecke),
            erstelltVon: ich.id,
            aktualisiertVon: ich.id,
          })),
        );
      }
      await tx.insert(themaInfo).values({
        themaId: neuId,
        besitzerId: ich.id,
        fuerAlle: false,
        stufe: null,
        wofuer: info.wofuer,
        klasseId: neu.id,
        ki: info.ki,
        teilen: "gruppe",
        herkunftThemaId: info.themaId,
      });
      themen++;
    }
    await tx.update(weitergabe).set({ eingeloestKlasseId: neu.id }).where(eq(weitergabe.id, w.id));
    return { klasseId: neu.id, themen, vonName: z.gruppe.name };
  });
}

/** Darf diese Person die Weitergabe-Seite überhaupt sehen? (Schalter) */
export async function teilenAn(ich: Pick<AktuellerNutzer, "id" | "rolle" | "demo"> | null) {
  if (!ich || ich.demo) return false;
  return schalterAn("teilen", ich);
}
