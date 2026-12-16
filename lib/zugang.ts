import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { eq, inArray, sql } from "drizzle-orm";
import { klasse, kursLehrkraft, kursThema, stoffThema, themaInfo } from "@/lib/db/schema";
import { kursIdsDesSchuelers } from "@/lib/kurse";
import { gruppenIdsDerPerson } from "@/lib/gruppen";
import { klassenDesSchuelers } from "@/lib/klassen";
import { parallelGeteilteThemen } from "@/lib/teilen";
import type { AktuellerNutzer } from "@/lib/session";
import { schulformFuer } from "@/lib/schulform-server";

/**
 * Wer welchen Stoff sieht:
 * - Admin und Lehrkräfte: alles (Lehrkräfte brauchen den Überblick, um Stoff zuzuweisen) – außer Stoff einer Gruppe.
 * - Stoff einer Gruppe (Etappe 4, Schüler-Upload: thema_info.klasse_id): nur die Mitglieder dieser Gruppe und der Admin,
 *   auch keine anderen Lehrkräfte. Das gilt vor allen anderen Regeln.
 *   Etappe 5 (Schalter teilen, lib/teilen.ts): hat der Gruppen-Admin das Thema für die Parallelgruppen freigegeben
 *   (thema_info.teilen = "parallel"), lesen es auch die Mitglieder der Gruppen und Klassen derselben Schule und Stufe.
 * - Selbst gebauter Stoff (Schalter „selbst_bauen“, thema_info.privat): nur die Person, der er gehört (besitzerId), der
 *   Admin und die Lehrkräfte, die einen Kurs in diesem Fach mit einer Klasse dieser Person haben. Gilt vor allen anderen
 *   Regeln – bis der Admin ihn für alle oder eine Klasse freigibt (dann privat = false).
 * - Stoff einer offiziellen Klasse (thema_info.klasse_id zeigt auf klasse.art = "klasse", vom Admin „für die Klasse
 *   freigegeben“): die Mitglieder dieser Klasse, alle Lehrkräfte und der Admin.
 * - Schüler:
 *   - allgemeiner Stoff (gehört niemandem): der ihrer Schulstufe und aller Stufen davor; Stoff ohne Stufe sieht jeder.
 *     Wer in keiner Klasse mit Stufe ist, sieht allen allgemeinen Stoff.
 *   - Stoff einer Lehrkraft: nur, wenn er einem ihrer Kurse zugewiesen ist (oder „für alle“ freigegeben).
 *   - Zuweisen von allgemeinem Stoff an einen Kurs schränkt nichts ein – es markiert ihn nur als „Im Unterricht“.
 */
export type Zugang = {
  themaErlaubt: (themaId: string) => boolean;
  kursIds: Set<number> | null;
  /** Klassen der Person (nur Schüler, sonst null) – für Prüfungen, die nur für bestimmte Klassen gelten */
  klassenIds: Set<number> | null;
  /** höchste Schulstufe der eigenen Klassen (nur Schüler) */
  stufe: number | null;
  /** Gruppen der Person (alle Rollen): Prüfungen, die nur für Gruppen gelten, sehen nur deren Mitglieder */
  gruppenIds: Set<number>;
  /** Themen, die einem der eigenen Kurse zugewiesen sind („Im Unterricht“) */
  imUnterricht: Set<string>;
  /** Stufe eines Themas (allgemeiner Stoff), sonst null */
  themaStufe: (themaId: string) => number | null;
};

export const zugangLesen = cache(async (nutzer: AktuellerNutzer | null): Promise<Zugang> => {
  if (nutzer?.demo) return demoZugang(nutzer);
  const infos = await db.select().from(themaInfo);
  const stufeVon = new Map(infos.filter((i) => i.stufe !== null && !i.besitzerId).map((i) => [i.themaId, i.stufe as number]));
  const themaStufe = (id: string) => stufeVon.get(id) ?? null;
  const gruppenIds = new Set(nutzer ? await gruppenIdsDerPerson(nutzer.id) : []);
  // Stoff einer Gruppe: themaId → Gruppe (der Admin sieht ihn wie alles andere)
  const gruppeVon = new Map(infos.filter((i) => i.klasseId !== null && !i.privat).map((i) => [i.themaId, i.klasseId as number]));
  // Selbst bauen: Stoff für eine offizielle Klasse freigegeben – welche der Klassen sind offiziell, in welchen ist die Person?
  const klassenStoff = await klassenStoffLesen(nutzer, [...new Set(gruppeVon.values())]);
  // Etappe 5: von einer Parallelgruppe freigegeben (nur lesen – Bearbeiten hängt weiter an der Mitgliedschaft)
  const parallel = nutzer && nutzer.rolle !== "admin" ? await parallelGeteilteThemen(nutzer, infos) : new Set<string>();
  const gruppeErlaubt = (id: string) => {
    const g = gruppeVon.get(id);
    if (g === undefined) return null;
    if (klassenStoff.offiziell.has(g)) return klassenStoff.meine.has(g) || nutzer?.rolle === "lehrkraft";
    return gruppenIds.has(g) || parallel.has(id);
  };
  // Selbst bauen: privater Stoff – themaId → Besitzer:in; Lehrkräfte sehen ihn nur über einen passenden Kurs
  const privatVon = new Map(infos.filter((i) => i.privat).map((i) => [i.themaId, i.besitzerId]));
  const privatLehrkraft = nutzer?.rolle === "lehrkraft" && privatVon.size ? await privatFuerLehrkraft(nutzer.id) : new Set<string>();
  const privatErlaubt = (id: string) => {
    if (!privatVon.has(id)) return null;
    return Boolean(nutzer) && (privatVon.get(id) === nutzer?.id || privatLehrkraft.has(id));
  };
  const erlaubtVorab = (id: string) => privatErlaubt(id) ?? gruppeErlaubt(id);
  if (nutzer?.rolle === "admin") return { themaErlaubt: () => true, kursIds: null, klassenIds: null, gruppenIds, stufe: null, imUnterricht: new Set(), themaStufe };
  if (!nutzer || nutzer.rolle !== "mitglied") return { themaErlaubt: (id) => erlaubtVorab(id) ?? true, kursIds: null, klassenIds: null, gruppenIds, stufe: null, imUnterricht: new Set(), themaStufe };
  const [kursIds, zuweisungen, klassen] = await Promise.all([
    kursIdsDesSchuelers(nutzer.id),
    db.select({ themaId: kursThema.themaId, kursId: kursThema.kursId }).from(kursThema),
    klassenDesSchuelers(nutzer.id),
  ]);
  const meine = new Set(kursIds);
  const stufen = klassen.map((k) => k.stufe).filter((s): s is number => s !== null);
  const meineStufe = stufen.length ? Math.max(...stufen) : null;
  const fuerAlle = new Set(infos.filter((i) => i.fuerAlle).map((i) => i.themaId));
  const mitBesitzer = new Set(infos.filter((i) => i.besitzerId).map((i) => i.themaId));
  const erlaubt = new Set(zuweisungen.filter((z) => meine.has(z.kursId)).map((z) => z.themaId));
  return {
    themaErlaubt: (id) => {
      const g = erlaubtVorab(id);
      if (g !== null) return g;
      if (fuerAlle.has(id) || erlaubt.has(id)) return true;
      if (mitBesitzer.has(id)) return false;
      const st = stufeVon.get(id);
      return st === undefined || meineStufe === null || st <= meineStufe;
    },
    kursIds: meine,
    klassenIds: new Set(klassen.map((k) => k.id)),
    gruppenIds,
    stufe: meineStufe,
    imUnterricht: erlaubt,
    themaStufe,
  };
});

/**
 * Selbst bauen: Klassen, auf die Stoff zeigt (thema_info.klasse_id) – welche davon offizielle Klassen sind (art „klasse“,
 * vom Admin „für die Klasse freigegeben“) und in welchen davon die Person Mitglied ist.
 */
async function klassenStoffLesen(nutzer: AktuellerNutzer | null, ids: number[]) {
  if (!ids.length) return { offiziell: new Set<number>(), meine: new Set<number>() };
  const zeilen = await db.select({ id: klasse.id, art: klasse.art }).from(klasse).where(inArray(klasse.id, ids));
  const off = new Set(zeilen.filter((k) => k.art !== "gruppe").map((k) => k.id));
  if (!off.size || !nutzer) return { offiziell: off, meine: new Set<number>() };
  const meine = await db.execute<{ id: number }>(
    sql`select klasse_id as id from klassen_mitglied where user_id = ${nutzer.id} and klasse_id in (${sql.join([...off].map((x) => sql`${x}`), sql`, `)})`,
  );
  return { offiziell: off, meine: new Set(meine.rows.map((r) => Number(r.id))) };
}

/**
 * Selbst bauen: private Themen, die diese Lehrkraft sehen darf – die Person, der das Thema gehört, ist Schüler:in in einer
 * Klasse eines Kurses dieser Lehrkraft, und der Kurs hat das Fach des Themas.
 */
async function privatFuerLehrkraft(lehrkraftId: string): Promise<Set<string>> {
  const z = await db.execute<{ thema_id: string }>(sql`
    select distinct ti.thema_id from thema_info ti
    join klassen_mitglied m on m.user_id = ti.besitzer_id and m.rolle = 'schueler'
    join kurs_klasse kk on kk.klasse_id = m.klasse_id
    join kurs k on k.id = kk.kurs_id and k.fach = split_part(ti.thema_id, '/', 1)
    join kurs_lehrkraft kl on kl.kurs_id = k.id and kl.user_id = ${lehrkraftId}
    where ti.privat`);
  return new Set(z.rows.map((r) => r.thema_id));
}

/** Optionen für die Inhalts-Funktionen (faecherLesen, themaLesen, bereichLesen, pruefungenLesen) */
export async function inhaltOptionen(nutzer: AktuellerNutzer | null) {
  // beides pro Anfrage gemerkt (zugangLesen, schulformStand)
  const [z, schulform] = await Promise.all([zugangLesen(nutzer), schulformFuer(nutzer)]);
  return {
    auchUnsichtbare: nutzer?.rolle === "admin" && !nutzer.demo,
    zugang: z.themaErlaubt,
    kursIds: z.kursIds,
    klassenIds: z.klassenIds,
    gruppenIds: z.gruppenIds,
    nurKurse: Boolean(nutzer?.demo),
    // Themen mit "nurDemo" (thema.json) gibt es nur in einer Demo
    demo: Boolean(nutzer?.demo),
    // eigene Prüfungen (lib/pruefungen.ts) nur für die Person selbst – nicht beim „Ansehen als“ und nicht in der Demo
    nutzerId: nutzer && !nutzer.ansichtVon && !nutzer.demo ? nutzer.id : null,
    // nur Vorsortieren (lib/schulform.ts), nimmt nichts weg
    schulform,
  };
}

/**
 * Demo (anonyme Besucher): nur der allgemeine Stoff aus dem Ordner inhalte/ – nichts, was eine Lehrkraft selbst
 * angelegt hat oder was jemandem gehört – und nur Prüfungen der eigenen Demo-Kurse.
 */
export function demoThemaErlaubtAus(infos: { themaId: string; besitzerId: string | null }[], dbThemen: { fach: string; slug: string }[]) {
  const gesperrt = new Set([...infos.filter((i) => i.besitzerId).map((i) => i.themaId), ...dbThemen.map((t) => `${t.fach}/${t.slug}`)]);
  return (id: string) => !gesperrt.has(id);
}

async function demoZugang(nutzer: AktuellerNutzer): Promise<Zugang> {
  const [infos, dbThemen, kursIds, klassen] = await Promise.all([
    db.select({ themaId: themaInfo.themaId, besitzerId: themaInfo.besitzerId }).from(themaInfo),
    db.select({ fach: stoffThema.fach, slug: stoffThema.slug }).from(stoffThema),
    nutzer.rolle === "mitglied"
      ? kursIdsDesSchuelers(nutzer.id)
      : db
          .select({ id: kursLehrkraft.kursId })
          .from(kursLehrkraft)
          .where(eq(kursLehrkraft.userId, nutzer.id))
          .then((z) => z.map((x) => x.id)),
    nutzer.rolle === "mitglied" ? klassenDesSchuelers(nutzer.id) : Promise.resolve(null),
  ]);
  const zuweisungen = kursIds.length ? await db.select({ themaId: kursThema.themaId, kursId: kursThema.kursId }).from(kursThema) : [];
  const meine = new Set(kursIds);
  return {
    themaErlaubt: demoThemaErlaubtAus(infos, dbThemen),
    kursIds: meine,
    klassenIds: klassen ? new Set(klassen.map((k) => k.id)) : null,
    gruppenIds: new Set(),
    stufe: 7,
    imUnterricht: new Set(zuweisungen.filter((z) => meine.has(z.kursId)).map((z) => z.themaId)),
    themaStufe: () => null,
  };
}
