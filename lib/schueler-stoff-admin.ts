import "server-only";
import { and, eq, gte, inArray, isNotNull, isNull, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { klasse, klassenMitglied, kurs, kursKlasse, pruefung, pruefungKlasse, stoffBau, stoffSeite, stoffThema, themaInfo, user } from "@/lib/db/schema";
import { anzeigeNameSql } from "@/lib/nutzer-suche";

/**
 * Selbst bauen (Schalter „selbst_bauen“), Admin-Seite: Lernseiten, die Schüler:innen über „+ Hochladen“ nur für sich
 * gebaut haben (thema_info.privat = true, besitzerId = Schüler:in). Der Admin sieht sie in einer Liste
 * (/admin/schueler-stoff) und kann sie
 *   – für alle freigeben (allgemeiner Stoff: privat = false, besitzerId = null, klasseId = null, Stufe der Klasse),
 *   – für die Klasse freigeben (offizielle Klasse der Person: thema_info.klasseId; die eigene Prüfung wird eine
 *     Klassen-Prüfung: nurFuer = null + pruefung_klasse),
 *   – oder löschen.
 * Ein Eintrag = ein Upload (Stapel in stoff_bau mit privat = true); Themen ohne Stapel stehen einzeln.
 * Die Lehrkräfte der Kurse der Person im Fach bekommen Bescheid (lib/postfach.ts, neueSchuelerThemenFuerKurse).
 * Wer die privaten Themen sehen darf, regelt lib/zugang.ts (nicht hier).
 */

export type SchuelerStoffThema = { themaId: string; fach: string; slug: string; titel: string; seiten: number };
export type SchuelerStoffKlasse = { id: number; name: string; stufe: number | null; mitFach: boolean };
export type SchuelerStoffPruefung = { id: number; art: string; titel: string; datum: string; notiz: string; nurFuer: string | null };
export type SchuelerStoffEintrag = {
  schluessel: string;
  bauId: number | null;
  fach: string;
  themen: SchuelerStoffThema[];
  person: { id: string; name: string; benutzername: string } | null;
  klassen: SchuelerStoffKlasse[];
  pruefung: SchuelerStoffPruefung | null;
  wofuer: string;
  erstelltAm: Date;
};

type PlanRoh = { themen?: { themaId?: string; pruefungId?: number | null }[] } | null;

const themaIdSql = sql<string>`${stoffThema.fach} || '/' || ${stoffThema.slug}`;

/** Alle privaten Schüler-Themen (ohne Demo-Welten), neueste zuerst, zu Einträgen (pro Upload) zusammengefasst */
export async function schuelerStoffEintraege(): Promise<SchuelerStoffEintrag[]> {
  const themen = await db
    .select({
      themaId: themaInfo.themaId,
      besitzerId: themaInfo.besitzerId,
      wofuer: themaInfo.wofuer,
      aktualisiertAm: themaInfo.aktualisiertAm,
      titel: stoffThema.titel,
      erstelltAm: stoffThema.erstelltAm,
      seiten: sql<number>`(select count(*)::int from ${stoffSeite} s where s.thema_id = ${themaInfo.themaId})`,
    })
    .from(themaInfo)
    .leftJoin(stoffThema, eq(themaIdSql, themaInfo.themaId))
    .where(and(eq(themaInfo.privat, true), sql`not exists (select 1 from "user" u where u.id = ${themaInfo.besitzerId} and u.demo_welt is not null)`));
  if (!themen.length) return [];

  const personIds = [...new Set(themen.map((t) => t.besitzerId).filter((x): x is string => Boolean(x)))];
  const [personen, klassen, baue, pruefungen] = await Promise.all([
    personIds.length ? db.select({ id: user.id, name: anzeigeNameSql, benutzername: user.username }).from(user).where(inArray(user.id, personIds)) : [],
    personIds.length ? offizielleKlassenMitFach(personIds) : [],
    personIds.length
      ? db
          .select({ id: stoffBau.id, userId: stoffBau.userId, plan: stoffBau.plan, pruefungId: stoffBau.pruefungId, wofuer: stoffBau.wofuer, erstelltAm: stoffBau.erstelltAm })
          .from(stoffBau)
          .where(and(eq(stoffBau.privat, true), inArray(stoffBau.userId, personIds)))
      : [],
    personIds.length ? db.select().from(pruefung).where(inArray(pruefung.nurFuer, personIds)) : [],
  ]);

  // Thema → Stapel (über den Plan des Stapels)
  const bauVonThema = new Map<string, (typeof baue)[number] & { pruefungDesThemas: number | null }>();
  for (const b of baue) {
    for (const t of (b.plan as PlanRoh)?.themen ?? []) {
      if (t.themaId && b.userId) bauVonThema.set(`${b.userId}|${t.themaId}`, { ...b, pruefungDesThemas: t.pruefungId ?? b.pruefungId ?? null });
    }
  }
  // für Prüfungen, die schon Klassen-Prüfungen sind (nach „Für die Klasse“ steht der Eintrag nicht mehr hier) reicht nurFuer
  const pruefungZu = (personId: string | null, fach: string, slug: string, pruefungId: number | null) => {
    const eigene = pruefungen.filter((p) => p.nurFuer === personId);
    return (pruefungId ? eigene.find((p) => p.id === pruefungId) : undefined) ?? eigene.find((p) => p.fach === fach && p.themen.includes(slug)) ?? null;
  };

  const eintraege = new Map<string, SchuelerStoffEintrag>();
  for (const t of themen) {
    const [fach, slug = ""] = t.themaId.split("/");
    const bau = t.besitzerId ? bauVonThema.get(`${t.besitzerId}|${t.themaId}`) : undefined;
    const schluessel = bau ? `b${bau.id}` : `t${t.themaId}`;
    const thema: SchuelerStoffThema = { themaId: t.themaId, fach, slug, titel: t.titel ?? slug, seiten: t.seiten };
    const da = eintraege.get(schluessel);
    if (da) {
      da.themen.push(thema);
      if (!da.pruefung) da.pruefung = kurzPruefung(pruefungZu(t.besitzerId, fach, slug, bau?.pruefungDesThemas ?? null));
      continue;
    }
    const p = personen.find((x) => x.id === t.besitzerId);
    eintraege.set(schluessel, {
      schluessel,
      bauId: bau?.id ?? null,
      fach,
      themen: [thema],
      person: p ? { id: p.id, name: p.name, benutzername: p.benutzername ?? "" } : null,
      klassen: klassen
        .filter((k) => k.userId === t.besitzerId)
        .map((k) => ({ id: k.id, name: k.name, stufe: k.stufe, mitFach: k.faecher.includes(fach) }))
        // passende Klasse (Kurs in diesem Fach) zuerst
        .sort((a, b) => Number(b.mitFach) - Number(a.mitFach) || a.name.localeCompare(b.name, "de", { numeric: true })),
      pruefung: kurzPruefung(pruefungZu(t.besitzerId, fach, slug, bau?.pruefungDesThemas ?? null)),
      wofuer: t.wofuer || bau?.wofuer || "",
      erstelltAm: bau?.erstelltAm ?? t.erstelltAm ?? t.aktualisiertAm,
    });
  }
  return [...eintraege.values()].sort((a, b) => b.erstelltAm.getTime() - a.erstelltAm.getTime());
}

function kurzPruefung(p: typeof pruefung.$inferSelect | null): SchuelerStoffPruefung | null {
  return p ? { id: p.id, art: p.art, titel: p.titel, datum: p.datum, notiz: p.notiz, nurFuer: p.nurFuer } : null;
}

/** Offizielle Klassen (art = "klasse") der Personen, mit den Fächern ihrer Kurse */
async function offizielleKlassenMitFach(personIds: string[]) {
  const zeilen = await db
    .select({
      userId: klassenMitglied.userId,
      id: klasse.id,
      name: klasse.name,
      stufe: klasse.stufe,
      faecher: sql<string[]>`coalesce((select array_agg(distinct k.fach) from ${kursKlasse} kk join ${kurs} k on k.id = kk.kurs_id where kk.klasse_id = ${klasse.id}), '{}')`,
    })
    .from(klassenMitglied)
    .innerJoin(klasse, eq(klasse.id, klassenMitglied.klasseId))
    .where(and(inArray(klassenMitglied.userId, personIds), eq(klasse.art, "klasse"), eq(klassenMitglied.rolle, "schueler")));
  return zeilen;
}

/** Anzahl der Einträge, die auf den Admin warten (Zähler im Admin-Menü) – Themen, gezählt pro Person und Fach reicht nicht genau, also einfach Themen */
export async function schuelerStoffOffenAnzahl(): Promise<number> {
  const [z] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(themaInfo)
    .where(and(eq(themaInfo.privat, true), sql`not exists (select 1 from "user" u where u.id = ${themaInfo.besitzerId} and u.demo_welt is not null)`));
  return z?.n ?? 0;
}

/** Die privaten Themen genau dieser ids (alles andere wird ignoriert – so ändert der Admin nur Schüler-Stoff) */
async function privateThemen(themaIds: string[]) {
  if (!themaIds.length) return [];
  return db
    .select({ themaId: themaInfo.themaId, besitzerId: themaInfo.besitzerId })
    .from(themaInfo)
    .where(and(inArray(themaInfo.themaId, themaIds), eq(themaInfo.privat, true)));
}

/** Für alle freigeben: allgemeiner Stoff (niemandem zugeordnet), für die Schulstufe (null = alle Stufen) */
export async function schuelerStoffFuerAlle(themaIds: string[], stufe: number | null): Promise<number> {
  const themen = await privateThemen(themaIds);
  if (!themen.length) return 0;
  await db
    .update(themaInfo)
    .set({ privat: false, besitzerId: null, klasseId: null, fuerAlle: false, stufe, aktualisiertAm: new Date() })
    .where(inArray(themaInfo.themaId, themen.map((t) => t.themaId)));
  // die eigene Prüfung der Person bleibt ihre (ein Termin einer Person gilt nicht für alle)
  return themen.length;
}

/**
 * Für die (offizielle) Klasse freigeben: die Mitglieder der Klasse sehen das Thema (lib/zugang.ts, thema_info.klasseId),
 * die Person bleibt Besitzer:in. Die eigene Prüfung zu diesen Themen wird eine Klassen-Prüfung (nurFuer = null,
 * pruefung_klasse = die Klasse). Gibt null zurück, wenn die Person nicht in dieser Klasse ist.
 */
export async function schuelerStoffFuerKlasse(themaIds: string[], klasseId: number): Promise<{ themen: number; pruefungen: number } | null> {
  const themen = await privateThemen(themaIds);
  if (!themen.length) return { themen: 0, pruefungen: 0 };
  const personen = [...new Set(themen.map((t) => t.besitzerId))];
  if (personen.length !== 1 || !personen[0]) return null;
  const personId = personen[0];
  const [k] = await db
    .select({ id: klasse.id })
    .from(klasse)
    .innerJoin(klassenMitglied, and(eq(klassenMitglied.klasseId, klasse.id), eq(klassenMitglied.userId, personId)))
    .where(and(eq(klasse.id, klasseId), eq(klasse.art, "klasse")));
  if (!k) return null;

  const ids = themen.map((t) => t.themaId);
  // eigene Prüfungen der Person, die eines dieser Themen enthalten (pruefung.themen = Slugs im Fach)
  const eigene = await db.select().from(pruefung).where(eq(pruefung.nurFuer, personId));
  const passend = eigene.filter((p) => ids.some((id) => id.startsWith(`${p.fach}/`) && p.themen.includes(id.slice(p.fach.length + 1))));
  // dazu die Prüfung des Stapels (falls die Themen dort noch nicht eingetragen sind)
  const baue = await db
    .select({ plan: stoffBau.plan, pruefungId: stoffBau.pruefungId })
    .from(stoffBau)
    .where(and(eq(stoffBau.userId, personId), eq(stoffBau.privat, true)));
  for (const b of baue) {
    for (const t of (b.plan as PlanRoh)?.themen ?? []) {
      const pid = t.pruefungId ?? b.pruefungId;
      const p = pid ? eigene.find((x) => x.id === pid) : undefined;
      if (p && t.themaId && ids.includes(t.themaId) && !passend.includes(p)) passend.push(p);
    }
  }

  await db.transaction(async (tx) => {
    await tx.update(themaInfo).set({ privat: false, klasseId, fuerAlle: false, aktualisiertAm: new Date() }).where(inArray(themaInfo.themaId, ids));
    for (const p of passend) {
      await tx.update(pruefung).set({ nurFuer: null }).where(eq(pruefung.id, p.id));
      await tx.delete(pruefungKlasse).where(eq(pruefungKlasse.pruefungId, p.id));
      await tx.insert(pruefungKlasse).values({ pruefungId: p.id, klasseId });
    }
  });
  return { themen: ids.length, pruefungen: passend.length };
}

/**
 * Löschen: Themen mit allen Seiten weg (lib/stoff.ts dbThemaLoeschen). Die eigene Prüfung der Person bleibt (ihr
 * Termin), nur die gelöschten Themen werden aus ihr entfernt.
 */
export async function schuelerStoffLoeschen(themaIds: string[]): Promise<number> {
  const themen = await privateThemen(themaIds);
  if (!themen.length) return 0;
  const { dbThemaLesen, dbThemaLoeschen } = await import("@/lib/stoff");
  for (const { themaId, besitzerId } of themen) {
    const [fach, slug] = themaId.split("/");
    const t = fach && slug ? await dbThemaLesen(fach, slug) : null;
    if (t) await dbThemaLoeschen(t);
    else await db.delete(themaInfo).where(eq(themaInfo.themaId, themaId));
    if (besitzerId && fach && slug) {
      await db
        .update(pruefung)
        .set({ themen: sql`coalesce((select jsonb_agg(x) from jsonb_array_elements(${pruefung.themen}) x where x <> to_jsonb(${slug}::text)), '[]'::jsonb)` })
        .where(and(eq(pruefung.nurFuer, besitzerId), eq(pruefung.fach, fach), sql`${pruefung.themen} ? ${slug}`));
    }
  }
  return themen.length;
}

/** Für Protokoll und Rückmeldung: wem die Themen gehören */
export async function besitzerDerThemen(themaIds: string[]): Promise<string | null> {
  const t = await privateThemen(themaIds);
  return t.find((x) => x.besitzerId)?.besitzerId ?? null;
}

export type NeuesSchuelerThema = { themaId: string; titel: string; wofuer: string; kursId: number; person: string; zeit: Date };

/**
 * Postfach der Lehrkraft: private Themen der Schüler:innen ihrer Kurse im Fach des Kurses, seit `seit`.
 * (Ein Thema pro Kurs – sind zwei Kurse derselben Lehrkraft betroffen, zählt der erste.)
 */
export async function neueSchuelerThemenFuerKurse(kursIds: number[], seit: Date, demo: number | null): Promise<NeuesSchuelerThema[]> {
  if (!kursIds.length) return [];
  const zeilen = await db
    .selectDistinctOn([themaInfo.themaId], {
      themaId: themaInfo.themaId,
      titel: stoffThema.titel,
      wofuer: themaInfo.wofuer,
      kursId: kurs.id,
      person: anzeigeNameSql,
      zeit: stoffThema.erstelltAm,
    })
    .from(themaInfo)
    .innerJoin(stoffThema, eq(themaIdSql, themaInfo.themaId))
    .innerJoin(user, eq(user.id, themaInfo.besitzerId))
    .innerJoin(klassenMitglied, and(eq(klassenMitglied.userId, themaInfo.besitzerId), eq(klassenMitglied.rolle, "schueler")))
    .innerJoin(kursKlasse, eq(kursKlasse.klasseId, klassenMitglied.klasseId))
    .innerJoin(kurs, and(eq(kurs.id, kursKlasse.kursId), eq(kurs.fach, stoffThema.fach)))
    .where(
      and(
        // privat oder selbst mit der Klasse geteilt (Schalter „klasse_teilen“) – beides ohne Freigabe
        or(eq(themaInfo.privat, true), isNotNull(themaInfo.selbstGeteiltAm)),
        inArray(kurs.id, kursIds),
        gte(stoffThema.erstelltAm, seit),
        demo ? eq(user.demoWelt, demo) : isNull(user.demoWelt),
      ),
    )
    .orderBy(themaInfo.themaId, kurs.id)
    .limit(50);
  return zeilen;
}

/** Konto löschen (lib/meine-daten.ts): die noch privaten (und die selbst mit der Klasse geteilten) Themen dieser Person mit allen Seiten löschen */
export async function eigeneSchuelerThemenLoeschen(userId: string): Promise<number> {
  // selbst mit der Klasse Geteiltes (Schalter „klasse_teilen“) zuerst zurück auf privat – es wird mitgelöscht
  await db
    .update(themaInfo)
    .set({ privat: true, klasseId: null, selbstGeteiltAm: null })
    .where(and(eq(themaInfo.besitzerId, userId), isNotNull(themaInfo.selbstGeteiltAm)));
  const ids = await db
    .select({ themaId: themaInfo.themaId })
    .from(themaInfo)
    .where(and(eq(themaInfo.privat, true), eq(themaInfo.besitzerId, userId)));
  return schuelerStoffLoeschen(ids.map((x) => x.themaId));
}
