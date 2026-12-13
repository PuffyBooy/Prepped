import "server-only";
import { MAX_STUFE } from "@/lib/stufen";
import { randomInt, randomUUID } from "node:crypto";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { alsSystem } from "@/lib/db/rls";
import { abgabe, abgabeFrage, abgabeKommentar, account, aufgabenblatt, klasse, klassenMitglied, session, user } from "@/lib/db/schema";
import { benutzernameFrei } from "@/lib/benutzername";
import { benutzernameSchluessel, lesbaresPasswort, passwortHashen } from "@/lib/passwort";
import type { AktuellerNutzer } from "@/lib/session";
import { NutzerFehler } from "@/lib/fehler";
import { klassenDerLehrkraftSql } from "@/lib/kurse";
import { istSchulInstallation } from "@/lib/schul-installation";

/**
 * Klassen: Lehrkräfte legen Klassen an, Schüler treten mit dem Klassen-Code bei
 * (oder die Lehrkraft legt ihnen gleich einen Account an).
 * Jede Funktion, die etwas an einer Klasse ändert, wird nur nach darfKlasse() aufgerufen.
 */

export type KlasseKurz = { id: number; name: string; schuljahr: string; stufe: number | null; schueler: number; blaetter: number };
export type Mitglied = {
  userId: string;
  benutzername: string;
  /** „Vorname Nachname“ (oder Benutzername, falls noch kein Name eingetragen) */
  name: string;
  nummer: number;
  /** gruppen_admin nur in Gruppen (klasse.art = "gruppe") */
  rolle: "schueler" | "lehrkraft" | "gruppen_admin";
  vonLehrkraftAngelegt: boolean;
  letzterLogin: Date | null;
  /** Etappe 8: fürs Profilbild (lib/avatar.ts personBild) */
  vorname: string;
  nachname: string;
  avatar: unknown;
  bildFarbe: string | null;
};

// ohne 0/O und 1/I/L, damit man den Code gut von der Tafel abschreiben kann
const CODE_ZEICHEN = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function neuerCode() {
  const teil = () => Array.from({ length: 4 }, () => CODE_ZEICHEN[randomInt(CODE_ZEICHEN.length)]).join("");
  return `${teil()}-${teil()}`;
}

/** "abcd efgh" → "ABCD-EFGH" (so wie gespeichert) */
export function codeNormalisieren(code: string) {
  const roh = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return roh.length === 8 ? `${roh.slice(0, 4)}-${roh.slice(4)}` : roh;
}

/** Darf diese Person die Klasse verwalten? Der Admin immer, eine Lehrkraft nur ihre eigenen Klassen. */
export async function darfKlasse(nutzer: AktuellerNutzer, klasseId: number) {
  if (nutzer.rolle === "admin") return true;
  if (nutzer.rolle !== "lehrkraft") return false;
  const [m] = await db
    .select({ rolle: klassenMitglied.rolle })
    .from(klassenMitglied)
    .where(and(eq(klassenMitglied.klasseId, klasseId), eq(klassenMitglied.userId, nutzer.id)));
  return m?.rolle === "lehrkraft";
}

const anzahlSchueler = sql<number>`(select count(*)::int from "klassen_mitglied" m where m."klasse_id" = "klasse"."id" and m."rolle" = 'schueler')`;
const anzahlBlaetter = sql<number>`(select count(*)::int from "aufgabenblatt" b where b."klasse_id" = "klasse"."id")`;

/** Klassen, die diese Person unterrichtet (der Admin sieht alle). */
export async function klassenDerLehrkraft(nutzer: AktuellerNutzer): Promise<KlasseKurz[]> {
  const felder = { id: klasse.id, name: klasse.name, schuljahr: klasse.schuljahr, stufe: klasse.stufe, schueler: anzahlSchueler, blaetter: anzahlBlaetter };
  // Admin: alle echten Klassen (Demo-Klassen gehören nur ihrer Demo)
  if (nutzer.rolle === "admin" && !nutzer.demo) return db.select(felder).from(klasse).where(and(isNull(klasse.demoWelt), eq(klasse.art, "klasse"))).orderBy(asc(klasse.name));
  return db
    .select(felder)
    .from(klasse)
    .innerJoin(klassenMitglied, eq(klassenMitglied.klasseId, klasse.id))
    .where(and(eq(klassenMitglied.userId, nutzer.id), eq(klassenMitglied.rolle, "lehrkraft")))
    .orderBy(asc(klasse.name));
}

/** Klassen, in denen diese Person Schüler ist (nur offizielle Klassen – Gruppen: lib/gruppen.ts). */
export async function klassenDesSchuelers(userId: string) {
  return db
    .select({ id: klasse.id, name: klasse.name, schuljahr: klasse.schuljahr, stufe: klasse.stufe })
    .from(klasse)
    .innerJoin(klassenMitglied, eq(klassenMitglied.klasseId, klasse.id))
    .where(and(eq(klassenMitglied.userId, userId), eq(klassenMitglied.rolle, "schueler"), eq(klasse.art, "klasse")))
    .orderBy(asc(klasse.name));
}

/** Alle Klassen und Gruppen, in denen diese Person Mitglied ist (gleich in welcher Rolle) – fürs Menü „Gruppen“ */
export async function meineGruppenFuerNav(userId: string) {
  return db
    .select({ id: klasse.id, name: klasse.name, kurzId: klasse.kurzId, art: klasse.art })
    .from(klasse)
    .innerJoin(klassenMitglied, eq(klassenMitglied.klasseId, klasse.id))
    .where(eq(klassenMitglied.userId, userId))
    .orderBy(asc(klasse.name));
}

/** Stufe aus dem Klassennamen: „3b“ → 3, „8 A“ → 8, „Wahlfach Bio“ → null (Gymnasium: 1. bis 8. Klasse) */
export function stufeAusName(name: string): number | null {
  const m = name.trim().match(/^(\d{1,2})(?!\d)/);
  const n = m ? Number(m[1]) : NaN;
  return n >= 1 && n <= MAX_STUFE ? n : null;
}

/** Nach dem Umbenennen: Stufe neu aus dem Namen – außer der Admin hat sie von Hand anders gesetzt. */
function stufeNachUmbenennen(alt: { name: string; stufe: number | null }, neuName: string) {
  const vonHand = alt.stufe !== null && alt.stufe !== stufeAusName(alt.name);
  return vonHand ? alt.stufe : stufeAusName(neuName);
}

export async function klasseStufeSetzen(klasseId: number, stufe: number | null) {
  await db.update(klasse).set({ stufe }).where(eq(klasse.id, klasseId));
}

/** „8 A“, „8a“, „8-A“ → „8a“: so werden Klassennamen verglichen (jede Klasse gibt es nur einmal) */
export function klassenSchluessel(name: string) {
  return name.toLowerCase().normalize("NFC").replace(/[\s.\-_/]/g, "");
}

/** Gibt es schon eine Klasse mit diesem Namen? (Demo-Klassen zählen nur in ihrer eigenen Demo, Gruppen gar nicht) */
export async function gleichnamigeKlasse(name: string, demo: number | null, ohneId?: number) {
  const [k] = await db
    .select({ id: klasse.id, name: klasse.name })
    .from(klasse)
    .where(
      and(
        sql`regexp_replace(lower(${klasse.name}), '[[:space:]._/-]', '', 'g') = ${klassenSchluessel(name)}`,
        demo ? eq(klasse.demoWelt, demo) : isNull(klasse.demoWelt),
        eq(klasse.art, "klasse"),
        ohneId ? sql`${klasse.id} <> ${ohneId}` : undefined,
      ),
    )
    .limit(1);
  return k ?? null;
}

/**
 * Klasse anlegen – gibt es sie schon (z. B. „8A“ und „8a“), kommt die Lehrkraft einfach in die bestehende Klasse.
 */
export async function klasseAnlegen(nutzer: AktuellerNutzer, name: string, schuljahr: string): Promise<{ id: number; bestehend: boolean; name: string }> {
  const da = await gleichnamigeKlasse(name, nutzer.demo);
  if (da) {
    // Nicht in jede gleichnamige Klasse der Plattform (Zugriffsschutz, Audit K3/SEC-02): nur, wenn die Klasse zum Umfeld
    // der Lehrkraft gehört (lib/kurse.ts klassenDerLehrkraftSql) – Admin und Schul-Installation wie bisher.
    if (nutzer.rolle !== "admin" && !istSchulInstallation()) {
      // als System: die Bedingung liest schul_mitglied von Kolleg:innen (RLS, lib/kurse.ts alleKlassen)
      const [erlaubt] = await alsSystem(async () =>
        db.select({ id: klasse.id }).from(klasse).where(and(eq(klasse.id, da.id), klassenDerLehrkraftSql(nutzer.id))),
      );
      if (!erlaubt) {
        throw new NutzerFehler(
          `Eine Klasse ${da.name} gibt es schon, sie gehört aber nicht zu dir. Bitte die Lehrkraft dieser Klasse, dich dazuzunehmen, oder wähle einen eindeutigen Namen (z. B. „${da.name} Musterschule“).`,
        );
      }
    }
    await db
      .insert(klassenMitglied)
      .values({ klasseId: da.id, userId: nutzer.id, rolle: "lehrkraft" })
      .onConflictDoUpdate({ target: [klassenMitglied.klasseId, klassenMitglied.userId], set: { rolle: "lehrkraft" } });
    return { id: da.id, bestehend: true, name: da.name };
  }
  for (let versuch = 0; versuch < 5; versuch++) {
    try {
      return await db.transaction(async (tx) => {
        const [neu] = await tx.insert(klasse).values({ name, schuljahr, stufe: stufeAusName(name), code: neuerCode(), demoWelt: nutzer.demo }).returning({ id: klasse.id });
        await tx.insert(klassenMitglied).values({ klasseId: neu.id, userId: nutzer.id, rolle: "lehrkraft" });
        return { id: neu.id, bestehend: false, name };
      });
    } catch (e) {
      // sehr selten: Code gibt es schon → neuer Versuch
      if (versuch === 4) throw e;
    }
  }
  throw new NutzerFehler("Klasse konnte nicht angelegt werden.");
}

/** Klasse ohne Lehrkraft anlegen (Admin) – Name muss vorher auf Doppel geprüft sein */
export async function klasseOhneLehrkraftAnlegen(name: string, schuljahr: string, stufe: number | null) {
  for (let versuch = 0; versuch < 5; versuch++) {
    try {
      const [neu] = await db.insert(klasse).values({ name, schuljahr, stufe, code: neuerCode() }).returning({ id: klasse.id });
      return neu.id;
    } catch (e) {
      if (versuch === 4) throw e;
    }
  }
  throw new NutzerFehler("Klasse konnte nicht angelegt werden.");
}

export async function klasseLesen(klasseId: number) {
  const [k] = await db.select().from(klasse).where(eq(klasse.id, klasseId));
  if (!k) return null;
  const mitglieder = await db
    .select({
      userId: klassenMitglied.userId,
      benutzername: sql<string>`coalesce(${user.displayUsername}, ${user.username}, ${user.name})`,
      name: sql<string>`coalesce(nullif(trim(${user.vorname} || ' ' || ${user.nachname}), ''), ${user.displayUsername}, ${user.username})`,
      nummer: user.nummer,
      rolle: klassenMitglied.rolle,
      vonLehrkraftAngelegt: klassenMitglied.vonLehrkraftAngelegt,
      letzterLogin: user.lastLoginAt,
      vorname: user.vorname,
      nachname: user.nachname,
      avatar: user.avatar,
      bildFarbe: user.bildFarbe,
    })
    .from(klassenMitglied)
    .innerJoin(user, eq(user.id, klassenMitglied.userId))
    .where(eq(klassenMitglied.klasseId, klasseId))
    .orderBy(asc(user.nachname), asc(user.vorname), asc(user.username));
  return { ...k, mitglieder: mitglieder as Mitglied[] };
}

export async function klasseAendern(klasseId: number, name: string, schuljahr: string) {
  const [alt] = await db.select({ name: klasse.name, stufe: klasse.stufe }).from(klasse).where(eq(klasse.id, klasseId));
  if (!alt) return;
  await db.update(klasse).set({ name, schuljahr, stufe: stufeNachUmbenennen(alt, name) }).where(eq(klasse.id, klasseId));
}

export async function klasseLoeschen(klasseId: number) {
  await db.delete(klasse).where(eq(klasse.id, klasseId));
}

/** Neuer Code: der alte gilt ab sofort nicht mehr (wer schon drin ist, bleibt drin). */
export async function codeErneuern(klasseId: number) {
  for (let versuch = 0; versuch < 5; versuch++) {
    try {
      await db.update(klasse).set({ code: neuerCode() }).where(eq(klasse.id, klasseId));
      return;
    } catch (e) {
      if (versuch === 4) throw e;
    }
  }
}

/** Klasse oder Gruppe zu einem Code (oder null). */
export async function klasseZuCode(code: string) {
  const c = codeNormalisieren(code);
  if (c.length !== 9) return null;
  const [k] = await db.select({ id: klasse.id, name: klasse.name, art: klasse.art, kurzId: klasse.kurzId }).from(klasse).where(eq(klasse.code, c));
  return k ?? null;
}

/** Mit dem Klassen-Code beitreten. Gibt die Klasse zurück oder null, wenn der Code nicht stimmt. */
export async function beitreten(userId: string, code: string) {
  const k = await klasseZuCode(code);
  if (!k) return null;
  await db.insert(klassenMitglied).values({ klasseId: k.id, userId, rolle: "schueler" }).onConflictDoNothing();
  return k;
}

/**
 * Aus dem Namen einen freien Benutzernamen machen: anna.huber (oder anna.huber2 …). Frei heißt (Etappe 8,
 * lib/benutzername.ts): auch kein anders geschriebener Zwilling (anna_huber) und kein reservierter alter Name.
 */
async function freierBenutzername(wunsch: string) {
  let basis = wunsch.toLowerCase().replace(/[^a-z0-9._-]/g, "").slice(0, 26);
  if (basis.length < 3) basis = `${basis}schueler`.slice(0, 26);
  for (let i = 0; i < 50; i++) {
    const kandidat = i === 0 ? basis : `${basis}${i + 1}`;
    // nur „frei?“ – gesperrte Wörter nicht: die Lehrkraft legt Konten mit echten Namen an
    if (await benutzernameFrei(kandidat)) return kandidat;
  }
  return `${basis.slice(0, 20)}${randomInt(1000, 9999)}`;
}

export type AngelegtErgebnis =
  | { ok: true; bestehend: false; benutzername: string; email: string; passwort: string; userId: string }
  | { ok: true; bestehend: true; benutzername: string; email: string; userId: string }
  | { ok: false; text: string };

/**
 * Ein schon vorhandener Schüler-Account (per E-Mail oder Benutzername): NICHT direkt aufnehmen (Kinderschutz, Audit
 * K3/SEC-02). Wer schon ein Konto hat, entscheidet selbst – die Aktion schickt eine Einladung, die die Person annehmen
 * muss (app/unterricht/aktionen.ts schuelerAnlegenAktion), oder die Person tritt mit dem Klassen-Code selbst bei.
 */
async function bestehendenPruefen(klasseId: number, u: { id: string; username: string | null; email: string; role: string | null }): Promise<AngelegtErgebnis> {
  if (u.role === "admin" || u.role === "lehrkraft") return { ok: false, text: "Das ist ein Lehrkraft-Account – Lehrkräfte bitte unten bei „Weitere Lehrkraft“ dazunehmen." };
  const [schon] = await db
    .select({ r: klassenMitglied.rolle })
    .from(klassenMitglied)
    .where(and(eq(klassenMitglied.klasseId, klasseId), eq(klassenMitglied.userId, u.id)));
  if (schon) return { ok: false, text: "ist schon in der Klasse." };
  return { ok: true, bestehend: true, benutzername: u.username ?? "", email: u.email, userId: u.id };
}

/**
 * Die Lehrkraft legt einem Schüler einen Account an (ohne dass der sich selbst registrieren muss).
 * Eingabe pro Zeile: „E-Mail“, „Benutzername E-Mail“ oder nur „Benutzername“. Gibt es den Account schon (gleiche E-Mail bzw.
 * gleicher Benutzername), kommt er NICHT direkt in die Klasse: Ergebnis „bestehend“, die Aufrufer laden ihn ein (muss
 * annehmen). Jeder neue Account braucht eine E-Mail-Adresse; neu angelegte Konten sind gleich in der Klasse.
 * Direkt in die Datenbank (wie scripts/create-admin.ts), damit die Lehrkraft dabei nicht selbst als Schüler eingeloggt wird.
 * Das Startpasswort ist nur ein Ersatz: Ist E-Mail eingerichtet, bekommt der Schüler einen Link zum Passwort-Festlegen.
 */
export async function schuelerAnlegen(klasseId: number, zeile: string): Promise<AngelegtErgebnis> {
  const teile = zeile.trim().split(/[\s,;]+/).filter(Boolean);
  const email = teile.find((t) => t.includes("@"))?.toLowerCase() ?? "";
  const woerter = teile.filter((t) => !t.includes("@"));
  // „Vorname Nachname E-Mail“ (neu) – oder nur ein Wort: Benutzername eines vorhandenen Accounts
  const vorname = woerter.length >= 2 ? woerter[0] : "";
  const nachname = woerter.length >= 2 ? woerter.slice(1).join(" ") : "";
  const nameRoh = woerter.length === 1 ? woerter[0].toLowerCase() : undefined;
  // Schon vorhandene Accounts (z. B. aus dem Vorjahr oder einer anderen Klasse): nur mit Zustimmung (Einladung)
  const spalten = { id: user.id, username: user.username, email: user.email, role: user.role };
  if (email) {
    const [da] = await db.select(spalten).from(user).where(eq(user.email, email));
    if (da) return bestehendenPruefen(klasseId, da);
  } else if (nameRoh) {
    const [da] = await db.select(spalten).from(user).where(eq(user.username, nameRoh));
    if (da) return bestehendenPruefen(klasseId, da);
    return { ok: false, text: "Diesen Benutzernamen gibt es nicht. Für einen neuen Account bitte die E-Mail-Adresse dazuschreiben." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, text: "Jeder Account braucht eine gültige E-Mail-Adresse." };
  if (!vorname || !nachname) return { ok: false, text: "Für einen neuen Account bitte Vorname, Nachname und E-Mail angeben." };
  if (vorname.length > 60 || nachname.length > 60) return { ok: false, text: "Vor- und Nachname: höchstens 60 Zeichen." };
  const benutzername = await freierBenutzername(`${vorname}.${nachname}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss"));
  const passwort = lesbaresPasswort();
  const hash = await passwortHashen(passwort);
  const id = randomUUID();
  await db.transaction(async (tx) => {
    await tx.insert(user).values({
      id,
      name: benutzername,
      email,
      emailVerified: false,
      username: benutzername,
      displayUsername: benutzername,
      benutzernameSchluessel: benutzernameSchluessel(benutzername),
      role: "mitglied",
      vorname,
      nachname,
    });
    await tx.insert(account).values({ id: randomUUID(), accountId: id, providerId: "credential", userId: id, password: hash });
    await tx.insert(klassenMitglied).values({ klasseId, userId: id, rolle: "schueler", vonLehrkraftAngelegt: true });
  });
  return { ok: true, bestehend: false, benutzername, email, passwort, userId: id };
}

/** Eine weitere Lehrkraft (Rolle "lehrkraft" oder Admin) zur Klasse dazunehmen. */
export async function lehrkraftHinzufuegen(klasseId: number, benutzername: string): Promise<{ ok: boolean; text: string }> {
  const [u] = await db
    .select({ id: user.id, rolle: user.role })
    .from(user)
    .where(eq(user.username, benutzername.trim().toLowerCase()));
  if (!u) return { ok: false, text: "Diesen Benutzernamen gibt es nicht." };
  if (u.rolle !== "lehrkraft" && u.rolle !== "admin") {
    return { ok: false, text: "Diese Person ist keine Lehrkraft. Der Admin kann die Rolle unter Admin → Nutzer ändern." };
  }
  await db
    .insert(klassenMitglied)
    .values({ klasseId, userId: u.id, rolle: "lehrkraft" })
    .onConflictDoUpdate({ target: [klassenMitglied.klasseId, klassenMitglied.userId], set: { rolle: "lehrkraft" } });
  return { ok: true, text: "Hinzugefügt." };
}

/** Aus der Klasse nehmen. Der Account bleibt bestehen; Abgaben zu Blättern dieser Klasse werden gelöscht. */
export async function mitgliedEntfernen(klasseId: number, userId: string) {
  await db.transaction(async (tx) => {
    await tx.delete(klassenMitglied).where(and(eq(klassenMitglied.klasseId, klasseId), eq(klassenMitglied.userId, userId)));
    const blaetter = await tx.select({ id: aufgabenblatt.id }).from(aufgabenblatt).where(eq(aufgabenblatt.klasseId, klasseId));
    if (blaetter.length) {
      const ids = blaetter.map((b) => b.id);
      await tx.delete(abgabe).where(and(eq(abgabe.userId, userId), inArray(abgabe.blattId, ids)));
      await tx.delete(abgabeFrage).where(and(eq(abgabeFrage.userId, userId), inArray(abgabeFrage.blattId, ids)));
      await tx.delete(abgabeKommentar).where(and(eq(abgabeKommentar.userId, userId), inArray(abgabeKommentar.blattId, ids)));
    }
  });
}

/**
 * Neues Passwort für einen Schüler. Nur für Accounts, die die Lehrkraft in DIESER Klasse selbst angelegt hat
 * und die keine Lehrkraft/Admin sind – sonst könnte man fremde Accounts übernehmen.
 */
export async function schuelerPasswortNeu(klasseId: number, userId: string): Promise<{ ok: true; passwort: string } | { ok: false; text: string }> {
  const [m] = await db
    .select({ angelegt: klassenMitglied.vonLehrkraftAngelegt, rolle: klassenMitglied.rolle, kontoRolle: user.role })
    .from(klassenMitglied)
    .innerJoin(user, eq(user.id, klassenMitglied.userId))
    .where(and(eq(klassenMitglied.klasseId, klasseId), eq(klassenMitglied.userId, userId)));
  if (!m || m.rolle !== "schueler" || m.kontoRolle !== "mitglied") return { ok: false, text: "Das geht nur bei Schülern dieser Klasse." };
  if (!m.angelegt) {
    return { ok: false, text: "Dieser Account wurde nicht von dir angelegt. Ein neues Passwort kann nur der Admin vergeben." };
  }
  const passwort = lesbaresPasswort();
  const hash = await passwortHashen(passwort);
  await db.transaction(async (tx) => {
    await tx.update(account).set({ password: hash, updatedAt: new Date() }).where(and(eq(account.userId, userId), eq(account.providerId, "credential")));
    // auf allen Geräten abmelden
    await tx.delete(session).where(eq(session.userId, userId));
  });
  return { ok: true, passwort };
}

/** Benutzernamen zu ids (für Übersichten) */
export async function namenZu(ids: string[]) {
  if (!ids.length) return new Map<string, string>();
  const zeilen = await db
    .select({ id: user.id, name: sql<string>`coalesce(${user.displayUsername}, ${user.username}, ${user.name})` })
    .from(user)
    .where(inArray(user.id, ids));
  return new Map(zeilen.map((z) => [z.id, z.name]));
}

/**
 * Schuljahreswechsel: Klasse umbenennen (z. B. 8a → 9a), neues Schuljahr eintragen und auf Wunsch
 * alle bisherigen Aufgabenblätter der Klasse und ihrer Kurse archivieren (Schüler sehen sie nicht mehr offen).
 */
export async function schuljahrWechseln(klasseId: number, name: string, schuljahr: string, archivieren: boolean) {
  const [alt] = await db.select({ name: klasse.name, stufe: klasse.stufe }).from(klasse).where(eq(klasse.id, klasseId));
  if (!alt) return;
  await db.transaction(async (tx) => {
    await tx.update(klasse).set({ name, schuljahr, stufe: stufeNachUmbenennen(alt, name) }).where(eq(klasse.id, klasseId));
    if (archivieren) {
      await tx.execute(sql`update "aufgabenblatt" set "archiviert" = true
        where "klasse_id" = ${klasseId} or "kurs_id" in (select "kurs_id" from "kurs_klasse" where "klasse_id" = ${klasseId})`);
    }
  });
}
