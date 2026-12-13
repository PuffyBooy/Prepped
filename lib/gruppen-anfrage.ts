import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { gruppenAnfrage, klasse, klassenMitglied, user } from "@/lib/db/schema";
import { personBild, type PersonBild } from "@/lib/avatar";
import { personZuBenutzername } from "@/lib/benutzername";
import { blockierteIds, kontaktErlaubt, UNTER14_HINWEIS } from "@/lib/blockieren";
import { NutzerFehler } from "@/lib/fehler";
import { gruppePruefen } from "@/lib/gruppen";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Etappe 8 · In eine Gruppe einladen per genauem Benutzernamen (Schalter „gruppe_einladen_name“, Tabelle gruppen_anfrage).
 *
 *   1. Wer in der Gruppe einladen darf (lib/gruppen.ts gruppenRechte → einladen), tippt den GENAUEN Namen ein.
 *      Treffer nur bei genau diesem Namen (Groß/klein und . _ - egal) – keine Liste, keine Vorschläge, keine früheren
 *      Namen. Gebremst pro Person und Gruppe (app/gruppen/anfrage-aktionen.ts), damit niemand Namen durchprobiert.
 *   2. Vorschau-Karte: Avatar, Vorname + Anfangsbuchstabe des Nachnamens, @name – zur Bestätigung.
 *   3. „Einladen“ legt eine offene Anfrage an. Die Person sieht sie im Postfach (lib/postfach.ts) und auf /gruppen
 *      und nimmt an (= Mitglied wie beim Beitreten mit Code, gleiche Regeln auch unter 14) oder lehnt ab.
 */

export type EinladenVorschau = { benutzername: string; anzeige: string; bild: PersonBild };

/** „Lena Maier“ → „Lena M.“ – für Leute, die (noch) nicht in einer gemeinsamen Gruppe sind */
function kurzName(vorname: string, nachname: string, benutzername: string) {
  const v = vorname.trim();
  const n = nachname.trim();
  return v ? `${v}${n ? ` ${n[0]}.` : ""}` : benutzername;
}

const NICHT_GEFUNDEN = "Niemanden mit genau diesem Benutzernamen gefunden. Frag nach dem genauen Namen (steht im Konto unter Profil).";

/** Die Person zu einem genauen Benutzernamen, wie sie eingeladen werden kann – sonst NutzerFehler mit dem Grund */
async function zielPerson(ich: AktuellerNutzer, klasseId: number, nameRoh: string) {
  const t = await personZuBenutzername(nameRoh);
  // frühere Namen zählen nicht (nur der genaue heutige Name)
  if (!t || "weiter" in t) throw new NutzerFehler(NICHT_GEFUNDEN);
  const [u] = await db
    .select({
      id: user.id,
      vorname: user.vorname,
      nachname: user.nachname,
      benutzername: sql<string>`coalesce(${user.displayUsername}, ${user.username})`,
      avatar: user.avatar,
      bildFarbe: user.bildFarbe,
      demo: user.demoWelt,
      gesperrt: user.banned,
    })
    .from(user)
    .where(eq(user.id, t.id));
  // Demo-Konten und gesperrte Konten gibt es für Einladungen nicht (gleiche Antwort wie „nicht gefunden“)
  if (!u || u.gesperrt || (u.demo ?? null) !== (ich.demo ?? null)) throw new NutzerFehler(NICHT_GEFUNDEN);
  if (u.id === ich.id) throw new NutzerFehler("Das bist du selbst.");
  // Kinderschutz (lib/blockieren.ts): blockiert oder Kind ohne gemeinsame Klasse/Gruppe → wie „nicht gefunden“
  // (verrät weder Blockierung noch Alter); wer selbst unter 14 ist, bekommt einen Hinweis
  const kontakt = await kontaktErlaubt(ich.id, u.id);
  if (!kontakt.ok) throw new NutzerFehler(kontakt.grund === "unter14_ich" ? UNTER14_HINWEIS : NICHT_GEFUNDEN);
  const [schon] = await db
    .select({ r: klassenMitglied.rolle })
    .from(klassenMitglied)
    .where(and(eq(klassenMitglied.klasseId, klasseId), eq(klassenMitglied.userId, u.id)));
  if (schon) throw new NutzerFehler(`@${u.benutzername} ist schon in der Gruppe.`);
  return u;
}

/** Schritt 2: Vorschau zum eingetippten Namen (prüft das Recht „einladen“) */
export async function einladenVorschau(ich: AktuellerNutzer, klasseId: number, nameRoh: string, avatarAn: boolean): Promise<EinladenVorschau> {
  await gruppePruefen(ich, klasseId, "einladen");
  const u = await zielPerson(ich, klasseId, nameRoh);
  return { benutzername: u.benutzername, anzeige: kurzName(u.vorname, u.nachname, u.benutzername), bild: personBild(u, avatarAn) };
}

/** Schritt 3: offene Anfrage anlegen. Gibt es schon eine offene, bleibt es bei der einen. */
export async function einladenSenden(ich: AktuellerNutzer, klasseId: number, nameRoh: string): Promise<{ benutzername: string; neu: boolean }> {
  const z = await gruppePruefen(ich, klasseId, "einladen");
  if (z.g.art !== "gruppe") throw new NutzerFehler("Einladen per Benutzername geht nur in Gruppen.");
  const u = await zielPerson(ich, klasseId, nameRoh);
  const neu = await db.insert(gruppenAnfrage).values({ klasseId, userId: u.id, vonId: ich.id }).onConflictDoNothing().returning({ id: gruppenAnfrage.id });
  return { benutzername: u.benutzername, neu: neu.length > 0 };
}

export type OffeneAnfrage = { id: number; benutzername: string; anzeige: string; bild: { avatar: unknown; vorname: string; nachname: string; bildFarbe: string | null }; erstelltAm: Date };

/** Offene Einladungen einer Gruppe (für alle, die einladen dürfen – zum Zurückziehen) */
export async function offeneAnfragenDerGruppe(klasseId: number): Promise<OffeneAnfrage[]> {
  const zeilen = await db
    .select({
      id: gruppenAnfrage.id,
      benutzername: sql<string>`coalesce(${user.displayUsername}, ${user.username})`,
      vorname: user.vorname,
      nachname: user.nachname,
      avatar: user.avatar,
      bildFarbe: user.bildFarbe,
      erstelltAm: gruppenAnfrage.erstelltAm,
    })
    .from(gruppenAnfrage)
    .innerJoin(user, eq(user.id, gruppenAnfrage.userId))
    .where(and(eq(gruppenAnfrage.klasseId, klasseId), eq(gruppenAnfrage.status, "offen")))
    .orderBy(desc(gruppenAnfrage.erstelltAm));
  return zeilen.map((z) => ({
    id: z.id,
    benutzername: z.benutzername,
    anzeige: kurzName(z.vorname, z.nachname, z.benutzername),
    bild: { avatar: z.avatar, vorname: z.vorname, nachname: z.nachname, bildFarbe: z.bildFarbe },
    erstelltAm: z.erstelltAm,
  }));
}

/** Zurückziehen (wer in der Gruppe einladen darf) */
export async function anfrageZurueckziehen(ich: AktuellerNutzer, anfrageId: number) {
  const [a] = await db.select({ klasseId: gruppenAnfrage.klasseId, status: gruppenAnfrage.status }).from(gruppenAnfrage).where(eq(gruppenAnfrage.id, anfrageId));
  if (!a || a.status !== "offen") throw new NutzerFehler("Diese Einladung ist nicht mehr offen.");
  await gruppePruefen(ich, a.klasseId, "einladen");
  await db.update(gruppenAnfrage).set({ status: "zurueckgezogen", beantwortetAm: new Date() }).where(and(eq(gruppenAnfrage.id, anfrageId), eq(gruppenAnfrage.status, "offen")));
  return a.klasseId;
}

export type MeineAnfrage = { id: number; klasseId: number; gruppe: string; kurzId: string; von: string | null; vonId: string | null; erstelltAm: Date };

/** Offene Einladungen an mich (für /gruppen und das Postfach). Gruppen der anderen Welt (Demo) nicht. */
export async function meineAnfragen(ich: Pick<AktuellerNutzer, "id" | "demo">): Promise<MeineAnfrage[]> {
  const zeilen = await db
    .select({
      id: gruppenAnfrage.id,
      klasseId: klasse.id,
      gruppe: klasse.name,
      kurzId: klasse.kurzId,
      demo: klasse.demoWelt,
      von: sql<string | null>`(select coalesce(v.display_username, v.username) from "user" v where v.id = ${gruppenAnfrage.vonId})`,
      vonId: gruppenAnfrage.vonId,
      erstelltAm: gruppenAnfrage.erstelltAm,
    })
    .from(gruppenAnfrage)
    .innerJoin(klasse, eq(klasse.id, gruppenAnfrage.klasseId))
    .where(and(eq(gruppenAnfrage.userId, ich.id), eq(gruppenAnfrage.status, "offen")))
    .orderBy(desc(gruppenAnfrage.erstelltAm));
  // Einladungen von Personen, die ich blockiert habe, sehe ich nicht (lib/blockieren.ts)
  const blockiert = zeilen.length ? await blockierteIds(ich.id) : new Set<string>();
  return zeilen
    .filter((z) => (z.demo ?? null) === (ich.demo ?? null) && !(z.vonId && blockiert.has(z.vonId)))
    .map((z) => ({ id: z.id, klasseId: z.klasseId, gruppe: z.gruppe, kurzId: z.kurzId, von: z.von, vonId: z.vonId, erstelltAm: z.erstelltAm }));
}

/**
 * Annehmen oder ablehnen (nur die eingeladene Person). Annehmen = Mitglied wie beim Beitreten mit Code
 * (lib/klassen.ts beitreten: Rolle „schueler“, keine eigenen Regeln für unter 14 – wie beim Code auch).
 */
export async function anfrageBeantworten(ich: AktuellerNutzer, anfrageId: number, annehmen: boolean): Promise<{ klasseId: number; gruppe: string; kurzId: string }> {
  const [a] = await db
    .select({ userId: gruppenAnfrage.userId, status: gruppenAnfrage.status, klasseId: klasse.id, gruppe: klasse.name, kurzId: klasse.kurzId, art: klasse.art, demo: klasse.demoWelt })
    .from(gruppenAnfrage)
    .innerJoin(klasse, eq(klasse.id, gruppenAnfrage.klasseId))
    .where(eq(gruppenAnfrage.id, anfrageId));
  if (!a || a.userId !== ich.id || a.status !== "offen" || (a.demo ?? null) !== (ich.demo ?? null)) throw new NutzerFehler("Diese Einladung gibt es nicht (mehr).");
  await db.transaction(async (tx) => {
    const [r] = await tx
      .update(gruppenAnfrage)
      .set({ status: annehmen ? "angenommen" : "abgelehnt", beantwortetAm: new Date() })
      .where(and(eq(gruppenAnfrage.id, anfrageId), eq(gruppenAnfrage.status, "offen")))
      .returning({ id: gruppenAnfrage.id });
    if (!r) throw new NutzerFehler("Diese Einladung gibt es nicht (mehr).");
    if (annehmen) await tx.insert(klassenMitglied).values({ klasseId: a.klasseId, userId: ich.id, rolle: "schueler" }).onConflictDoNothing();
  });
  return { klasseId: a.klasseId, gruppe: a.gruppe, kurzId: a.kurzId };
}
