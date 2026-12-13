import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { session as sitzungTabelle } from "@/lib/db/schema";
import { istPlatzhalterEmail } from "@/lib/passwort";
import { nutzerKennung, serverSdk } from "@/lib/fehler-sammler";
import { sentryNutzungMarkieren } from "@/lib/nutzung-server";
import { sichererPfad } from "@/lib/weiter";

/**
 * "Data Access Layer": an EINER Stelle wird geprüft, wer eingeloggt ist.
 * Jede geschützte Seite, Route und Server-Funktion ruft eine dieser Funktionen auf.
 */

/** admin: alles · lehrkraft: Klassen und Abgaben verwalten · mitglied: Schüler */
export type Rolle = "admin" | "lehrkraft" | "mitglied";

export type AktuellerNutzer = {
  id: string;
  benutzername: string;
  rolle: Rolle;
  /** echte E-Mail-Adresse oder null (ältere Accounts hatten nur eine Platzhalter-Adresse) */
  email: string | null;
  emailBestaetigt: boolean;
  vorname: string;
  nachname: string;
  /** feste Nutzer-Nummer (#1042) */
  nummer: number;
  /** Demo zum Ausprobieren: Nummer der Demo-Welt, sonst null */
  demo: number | null;
  /** „Als Nutzer ansehen“: id des Admins, der gerade als diese Person schaut (nur lesen), sonst null */
  ansichtVon: string | null;
  /** Etappe 9: neues Konto über Google/Apple, noch ohne Benutzernamen – zuerst „Fast fertig“ (app/layout.tsx) */
  ohneBenutzername?: boolean;
};

export class NurAnsehenFehler extends Error {
  constructor() {
    super("Du siehst die Seite nur an (als andere Person). Ändern geht hier nicht – zuerst „Zurück zum Admin“.");
  }
}

/**
 * Höchstdauer einer Anmeldung ab dem Login, egal wie oft man da ist (danach neu anmelden).
 * Admins kürzer, weil ihr Konto alles darf. Dazu kommt das Ablaufen nach 14 Tagen ohne Besuch (lib/auth.ts).
 */
export const SITZUNG_HOECHSTENS = { admin: 7, sonst: 60 } as const; // Tage

/** Liefert den eingeloggten Nutzer oder null. (cache = pro Anfrage nur einmal nachschauen) */
export const nutzerLesen = cache(async (): Promise<AktuellerNutzer | null> => {
  const sitzung = await auth.api.getSession({ headers: await headers() });
  if (!sitzung) return null;
  const u = sitzung.user;
  if (u.banned) return null;
  const tage = u.role === "admin" ? SITZUNG_HOECHSTENS.admin : SITZUNG_HOECHSTENS.sonst;
  if (Date.now() - new Date(sitzung.session.createdAt).getTime() > tage * 24 * 60 * 60 * 1000) {
    // zu alt: Sitzung in der Datenbank beenden – das Cookie ist damit wertlos
    await db.delete(sitzungTabelle).where(eq(sitzungTabelle.id, sitzung.session.id));
    return null;
  }
  const ansichtVon = (sitzung.session as { impersonatedBy?: string | null }).impersonatedBy ?? null;
  // Server-Funktionen (Formulare, Knöpfe) ändern etwas – beim Ansehen als andere Person gesperrt
  if (ansichtVon && (await headers()).has("next-action")) throw new NurAnsehenFehler();
  // Fehler-Sammler (Sentry): Fehler und Leistungsdaten dieser Anfrage gehören zu dieser Person – nur als undurchsichtige Kennung
  serverSdk()?.nutzer(nutzerKennung(ansichtVon ?? u.id), ansichtVon ? "admin" : u.role === "admin" || u.role === "lehrkraft" ? u.role : "mitglied");
  // … und mit Einwilligung „Statistik“ zusätzlich die PostHog-Kennung (Fehler je Person in PostHog finden)
  // nicht abwarten: die Prüfung (Einwilligung, „mind. 14“) darf die Seite nie verlangsamen
  if (serverSdk() && !ansichtVon)
    void sentryNutzungMarkieren({
      id: u.id,
      rolle: u.role === "admin" || u.role === "lehrkraft" ? u.role : "mitglied",
      demo: (u as { demoWelt?: number | null }).demoWelt ?? null,
      ansichtVon,
    });
  return {
    id: u.id,
    benutzername: u.displayUsername || u.username || u.name,
    rolle: u.role === "admin" || u.role === "lehrkraft" ? u.role : "mitglied",
    email: istPlatzhalterEmail(u.email) ? null : u.email,
    emailBestaetigt: Boolean(u.emailVerified),
    vorname: (u as { vorname?: string }).vorname ?? "",
    nachname: (u as { nachname?: string }).nachname ?? "",
    nummer: Number((u as { nummer?: number }).nummer ?? 0),
    demo: (u as { demoWelt?: number | null }).demoWelt ?? null,
    ansichtVon,
    ohneBenutzername: !u.username,
  };
});

/** Für Seiten: wer nicht eingeloggt ist, landet beim Login. */
export async function nutzerPflicht(): Promise<AktuellerNutzer> {
  const nutzer = await nutzerLesen();
  if (!nutzer) {
    // nach dem Login zurück auf diese Seite (z. B. ein Aufgabenblatt aus einer Teams-Aufgabe)
    const pfad = sichererPfad((await headers()).get("x-prepped-pfad"));
    redirect(pfad && pfad !== "/" ? `/login?weiter=${encodeURIComponent(pfad)}` : "/login");
  }
  return nutzer;
}

/** Für Admin-Seiten: nur der Admin kommt rein, alle anderen landen auf der Startseite. */
export async function adminPflicht(): Promise<AktuellerNutzer> {
  const nutzer = await nutzerPflicht();
  if (nutzer.rolle !== "admin") redirect("/");
  return nutzer;
}

/** Für Unterrichts-Seiten: nur Lehrkräfte und der Admin. */
export async function lehrkraftPflicht(): Promise<AktuellerNutzer> {
  const nutzer = await nutzerPflicht();
  if (nutzer.rolle !== "admin" && nutzer.rolle !== "lehrkraft") redirect("/");
  return nutzer;
}

export function istLehrkraft(nutzer: AktuellerNutzer) {
  return nutzer.rolle === "admin" || nutzer.rolle === "lehrkraft";
}

/** In der Demo gesperrte Dinge (Mails, Einladungen, Codes, KI, Uploads …): gibt den Hinweistext zurück, sonst null. */
export function demoSperre(ich: Pick<AktuellerNutzer, "demo">): string | null {
  return ich.demo ? "In der Demo geht das nicht – an eurer Schule schon." : null;
}

/** Für Server-Funktionen: Hinweistext, wenn gerade eine Demo läuft (dann nichts tun), sonst null. */
export async function demoGesperrt(): Promise<string | null> {
  const ich = await nutzerLesen();
  return ich ? demoSperre(ich) : null;
}
