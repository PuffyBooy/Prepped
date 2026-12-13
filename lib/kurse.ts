import "server-only";
import { cache } from "react";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { alsSystem } from "@/lib/db/rls";
import { klasse, klassenMitglied, kurs, kursKlasse, kursLehrkraft, kursThema, themaInfo, user } from "@/lib/db/schema";
import type { AktuellerNutzer } from "@/lib/session";
import { istSchulInstallation } from "@/lib/schul-installation";

/**
 * Kurse = Fach × Klasse(n) × Lehrkraft(en). Stoff (Themen, "fach/thema") gehört einer Lehrkraft und wird Kursen
 * zugewiesen. Schüler sehen den Stoff ihrer Kurse (siehe lib/zugang.ts).
 */

export type KursKurz = {
  id: number;
  fach: string;
  name: string;
  anzeige: string;
  klassen: { id: number; name: string }[];
  lehrkraefte: { id: string; name: string }[];
  themen: string[];
};

const nameSql = sql<string>`coalesce(nullif(trim(${user.vorname} || ' ' || ${user.nachname}), ''), ${user.displayUsername}, ${user.username}, ${user.name})`;

/** „Mathematik 8a/8b“ (oder der eigene Name) */
export function kursAnzeige(k: { name: string; fach: string }, klassen: { name: string }[], fachName?: string) {
  if (k.name.trim()) return k.name.trim();
  const fach = fachName ?? k.fach.charAt(0).toUpperCase() + k.fach.slice(1);
  return `${fach} ${klassen.map((x) => x.name).join("/")}`.trim();
}

/**
 * Rohdaten der Kurse – pro Anfrage je Kurs-Liste nur einmal lesen (Kopfzeile, Postfach und Seite fragen oft dieselben
 * Kurse ab). Schlüssel: die ids als Text, weil cache() Arrays nur nach Identität vergleicht.
 */
const detailsRoh = cache(async (schluessel: string) => {
  const ids = schluessel.split(",").map(Number);
  return Promise.all([
    db.select().from(kurs).where(inArray(kurs.id, ids)),
    db
      .select({ kursId: kursKlasse.kursId, id: klasse.id, name: klasse.name })
      .from(kursKlasse)
      .innerJoin(klasse, eq(klasse.id, kursKlasse.klasseId))
      .where(inArray(kursKlasse.kursId, ids))
      .orderBy(asc(klasse.name)),
    db
      .select({ kursId: kursLehrkraft.kursId, id: user.id, name: nameSql })
      .from(kursLehrkraft)
      .innerJoin(user, eq(user.id, kursLehrkraft.userId))
      .where(inArray(kursLehrkraft.kursId, ids)),
    db.select().from(kursThema).where(inArray(kursThema.kursId, ids)),
  ]);
});

async function details(ids: number[], fachNamen?: Map<string, string>): Promise<KursKurz[]> {
  if (!ids.length) return [];
  const [kurse, kl, lk, th] = await detailsRoh(ids.join(","));
  return kurse
    .map((k) => {
      const klassen = kl.filter((x) => x.kursId === k.id).map(({ id, name }) => ({ id, name }));
      return {
        id: k.id,
        fach: k.fach,
        name: k.name,
        anzeige: kursAnzeige(k, klassen, fachNamen?.get(k.fach)),
        klassen,
        lehrkraefte: lk.filter((x) => x.kursId === k.id).map(({ id, name }) => ({ id, name })),
        themen: th.filter((x) => x.kursId === k.id).map((x) => x.themaId),
      };
    })
    .sort((a, b) => a.anzeige.localeCompare(b.anzeige, "de"));
}

/** Darf diese Person den Kurs verwalten? Admin immer, sonst nur eingetragene Lehrkräfte. */
export async function darfKurs(nutzer: AktuellerNutzer, kursId: number) {
  if (nutzer.rolle === "admin") return true;
  if (nutzer.rolle !== "lehrkraft") return false;
  const [z] = await db
    .select({ k: kursLehrkraft.kursId })
    .from(kursLehrkraft)
    .where(and(eq(kursLehrkraft.kursId, kursId), eq(kursLehrkraft.userId, nutzer.id)));
  return Boolean(z);
}

/** ids der Kurse, die diese Person unterrichtet (Admin: alle) – pro Anfrage einmal */
const kursIdsDerLehrkraft = cache(async (rolle: string, userId: string): Promise<number[]> =>
  rolle === "admin"
    ? (await db.select({ id: kurs.id }).from(kurs).where(isNull(kurs.demoWelt))).map((z) => z.id)
    : (await db.select({ id: kursLehrkraft.kursId }).from(kursLehrkraft).where(eq(kursLehrkraft.userId, userId))).map((z) => z.id),
);

/** Kurse, die diese Person unterrichtet (Admin: alle). */
export async function kurseDerLehrkraft(nutzer: AktuellerNutzer, fachNamen?: Map<string, string>) {
  return details(await kursIdsDerLehrkraft(nutzer.rolle, nutzer.id), fachNamen);
}

/** ids der Kurse, in denen diese Person Schüler ist (über ihre Klassen) – pro Anfrage einmal */
export const kursIdsDesSchuelers = cache(async (userId: string): Promise<number[]> => {
  const z = await db
    .selectDistinct({ id: kursKlasse.kursId })
    .from(kursKlasse)
    .innerJoin(klassenMitglied, and(eq(klassenMitglied.klasseId, kursKlasse.klasseId), eq(klassenMitglied.rolle, "schueler")))
    .where(eq(klassenMitglied.userId, userId));
  return z.map((x) => x.id);
});

/**
 * Hat die Schüler:in eine Lehrkraft? (ein Kurs ihrer Klassen mit Lehrkraft, oder eine Lehrkraft als Mitglied in einer
 * ihrer Klassen). Nur dann zeigt die Oberfläche „Frage an die Lehrkraft“.
 */
export const hatLehrkraft = cache(async (userId: string): Promise<boolean> => {
  // eine einzige exists-Abfrage (läuft im Layout bei jedem Seitenaufruf von Schüler:innen)
  const r = await db.execute<{ ja: boolean }>(sql`select (
    exists (
      select 1 from kurs_klasse kk
      join kurs_lehrkraft kl on kl.kurs_id = kk.kurs_id
      join klassen_mitglied m on m.klasse_id = kk.klasse_id and m.rolle = 'schueler'
      where m.user_id = ${userId}
    ) or exists (
      select 1 from klassen_mitglied ich
      join klassen_mitglied l on l.klasse_id = ich.klasse_id and l.rolle = 'lehrkraft'
      where ich.user_id = ${userId}
    )
  ) as ja`);
  return Boolean(r.rows[0]?.ja);
});

export async function kurseDesSchuelers(userId: string, fachNamen?: Map<string, string>) {
  return details(await kursIdsDesSchuelers(userId), fachNamen);
}

export async function kursLesen(kursId: number, fachNamen?: Map<string, string>) {
  return (await details([kursId], fachNamen))[0] ?? null;
}

/** Kurse, die eine bestimmte Klasse umfassen */
export async function kurseDerKlasse(klasseId: number, fachNamen?: Map<string, string>) {
  const ids = (await db.select({ id: kursKlasse.kursId }).from(kursKlasse).where(eq(kursKlasse.klasseId, klasseId))).map((z) => z.id);
  return details(ids, fachNamen);
}

export async function kursAnlegen(nutzer: AktuellerNutzer, d: { fach: string; name: string; klassenIds: number[]; lehrkraftId?: string | null; ohneLehrkraft?: boolean }) {
  return db.transaction(async (tx) => {
    const [neu] = await tx.insert(kurs).values({ fach: d.fach, name: d.name, erstelltVon: nutzer.id, demoWelt: nutzer.demo }).returning({ id: kurs.id });
    if (d.klassenIds.length) await tx.insert(kursKlasse).values(d.klassenIds.map((klasseId) => ({ kursId: neu.id, klasseId })));
    // Der Admin kann den Kurs gleich einer anderen Lehrkraft geben; sonst unterrichtet man ihn selbst
    if (!(nutzer.rolle === "admin" && d.ohneLehrkraft)) {
      await tx.insert(kursLehrkraft).values({ kursId: neu.id, userId: (nutzer.rolle === "admin" && d.lehrkraftId) || nutzer.id });
    }
    return neu.id;
  });
}

export async function kursAendern(kursId: number, d: { name: string; klassenIds: number[] }) {
  await db.transaction(async (tx) => {
    await tx.update(kurs).set({ name: d.name }).where(eq(kurs.id, kursId));
    await tx.delete(kursKlasse).where(eq(kursKlasse.kursId, kursId));
    if (d.klassenIds.length) await tx.insert(kursKlasse).values(d.klassenIds.map((klasseId) => ({ kursId, klasseId })));
  });
}

export async function kursLoeschen(kursId: number) {
  await db.delete(kurs).where(eq(kurs.id, kursId));
}

/** Lehrkraft (Rolle lehrkraft oder admin) zum Kurs dazunehmen */
export async function kursLehrkraftDazu(kursId: number, benutzername: string): Promise<{ ok: boolean; text: string }> {
  const [u] = await db.select({ id: user.id, rolle: user.role }).from(user).where(eq(user.username, benutzername.trim().toLowerCase()));
  if (!u) return { ok: false, text: "Diesen Benutzernamen gibt es nicht." };
  if (u.rolle !== "lehrkraft" && u.rolle !== "admin") return { ok: false, text: "Diese Person ist keine Lehrkraft. Der Admin kann sie als Lehrkraft einladen." };
  await db.insert(kursLehrkraft).values({ kursId, userId: u.id }).onConflictDoNothing();
  return { ok: true, text: "Dazugenommen." };
}

export async function kursLehrkraftEntfernen(kursId: number, userId: string) {
  await db.delete(kursLehrkraft).where(and(eq(kursLehrkraft.kursId, kursId), eq(kursLehrkraft.userId, userId)));
}

/** Schüler eines Kurses (aus all seinen Klassen) */
export async function kursSchueler(kursId: number) {
  return db
    // username mit auswählen: bei DISTINCT muss alles, wonach sortiert wird, in der Auswahl stehen
    .selectDistinct({ userId: user.id, name: nameSql, klasse: klasse.name, klasseId: klasse.id, letzterLogin: user.lastLoginAt, username: user.username })
    .from(kursKlasse)
    .innerJoin(klassenMitglied, and(eq(klassenMitglied.klasseId, kursKlasse.klasseId), eq(klassenMitglied.rolle, "schueler")))
    .innerJoin(user, eq(user.id, klassenMitglied.userId))
    .innerJoin(klasse, eq(klasse.id, kursKlasse.klasseId))
    .where(eq(kursKlasse.kursId, kursId))
    .orderBy(asc(klasse.name), asc(user.username));
}

/* ---------------------------- Stoff (Themen) ---------------------------- */

/** klasseId: Etappe 4 – Stoff einer Gruppe (Schüler-Upload), nur deren Mitglieder sehen ihn (lib/zugang.ts) */
export type ThemaInfo = { themaId: string; besitzerId: string | null; fuerAlle: boolean; stufe: number | null; wofuer: string; klasseId: number | null };

export async function themaInfosLesen(): Promise<Map<string, ThemaInfo>> {
  const z = await db.select().from(themaInfo);
  return new Map(z.map((x) => [x.themaId, { themaId: x.themaId, besitzerId: x.besitzerId, fuerAlle: x.fuerAlle, stufe: x.stufe, wofuer: x.wofuer, klasseId: x.klasseId }]));
}

/** klasseId = Stoff einer Gruppe (Etappe 4), ki = von der KI erstellt */
export async function themaInfoSetzen(
  themaId: string,
  d: { besitzerId?: string | null; fuerAlle?: boolean; stufe?: number | null; wofuer?: string; klasseId?: number | null; ki?: boolean; privat?: boolean },
) {
  const set = Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined));
  await db
    .insert(themaInfo)
    .values({ themaId, besitzerId: d.besitzerId ?? null, fuerAlle: d.fuerAlle ?? false, stufe: d.stufe ?? null, wofuer: d.wofuer ?? "", klasseId: d.klasseId ?? null, ki: d.ki ?? false, privat: d.privat ?? false })
    .onConflictDoUpdate({ target: themaInfo.themaId, set: { ...set, aktualisiertAm: new Date() } });
}

/**
 * Darf diese Person ein Thema einem Kurs zuweisen? Admin immer; Lehrkräfte den allgemeinen Stoff (gehört niemandem),
 * ihren eigenen und „für alle“ freigegebenen.
 */
export function darfThemaZuweisen(nutzer: AktuellerNutzer, info: ThemaInfo | undefined) {
  // Etappe 4: Stoff einer Gruppe bleibt in der Gruppe (auch nicht über einen Kurs)
  if (info?.klasseId) return false;
  if (nutzer.rolle === "admin") return true;
  if (nutzer.rolle !== "lehrkraft") return false;
  return !info?.besitzerId || info.besitzerId === nutzer.id || info.fuerAlle;
}

export async function themaZuweisen(kursId: number, themaId: string, an: boolean) {
  if (an) await db.insert(kursThema).values({ kursId, themaId }).onConflictDoNothing();
  else await db.delete(kursThema).where(and(eq(kursThema.kursId, kursId), eq(kursThema.themaId, themaId)));
}

/** Zuweisungen aller Themen: themaId → Kurs-ids */
export async function themenZuweisungen(): Promise<Map<string, number[]>> {
  const z = await db.select({ themaId: kursThema.themaId, kursId: kursThema.kursId }).from(kursThema);
  const m = new Map<string, number[]>();
  for (const x of z) m.set(x.themaId, [...(m.get(x.themaId) ?? []), x.kursId]);
  return m;
}

/** Alle Lehrkräfte und Admins (für Auswahllisten) */
export async function lehrkraefteLesen() {
  return db
    .select({ id: user.id, name: nameSql, rolle: user.role })
    .from(user)
    .where(inArray(user.role, ["lehrkraft", "admin"]))
    .orderBy(asc(user.username));
}

/** Alle Klassen (für Auswahllisten beim Kurs-Anlegen) */
/**
 * Klassen, die diese Person einem Kurs geben darf: alle echten Klassen der Schule –
 * in der Demo nur die Klassen der eigenen Demo-Welt (Demo und echte Schule bleiben getrennt).
 */
/**
 * Welche Klassen eine Lehrkraft einem Kurs geben bzw. (mit gleichem Namen) übernehmen darf – als SQL-Bedingung auf
 * "klasse" (Zugriffsschutz, Audit K3/SEC-02). Ohne diese Grenze konnte jede Lehrkraft jede Klasse der Plattform an einen
 * eigenen Kurs hängen und sah dann Namen, Abgaben und Einreichungen fremder Schüler:innen. Erlaubt sind:
 *   1. eigene Klassen (Lehrkraft der Klasse) und Klassen der eigenen Kurse,
 *   2. Klassen an einer Schule, an der die Lehrkraft als Lehrkraft/Schul-Admin BESTÄTIGT ist (klasse.schule_id),
 *   3. Klassen, die eine Kollegin/ein Kollege dieser Schule unterrichtet (Lehrkraft der Klasse oder eines Kurses mit ihr).
 * In einer Schul-Installation (eine Schule, eigene Datenbank, lib/schul-installation.ts) gehören alle Klassen zur Schule.
 * Liest schul_mitglied anderer Personen: nur in einer Abfrage mit alsSystem() verwenden (RLS, siehe alleKlassen).
 */
export function klassenDerLehrkraftSql(lehrkraftId: string) {
  return sql`(
    ${klasse.id} in (
      select km.klasse_id from klassen_mitglied km where km.user_id = ${lehrkraftId} and km.rolle = 'lehrkraft'
      union
      select kk.klasse_id from kurs_klasse kk join kurs_lehrkraft kl on kl.kurs_id = kk.kurs_id where kl.user_id = ${lehrkraftId}
    )
    or exists (
      select 1 from schul_mitglied ich
      where ich.user_id = ${lehrkraftId} and ich.rolle in ('lehrkraft', 'schul_admin') and ich.bestaetigt_am is not null
        and (
          ich.schule_id = ${klasse.schuleId}
          or exists (
            select 1 from schul_mitglied kol
            where kol.schule_id = ich.schule_id and kol.rolle in ('lehrkraft', 'schul_admin')
              and kol.user_id in (
                select km.user_id from klassen_mitglied km where km.klasse_id = ${klasse.id} and km.rolle = 'lehrkraft'
                union
                select kl.user_id from kurs_klasse kk join kurs_lehrkraft kl on kl.kurs_id = kk.kurs_id where kk.klasse_id = ${klasse.id}
              )
          )
        )
    )
  )`;
}

/**
 * Klassen zur Auswahl (Kurs anlegen/ändern, Termine): Admin alle echten Klassen; Lehrkräfte nur die erlaubten
 * (klassenDerLehrkraftSql) – in einer Schul-Installation alle. kursId: dessen Klassen bleiben immer wählbar
 * (sonst verlöre eine Kollegin beim Speichern Klassen, die sie selbst nicht wählen dürfte).
 */
export async function alleKlassen(nutzer: Pick<AktuellerNutzer, "demo" | "rolle" | "id">, kursId?: number) {
  const begrenzt = nutzer.rolle !== "admin" && !istSchulInstallation();
  const abfrage = () => db
    .select({ id: klasse.id, name: klasse.name, schuljahr: klasse.schuljahr })
    .from(klasse)
    .where(
      and(
        nutzer.demo ? eq(klasse.demoWelt, nutzer.demo) : isNull(klasse.demoWelt),
        eq(klasse.art, "klasse"),
        begrenzt
          ? kursId
            ? sql`(${klassenDerLehrkraftSql(nutzer.id)} or ${klasse.id} in (select klasse_id from kurs_klasse where kurs_id = ${kursId}))`
            : klassenDerLehrkraftSql(nutzer.id)
          : undefined,
      ),
    )
    .orderBy(asc(klasse.name));
  // klassenDerLehrkraftSql liest schul_mitglied von Kolleg:innen – mit RLS sähe die Lehrkraft nur die eigene Zeile
  // (drizzle/0046_schulen.sql). Darum als System; die Grenze zieht die Bedingung selbst.
  return begrenzt ? alsSystem(async () => abfrage()) : abfrage();
}

/** Prüft am Server die Klassen-IDs aus dem Formular: nur Klassen, die alleKlassen(nutzer) auch anbietet. */
export async function klassenErlaubt(nutzer: Pick<AktuellerNutzer, "demo" | "rolle" | "id">, ids: number[], kursId?: number) {
  if (!ids.length) return true;
  const erlaubt = new Set((await alleKlassen(nutzer, kursId)).map((k) => k.id));
  return ids.every((id) => erlaubt.has(id));
}

/** Für Wünsche und Fragen: der Kurs eines Schülers in diesem Fach (null, wenn keiner oder kein Fach) */
export async function kursFuerFach(userId: string, fach: string | null): Promise<number | null> {
  if (!fach) return null;
  const [z] = await db
    .select({ id: kurs.id })
    .from(kurs)
    .innerJoin(kursKlasse, eq(kursKlasse.kursId, kurs.id))
    .innerJoin(klassenMitglied, and(eq(klassenMitglied.klasseId, kursKlasse.klasseId), eq(klassenMitglied.rolle, "schueler")))
    .where(and(eq(klassenMitglied.userId, userId), eq(kurs.fach, fach)))
    .orderBy(asc(kurs.id))
    .limit(1);
  return z?.id ?? null;
}

/** Welche Kurse jemand „sieht“: Schüler ihre Kurse, Lehrkräfte die eigenen, Admin alle (null). */
export async function sichtbareKursIds(nutzer: AktuellerNutzer): Promise<number[] | null> {
  if (nutzer.rolle === "admin") return null;
  if (nutzer.rolle === "lehrkraft") return (await db.select({ id: kursLehrkraft.kursId }).from(kursLehrkraft).where(eq(kursLehrkraft.userId, nutzer.id))).map((z) => z.id);
  return kursIdsDesSchuelers(nutzer.id);
}
