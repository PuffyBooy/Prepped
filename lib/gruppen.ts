import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { klasse, klassenMitglied, pruefung, pruefungKlasse, themaInfo, user, type GruppenRechteEinstellung } from "@/lib/db/schema";
import { codeEinloesen } from "@/lib/einladungen";
import { NutzerFehler } from "@/lib/fehler";
import { beitreten, klasseLesen, neuerCode } from "@/lib/klassen";
import { gruppennameUnpassend } from "@/lib/namenspruefung";
import type { AktuellerNutzer } from "@/lib/session";
import { heuteInWien } from "@/lib/zeit";

/**
 * Gruppen: Schüler legen selbst eine Gruppe an (Lerngruppe, Klasse ohne Lehrkraft …), andere treten mit dem Code
 * oder dem Link bei. Technisch ist eine Gruppe eine Zeile in „klasse“ mit art = "gruppe" –
 * Mitglieder, Codes, Prüfungen pro Klasse, Kalender und Suche funktionieren dadurch wie bei Klassen.
 *
 * WER WAS DARF steht an EINER Stelle: gruppenRechte(). Jede Seite und jede Server-Funktion unter /gruppen
 * (und Wünsche/Fragen/Mitschriften mit Gruppenbezug) holt sich die Rechte über gruppeMitRechten().
 */

export type GruppenArt = "klasse" | "gruppe";
export type RolleInGruppe = "gruppen_admin" | "schueler" | "lehrkraft";

export const ROLLEN_TEXT: Record<RolleInGruppe, string> = { gruppen_admin: "Gruppen-Admin", schueler: "Mitglied", lehrkraft: "Lehrkraft" };
export const NAME_MAX = 60;

export type GruppenRechte = {
  /** Seite, Mitglieder, Prüfungen, Wünsche, Fragen und Dateien sehen */
  sehen: boolean;
  /** Code und Link zum Beitreten sehen */
  einladen: boolean;
  /** Prüfungen/Termine für die Gruppe eintragen */
  pruefungen: boolean;
  /** Dateien (Mitschriften) in der Gruppe teilen, Wünsche und Fragen schreiben */
  beitragen: boolean;
  umbenennen: boolean;
  loeschen: boolean;
  /** Mitglieder entfernen, Gruppen-Admin machen, neuer Code, Rechte der Mitglieder ändern */
  mitgliederVerwalten: boolean;
  /** mit einer offiziellen Klasse verknüpfen */
  verknuepfen: boolean;
  verlassen: boolean;
  /** Etappe 5 (Schalter teilen, lib/teilen.ts): Themen für Parallelgruppen freigeben, Weitergabe-Link erstellen */
  teilen: boolean;
};

const NICHTS: GruppenRechte = {
  sehen: false,
  einladen: false,
  pruefungen: false,
  beitragen: false,
  umbenennen: false,
  loeschen: false,
  mitgliederVerwalten: false,
  verknuepfen: false,
  verlassen: false,
  teilen: false,
};

/**
 * Die eine Stelle, an der entschieden wird, wer eine Gruppe (oder Klasse) unter /gruppen sehen und ändern darf.
 *   - Gruppe, Gruppen-Admin:  alles (auch teilen: Parallelgruppen, Weitergabe an den nächsten Jahrgang)
 *   - Gruppe, Mitglied:       sehen, beitragen, verlassen; einladen und Prüfungen eintragen, wenn der Admin es nicht abgedreht hat
 *   - Gruppe, Plattform-Admin (nicht Mitglied): sehen, umbenennen, löschen, Mitglieder verwalten (Moderation)
 *   - Klasse (offiziell): Mitglieder sehen und tragen bei; Verwalten bleibt unter /unterricht (Lehrkräfte), Code nur für Lehrkräfte
 *   - alle anderen (auch Lehrkräfte, die nicht Mitglied sind): nichts – die Gruppe „gibt es“ für sie nicht
 * Reine Funktion (ohne Datenbank), damit sie sich leicht prüfen lässt.
 */
export function gruppenRechte(
  ich: Pick<AktuellerNutzer, "rolle" | "demo">,
  g: { art: string; rechte: GruppenRechteEinstellung | null },
  meineRolle: string | null,
): GruppenRechte {
  const plattformAdmin = ich.rolle === "admin" && !ich.demo;
  if (g.art !== "gruppe") {
    if (!meineRolle && !plattformAdmin) return NICHTS;
    const lehrkraft = meineRolle === "lehrkraft";
    return { ...NICHTS, sehen: true, beitragen: Boolean(meineRolle), einladen: lehrkraft };
  }
  if (meineRolle === "gruppen_admin") {
    return {
      sehen: true,
      einladen: true,
      pruefungen: true,
      beitragen: true,
      umbenennen: true,
      loeschen: true,
      mitgliederVerwalten: true,
      verknuepfen: true,
      verlassen: true,
      teilen: true,
    };
  }
  if (meineRolle) {
    const r = g.rechte ?? {};
    return { ...NICHTS, sehen: true, beitragen: true, verlassen: true, einladen: r.einladen !== "admins", pruefungen: r.pruefungen !== "admins" };
  }
  if (plattformAdmin) return { ...NICHTS, sehen: true, umbenennen: true, loeschen: true, mitgliederVerwalten: true };
  return NICHTS;
}

/** Rolle dieser Person in der Klasse/Gruppe (oder null) */
export async function rolleIn(klasseId: number, userId: string): Promise<RolleInGruppe | null> {
  const [m] = await db
    .select({ rolle: klassenMitglied.rolle })
    .from(klassenMitglied)
    .where(and(eq(klassenMitglied.klasseId, klasseId), eq(klassenMitglied.userId, userId)));
  return (m?.rolle as RolleInGruppe | undefined) ?? null;
}

/**
 * Gruppe (oder Klasse) mit Mitgliedern und den Rechten dieser Person – null, wenn es sie nicht gibt oder die Person
 * sie nicht sehen darf (dann soll die Seite „nicht gefunden“ zeigen, nicht „verboten“: Fremde erfahren nichts).
 */
export async function gruppeMitRechten(ich: AktuellerNutzer, klasseId: number) {
  if (!Number.isInteger(klasseId) || klasseId <= 0) return null;
  const g = await klasseLesen(klasseId);
  if (!g) return null;
  // Demo und echte Welt bleiben getrennt
  if ((g.demoWelt ?? null) !== (ich.demo ?? null)) return null;
  const rolle = (g.mitglieder.find((m) => m.userId === ich.id)?.rolle as RolleInGruppe | undefined) ?? null;
  const rechte = gruppenRechte(ich, g, rolle);
  if (!rechte.sehen) return null;
  const art: GruppenArt = g.art === "gruppe" ? "gruppe" : "klasse";
  const [verknuepft] = g.verknuepftMitKlasseId
    ? await db.select({ id: klasse.id, name: klasse.name, schuljahr: klasse.schuljahr }).from(klasse).where(eq(klasse.id, g.verknuepftMitKlasseId))
    : [];
  return { g: { ...g, art }, rolle, rechte, verknuepft: verknuepft ?? null };
}

/** Wie gruppeMitRechten, wirft aber einen Fehler, wenn das Recht fehlt (für Server-Funktionen). */
export async function gruppePruefen(ich: AktuellerNutzer, klasseId: number, recht: keyof GruppenRechte) {
  const z = await gruppeMitRechten(ich, klasseId);
  if (!z) throw new NutzerFehler("Diese Gruppe gibt es nicht (mehr).");
  if (!z.rechte[recht]) throw new NutzerFehler("Das darf in dieser Gruppe nur der Gruppen-Admin.");
  return z;
}

export type MeineGruppe = {
  id: number;
  name: string;
  /** Etappe 8: für den Link (gruppenPfad in lib/kurz-id.ts) */
  kurzId: string;
  schuljahr: string;
  art: GruppenArt;
  rolle: RolleInGruppe;
  mitglieder: number;
  verknuepftMit: string | null;
};

/** Alle Gruppen und Klassen, in denen die Person Mitglied ist (Gruppen zuerst, dann nach Name) */
export async function meineGruppen(userId: string): Promise<MeineGruppe[]> {
  const zeilen = await db
    .select({
      id: klasse.id,
      name: klasse.name,
      kurzId: klasse.kurzId,
      schuljahr: klasse.schuljahr,
      art: klasse.art,
      rolle: klassenMitglied.rolle,
      mitglieder: sql<number>`(select count(*)::int from "klassen_mitglied" m where m."klasse_id" = "klasse"."id")`,
      verknuepftMit: sql<string | null>`(select v."name" from "klasse" v where v."id" = "klasse"."verknuepft_mit_klasse_id")`,
    })
    .from(klasse)
    .innerJoin(klassenMitglied, eq(klassenMitglied.klasseId, klasse.id))
    .where(eq(klassenMitglied.userId, userId))
    .orderBy(asc(klasse.name));
  return zeilen
    .map((z) => ({ ...z, art: (z.art === "gruppe" ? "gruppe" : "klasse") as GruppenArt, rolle: z.rolle as RolleInGruppe }))
    .sort((a, b) => (a.art === b.art ? 0 : a.art === "gruppe" ? -1 : 1));
}

/** ids der Gruppen (art = "gruppe"), in denen die Person Mitglied ist – für Prüfungen und Kalender (lib/zugang.ts) */
export async function gruppenIdsDerPerson(userId: string): Promise<number[]> {
  const zeilen = await db
    .select({ id: klasse.id })
    .from(klasse)
    .innerJoin(klassenMitglied, eq(klassenMitglied.klasseId, klasse.id))
    .where(and(eq(klassenMitglied.userId, userId), eq(klasse.art, "gruppe")));
  return zeilen.map((z) => z.id);
}

/** Offizielle Klassen der Person (zum Verknüpfen einer Gruppe) */
export async function offizielleKlassenDerPerson(userId: string) {
  return db
    .select({ id: klasse.id, name: klasse.name, schuljahr: klasse.schuljahr })
    .from(klasse)
    .innerJoin(klassenMitglied, eq(klassenMitglied.klasseId, klasse.id))
    .where(and(eq(klassenMitglied.userId, userId), eq(klasse.art, "klasse")))
    .orderBy(asc(klasse.name));
}

/** Aktuelles Schuljahr „2026/27“ (ab September das neue) – aus einem Datum JJJJ-MM-TT, Vorgabe: heute in Wien */
export function schuljahrVon(datum: string = heuteInWien()): string {
  const j = Number(datum.slice(0, 4));
  const m = Number(datum.slice(5, 7));
  const start = m >= 9 ? j : j - 1;
  return `${start}/${String((start + 1) % 100).padStart(2, "0")}`;
}

export function nameGueltig(roh: string): string {
  const name = roh.replace(/\s+/g, " ").trim();
  if (name.length < 2) throw new NutzerFehler("Der Name braucht mindestens 2 Zeichen.");
  if (name.length > NAME_MAX) throw new NutzerFehler(`Der Name darf höchstens ${NAME_MAX} Zeichen haben.`);
  // keine Beleidigungen, Parolen oder Sexuelles (lib/namenspruefung.ts) – Sachbegriffe wie „Holocaust-Referat“ gehen
  const unpassend = gruppennameUnpassend(name);
  if (unpassend) throw new NutzerFehler(unpassend.text);
  return name;
}

/** Neue Gruppe: die Person ist Gruppen-Admin. Schule = Hauptschule der Person (null = ohne Schule). */
export async function gruppeAnlegen(ich: AktuellerNutzer, nameRoh: string): Promise<number> {
  const name = nameGueltig(nameRoh);
  const [u] = await db.select({ schuleId: user.hauptSchuleId }).from(user).where(eq(user.id, ich.id));
  for (let versuch = 0; versuch < 5; versuch++) {
    try {
      return await db.transaction(async (tx) => {
        const [neu] = await tx
          .insert(klasse)
          .values({ name, schuljahr: schuljahrVon(), code: neuerCode(), art: "gruppe", besitzerId: ich.id, schuleId: u?.schuleId ?? null, demoWelt: ich.demo })
          .returning({ id: klasse.id });
        await tx.insert(klassenMitglied).values({ klasseId: neu.id, userId: ich.id, rolle: "gruppen_admin" });
        return neu.id;
      });
    } catch (e) {
      // sehr selten: Code gibt es schon → neuer Versuch
      if (versuch === 4) throw e;
    }
  }
  throw new NutzerFehler("Die Gruppe konnte nicht angelegt werden.");
}

export async function gruppeUmbenennen(klasseId: number, nameRoh: string, schuljahr: string) {
  const name = nameGueltig(nameRoh);
  const sj = schuljahr.trim().slice(0, 20);
  await db
    .update(klasse)
    .set({ name, schuljahr: sj })
    .where(and(eq(klasse.id, klasseId), eq(klasse.art, "gruppe")));
}

/**
 * Gruppe löschen: Mitglieder, Wünsche und Fragen der Gruppe gehen mit (Datenbank: cascade), geteilte Dateien bleiben
 * bei der Person, die sie hochgeladen hat. Prüfungen, die NUR für diese Gruppe galten, werden mitgelöscht – sonst wären
 * sie danach „für alle“. Etappe 4: Der Lernstoff der Gruppe (Schüler-Upload, thema_info.klasse_id) wird samt Seiten
 * gelöscht – auch Entwürfe; das hochgeladene Material bleibt bei der Person, die es hochgeladen hat.
 */
export async function gruppeLoeschen(klasseId: number) {
  await gruppenStoffLoeschen(klasseId);
  await db.transaction(async (tx) => {
    await tx.execute(sql`delete from "pruefung" p where exists (select 1 from "pruefung_klasse" pk where pk."pruefung_id" = p."id" and pk."klasse_id" = ${klasseId})
      and not exists (select 1 from "pruefung_klasse" pk where pk."pruefung_id" = p."id" and pk."klasse_id" <> ${klasseId})`);
    await tx.delete(klasse).where(and(eq(klasse.id, klasseId), eq(klasse.art, "gruppe")));
  });
}

/** Alle Themen, die dieser Gruppe gehören (thema_info.klasse_id), mit Seiten löschen (lib/stoff.ts dbThemaLoeschen) */
export async function gruppenStoffLoeschen(klasseId: number) {
  const { dbThemaLesen, dbThemaLoeschen } = await import("@/lib/stoff");
  const ids = await db.select({ themaId: themaInfo.themaId }).from(themaInfo).where(eq(themaInfo.klasseId, klasseId));
  for (const { themaId } of ids) {
    const [fach, slug] = themaId.split("/");
    const t = fach && slug ? await dbThemaLesen(fach, slug) : null;
    if (t) await dbThemaLoeschen(t);
    else await db.delete(themaInfo).where(eq(themaInfo.themaId, themaId));
  }
  return ids.length;
}

/**
 * Aus der Gruppe gehen (selbst oder vom Gruppen-Admin entfernt). Wer als letzter Gruppen-Admin geht, gibt das Amt an
 * das am längsten dabei seiende Mitglied weiter. Die letzte Person kann nicht gehen – sie löscht die Gruppe.
 */
export async function ausGruppe(klasseId: number, userId: string) {
  await db.transaction(async (tx) => {
    const alle = await tx
      .select({ userId: klassenMitglied.userId, rolle: klassenMitglied.rolle })
      .from(klassenMitglied)
      .where(eq(klassenMitglied.klasseId, klasseId))
      .orderBy(asc(klassenMitglied.erstelltAm));
    if (!alle.some((m) => m.userId === userId)) return;
    const rest = alle.filter((m) => m.userId !== userId);
    if (!rest.length) throw new NutzerFehler("Du bist das letzte Mitglied. Lösch die Gruppe stattdessen.");
    if (!rest.some((m) => m.rolle === "gruppen_admin")) {
      await tx
        .update(klassenMitglied)
        .set({ rolle: "gruppen_admin" })
        .where(and(eq(klassenMitglied.klasseId, klasseId), eq(klassenMitglied.userId, rest[0].userId)));
    }
    await tx.delete(klassenMitglied).where(and(eq(klassenMitglied.klasseId, klasseId), eq(klassenMitglied.userId, userId)));
  });
}

/** Gruppen-Admin machen oder wieder normales Mitglied (mindestens ein Gruppen-Admin bleibt) */
export async function gruppenAdminSetzen(klasseId: number, userId: string, admin: boolean) {
  await db.transaction(async (tx) => {
    const alle = await tx
      .select({ userId: klassenMitglied.userId, rolle: klassenMitglied.rolle })
      .from(klassenMitglied)
      .where(eq(klassenMitglied.klasseId, klasseId));
    if (!alle.some((m) => m.userId === userId)) throw new NutzerFehler("Diese Person ist nicht in der Gruppe.");
    if (!admin && !alle.some((m) => m.userId !== userId && m.rolle === "gruppen_admin")) {
      throw new NutzerFehler("Eine Gruppe braucht mindestens einen Gruppen-Admin.");
    }
    await tx
      .update(klassenMitglied)
      .set({ rolle: admin ? "gruppen_admin" : "schueler" })
      .where(and(eq(klassenMitglied.klasseId, klasseId), eq(klassenMitglied.userId, userId)));
  });
}

export async function gruppenRechteSetzen(klasseId: number, rechte: GruppenRechteEinstellung) {
  await db
    .update(klasse)
    .set({ rechte: { einladen: rechte.einladen === "admins" ? "admins" : "alle", pruefungen: rechte.pruefungen === "admins" ? "admins" : "alle" } })
    .where(and(eq(klasse.id, klasseId), eq(klasse.art, "gruppe")));
}

/** Mit einer offiziellen Klasse verknüpfen (null = lösen). Die aufrufende Funktion prüft, dass die Person in der Klasse ist. */
export async function gruppeVerknuepfen(klasseId: number, mitKlasseId: number | null) {
  if (mitKlasseId !== null) {
    const [k] = await db.select({ art: klasse.art }).from(klasse).where(eq(klasse.id, mitKlasseId));
    if (!k || k.art !== "klasse") throw new NutzerFehler("Diese Klasse gibt es nicht.");
  }
  await db
    .update(klasse)
    .set({ verknuepftMitKlasseId: mitKlasseId })
    .where(and(eq(klasse.id, klasseId), eq(klasse.art, "gruppe")));
}

/**
 * Code einlösen (unter „Code einlösen“, /gruppen/beitreten, Abgaben → „Klasse beitreten“): zuerst ein Zugangscode
 * aus einer Einladung (kann auch zur Lehrkraft machen), sonst der Code einer Klasse oder Gruppe.
 * klasseId ist gesetzt, wenn die Person danach in einer Klasse/Gruppe ist (zum Weiterleiten).
 */
export async function mitCodeBeitreten(ich: AktuellerNutzer, code: string): Promise<{ ok: boolean; text: string; klasseId?: number; art?: GruppenArt }> {
  const z = await codeEinloesen(ich, code);
  if (z) return z;
  const k = await beitreten(ich.id, code);
  if (!k) return { ok: false, text: "Diesen Code gibt es nicht. Schau nochmal genau (z. B. ABCD-EFGH)." };
  const art: GruppenArt = k.art === "gruppe" ? "gruppe" : "klasse";
  return { ok: true, text: art === "gruppe" ? `Du bist jetzt in der Gruppe ${k.name}.` : `Du bist jetzt in der Klasse ${k.name}.`, klasseId: k.id, art };
}

/** Prüfung für eine Gruppe eintragen (gilt nur für die Gruppe: pruefung_klasse) */
export async function gruppenPruefungAnlegen(
  klasseId: number,
  von: string,
  p: { fach: string; art: string; titel: string; datum: string; notiz: string; themen: string[] },
): Promise<number> {
  return db.transaction(async (tx) => {
    const [neu] = await tx
      .insert(pruefung)
      .values({ fach: p.fach, art: p.art, titel: p.titel, datum: p.datum, notiz: p.notiz, themen: p.themen, erstelltVon: von })
      .returning({ id: pruefung.id });
    await tx.insert(pruefungKlasse).values({ pruefungId: neu.id, klasseId });
    return neu.id;
  });
}

/** Gehört die Prüfung (nur) zu dieser Gruppe? Dann darf sie in der Gruppe gelöscht werden. */
export async function pruefungNurInGruppe(pruefungId: number, klasseId: number) {
  const zeilen = await db.select({ klasseId: pruefungKlasse.klasseId }).from(pruefungKlasse).where(eq(pruefungKlasse.pruefungId, pruefungId));
  const [p] = await db.select({ kursId: pruefung.kursId, von: pruefung.erstelltVon }).from(pruefung).where(eq(pruefung.id, pruefungId));
  if (!p || p.kursId !== null || zeilen.length !== 1 || zeilen[0].klasseId !== klasseId) return null;
  return { von: p.von };
}

export async function pruefungLoeschen(pruefungId: number) {
  await db.delete(pruefung).where(eq(pruefung.id, pruefungId));
}
