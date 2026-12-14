import "server-only";
import { and, asc, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { alsSystem } from "@/lib/db/rls";
import { klasse, klassenMitglied, schule, seitenaufruf, user, uebungsVersuch } from "@/lib/db/schema";
import { personBild, type Avatar, type PersonBild } from "@/lib/avatar";
import { personZuBenutzername } from "@/lib/benutzername";
import { hatBlockiert } from "@/lib/blockieren";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Etappe 8 · Profilbild und Mini-Profil am Server.
 *   bildVon        Avatar bzw. Initialen einer Person (Kopfzeile, Konto)
 *   miniProfil     /profil/[benutzername] (/@name): nur für Leute aus einer gemeinsamen Gruppe oder Klasse, sonst null
 *                  (die Seite zeigt dann „nicht gefunden“ – Fremde erfahren nicht, ob es die Person gibt)
 * Datenschutz: keine Suche nach Personen, keine Noten, keine Ergebnisse – nur Avatar, Namen, Klasse, Schule, Lerntage.
 */

/** Profilbild einer Person. avatarAn = Schalter „avatar“ für die Person, die schaut (sonst immer Initialen). */
export async function bildVon(userId: string, avatarAn: boolean): Promise<PersonBild> {
  const [u] = await db
    .select({ vorname: user.vorname, nachname: user.nachname, benutzername: sql<string>`coalesce(${user.displayUsername}, ${user.username})`, avatar: user.avatar, bildFarbe: user.bildFarbe })
    .from(user)
    .where(eq(user.id, userId));
  return personBild(u ?? {}, avatarAn);
}

/** Avatar speichern (null = wieder Initialen) */
export async function avatarSpeichern(userId: string, a: Avatar | null) {
  await db
    .update(user)
    .set({ avatar: a ? { ...a } : null })
    .where(eq(user.id, userId));
}

/** Gruppen und Klassen, in denen beide Mitglied sind */
export async function gemeinsameGruppen(ichId: string, andereId: string) {
  const andere = db.select({ id: klassenMitglied.klasseId }).from(klassenMitglied).where(eq(klassenMitglied.userId, andereId));
  return db
    .select({ id: klasse.id, name: klasse.name, art: klasse.art, kurzId: klasse.kurzId })
    .from(klasse)
    .innerJoin(klassenMitglied, eq(klassenMitglied.klasseId, klasse.id))
    .where(and(eq(klassenMitglied.userId, ichId), inArray(klasse.id, andere)))
    .orderBy(asc(klasse.name));
}

/** Lerntage der letzten 30 Tage und die Serie (Tage in Folge bis heute bzw. gestern) – aus geöffneten Lernseiten und Übungen */
async function lernTage(userId: string): Promise<{ tage: number; serie: number }> {
  const seit = new Date(Date.now() - 30 * 86_400_000);
  const tag = (spalte: typeof seitenaufruf.erstelltAm | typeof uebungsVersuch.erstelltAm) => sql<string>`to_char(${spalte} at time zone 'Europe/Vienna', 'YYYY-MM-DD')`;
  const [a, b] = await alsSystem(() =>
    Promise.all([
      db
        .selectDistinct({ t: tag(seitenaufruf.erstelltAm) })
        .from(seitenaufruf)
        .where(and(eq(seitenaufruf.userId, userId), gte(seitenaufruf.erstelltAm, seit))),
      db
        .selectDistinct({ t: tag(uebungsVersuch.erstelltAm) })
        .from(uebungsVersuch)
        .where(and(eq(uebungsVersuch.userId, userId), gte(uebungsVersuch.erstelltAm, seit))),
    ]),
  );
  const tage = new Set([...a, ...b].map((z) => z.t));
  const wien = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Europe/Vienna" });
  let serie = 0;
  let d = new Date();
  // heute noch nicht gelernt: die Serie von gestern zählt noch
  if (!tage.has(wien(d))) d = new Date(d.getTime() - 86_400_000);
  while (tage.has(wien(d))) {
    serie++;
    d = new Date(d.getTime() - 86_400_000);
  }
  return { tage: tage.size, serie };
}

export type MiniProfil = {
  id: string;
  benutzername: string;
  name: string;
  bild: PersonBild;
  klassen: string[];
  schule: string | null;
  /** null = ausgeblendet (keine Lerntage oder „Wer lernt was“ im Konto ausgeschaltet) */
  lernen: { tage: number; serie: number } | null;
  gemeinsam: { id: number; name: string; art: string; kurzId: string }[];
  ichSelbst: boolean;
  /** ich habe die Person blockiert (Knopf „Aufheben“ statt „Blockieren“) */
  vonMirBlockiert: boolean;
};

/**
 * Mini-Profil zu einem Benutzernamen, wie es „ich“ sehen darf. { weiter } = alter Name (noch reserviert) → neuer Name.
 * null, wenn es die Person nicht gibt ODER keine gemeinsame Gruppe/Klasse besteht (auch Demo und echte Welt getrennt).
 */
export async function miniProfil(ich: AktuellerNutzer, nameRoh: string, avatarAn: boolean): Promise<MiniProfil | { weiter: string } | null> {
  const t = await personZuBenutzername(nameRoh);
  if (!t) return null;
  if ("weiter" in t) return t;
  const ichSelbst = t.id === ich.id;
  const gemeinsam = ichSelbst ? [] : await gemeinsameGruppen(ich.id, t.id);
  if (!ichSelbst && gemeinsam.length === 0) return null;
  // Kinderschutz (lib/blockieren.ts): wer blockiert wurde, sieht das Profil nicht (wie „gibt es nicht“)
  if (!ichSelbst && (await hatBlockiert(t.id, ich.id))) return null;
  const vonMirBlockiert = !ichSelbst && (await hatBlockiert(ich.id, t.id));
  const [u] = await db
    .select({
      vorname: user.vorname,
      nachname: user.nachname,
      benutzername: sql<string>`coalesce(${user.displayUsername}, ${user.username})`,
      avatar: user.avatar,
      bildFarbe: user.bildFarbe,
      lernenZeigen: user.lernenZeigen,
      demo: user.demoWelt,
      schule: schule.name,
    })
    .from(user)
    .leftJoin(schule, eq(schule.id, user.hauptSchuleId))
    .where(eq(user.id, t.id));
  if (!u || (u.demo ?? null) !== (ich.demo ?? null)) return null;
  const klassen = await db
    .select({ name: klasse.name })
    .from(klasse)
    .innerJoin(klassenMitglied, eq(klassenMitglied.klasseId, klasse.id))
    .where(and(eq(klassenMitglied.userId, t.id), eq(klasse.art, "klasse")))
    .orderBy(asc(klasse.name));
  const lernen = u.lernenZeigen ? await lernTage(t.id) : null;
  return {
    id: t.id,
    benutzername: u.benutzername,
    name: [u.vorname, u.nachname].filter(Boolean).join(" ") || u.benutzername,
    bild: personBild(u, avatarAn),
    klassen: [...new Set(klassen.map((k) => k.name))],
    schule: u.schule ?? null,
    lernen: lernen && lernen.tage > 0 ? lernen : null,
    gemeinsam,
    ichSelbst,
    vonMirBlockiert,
  };
}

/** Avatar-Daten mehrerer Personen (für Listen: Ranglisten, „Wer lernt was“) */
export async function bilderVon(ids: string[], avatarAn: boolean): Promise<Map<string, PersonBild>> {
  if (!ids.length) return new Map();
  const zeilen = await db
    .select({ id: user.id, vorname: user.vorname, nachname: user.nachname, benutzername: sql<string>`coalesce(${user.displayUsername}, ${user.username})`, avatar: user.avatar, bildFarbe: user.bildFarbe })
    .from(user)
    .where(inArray(user.id, [...new Set(ids)]));
  return new Map(zeilen.map((z) => [z.id, personBild(z, avatarAn)]));
}

