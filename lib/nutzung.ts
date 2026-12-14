import "server-only";
import { createHmac } from "node:crypto";
import { cache } from "react";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { klasse, klassenMitglied, kursLehrkraft, schulMitglied, user } from "@/lib/db/schema";
import { herkunftAusIp, herkunftMerkmale, type HerkunftMerkmale } from "@/lib/herkunft";
import { schulInstallation } from "@/lib/schul-installation";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Nutzungsmessung mit PostHog (Produkt-Analyse: Seitenaufrufe, Klicks, Registrierungs-Schritte, maskierte
 * Sitzungsaufzeichnungen). Läuft NUR mit Einwilligung „Statistik“ im Cookie-Banner (components/NutzungMessen.tsx prüft
 * das im Browser) und geht immer über die eigene Adresse /api/nutzung (Proxy: PostHog sieht weder IP noch Cookies).
 *
 * Nie für: Schüler:innen, die nicht bestätigt haben, dass sie mindestens 14 sind (DSGVO Art. 8, Österreich 14 Jahre),
 * Konten mit Schulbezug (hatSchulbezug: Lehrkräfte, Schul-Admins, Mitglieder einer Schule, Schüler:innen in einer Klasse
 * oder einem Kurs – die Schule nutzt Prepped dort im Unterricht, Messung ist nicht Teil davon), Demo-Konten,
 * „Als Nutzer ansehen“. Nie auf Test-Servern (test.…, staging.…).
 * Schul-Installationen (z. B. sacrecoeur.prepped.at) nur, wenn dort ZUSÄTZLICH POSTHOG_SCHULE=ja steht – die Schule ist
 * dort Verantwortliche und muss zugestimmt haben. Jedes Ereignis trägt das Merkmal „installation“ (prepped oder der Slug
 * der Schule), damit sich Schule und prepped.at getrennt auswerten lassen (oder eigenes PostHog-Projekt je Installation).
 *
 * Umgebung: POSTHOG_KEY (Projekt-Schlüssel phc_…; leer oder „aus“ = alles aus), POSTHOG_HOST (Standard EU-Cloud
 * https://eu.i.posthog.com). Löschen beim Konto-Löschen: lib/nutzung-loeschen.ts.
 */

export const POSTHOG_STANDARD_HOST = "https://eu.i.posthog.com";

export function posthogHost(): string {
  const h = (process.env.POSTHOG_HOST ?? "").trim().replace(/\/+$/, "");
  return /^https:\/\/[a-z0-9.-]+$/i.test(h) ? h : POSTHOG_STANDARD_HOST;
}

/** Host dieser Installation (aus BETTER_AUTH_URL) */
function eigenerHost(): string {
  try {
    return new URL(process.env.BETTER_AUTH_URL ?? "").hostname.toLowerCase();
  } catch {
    return "";
  }
}

/** Projekt-Schlüssel, wenn die Messung auf dieser Installation überhaupt laufen darf – sonst null */
export function nutzungSchluessel(): string | null {
  const k = (process.env.POSTHOG_KEY ?? "").trim();
  if (!k || /^(aus|off|false|0)$/i.test(k)) return null;
  if (!/^ph[a-z]_[A-Za-z0-9_-]{10,}$/.test(k)) return null;
  if (schulInstallation() && !/^(ja|an|1|true)$/i.test((process.env.POSTHOG_SCHULE ?? "").trim())) return null;
  if (/^(test|test-sc|staging)\./.test(eigenerHost())) return null;
  return k;
}

/** Läuft die Messung auf dieser Installation (für Texte wie die Datenschutzseite)? */
export function nutzungAktiv(): boolean {
  return nutzungSchluessel() !== null;
}

/** Undurchsichtige Kennung einer Person für PostHog: gleich bei jedem Besuch, verrät weder Name noch Konto-ID */
export function nutzungKennung(id: string): string {
  return createHmac("sha256", process.env.BETTER_AUTH_SECRET ?? "prepped").update(`nutzung:${id}`).digest("hex").slice(0, 24);
}

/** Einstellungen für den Browser (components/NutzungMessen.tsx); null = gar nichts laden */
export type NutzungKonfig = {
  schluessel: string;
  /** false = für diese Person nie messen (unter 14, Demo, Ansicht) – bereits Gespeichertes wird gelöscht */
  erlaubt: boolean;
  kennung: string | null;
  rolle: string | null;
  umgebung: string;
  /** „prepped“ oder der Slug der Schul-Installation (z. B. „sacre-coeur“) */
  installation: string;
  /**
   * Herkunftsland, am Server aus der IP bestimmt (lib/herkunft.ts) – die IP selbst geht nie an den Browser oder PostHog.
   * Enthält immer $geoip_disable, damit PostHog nicht den Standort unseres Servers einträgt.
   */
  herkunft: HerkunftMerkmale;
};

/**
 * Hat das Konto einen Schulbezug? Dann misst Prepped nie (auch nicht mit Einwilligung): Die Schule nutzt Prepped dort im
 * Unterricht, und Messung ist nicht Teil davon. Schulbezug heißt:
 *  - Rolle Lehrkraft (Lehrkräfte und Schul-Admins),
 *  - Mitglied einer Schule (schul_mitglied, jede Rolle, auch unbestätigt) oder eine Hauptschule eingetragen,
 *  - Mitglied einer offiziellen Klasse (klasse.art = „klasse“) oder einer Klasse/Gruppe, die zu einer Schule gehört –
 *    egal ob selbst beigetreten oder von der Lehrkraft angelegt; Kurse hängen an Klassen und sind damit mit erfasst,
 *  - Lehrkraft eines Kurses.
 * Pro Anfrage einmal nachgeschaut (app/layout.tsx braucht es für die Messung und das Cookie-Banner).
 */
export const hatSchulbezug = cache(async (userId: string, rolle: string): Promise<boolean> => {
  if (rolle === "lehrkraft") return true;
  const r = await db.execute<{ ja: boolean }>(sql`select (
      exists (select 1 from ${user} u where u.id = ${userId} and u.haupt_schule_id is not null)
      or exists (select 1 from ${schulMitglied} sm where sm.user_id = ${userId})
      or exists (
        select 1 from ${klassenMitglied} km join ${klasse} k on k.id = km.klasse_id
        where km.user_id = ${userId} and (k.art = 'klasse' or k.schule_id is not null or km.von_lehrkraft_angelegt)
      )
      or exists (select 1 from ${kursLehrkraft} kl where kl.user_id = ${userId})
    ) as ja`);
  return Boolean(r.rows[0]?.ja);
});

/** Darf diese (angemeldete) Person gemessen werden? Ohne Login: ja (dann entscheidet nur die Einwilligung). */
export async function nutzungErlaubt(ich: Pick<AktuellerNutzer, "id" | "rolle" | "demo" | "ansichtVon"> | null): Promise<boolean> {
  if (!ich) return true;
  if (ich.demo !== null || ich.ansichtVon) return false;
  // nie für Konten mit Schulbezug (Lehrkräfte, Schul-Admins, Mitglieder einer Schule, Schüler:innen in Klassen/Kursen)
  if (await hatSchulbezug(ich.id, ich.rolle)) return false;
  if (ich.rolle !== "mitglied") return true;
  // Schüler:innen nur, wenn sie ausdrücklich „mindestens 14“ angegeben haben („noch nicht beantwortet“ zählt als nein)
  const [u] = await db.select({ mind14: user.mind14 }).from(user).where(eq(user.id, ich.id));
  return u?.mind14 === true;
}

/**
 * `erlaubt` aus nutzungErlaubt (app/layout.tsx holt es einmal, auch für das Sentry-Replay).
 * `ip` nur zum Nachschlagen des Landes (lib/herkunft.ts) – wird weder gespeichert noch weitergegeben.
 */
export function nutzungKonfig(ich: Pick<AktuellerNutzer, "id" | "rolle"> | null, erlaubt: boolean, ip?: string | null): NutzungKonfig | null {
  const schluessel = nutzungSchluessel();
  if (!schluessel) return null;
  return {
    schluessel,
    erlaubt,
    kennung: ich && erlaubt ? nutzungKennung(ich.id) : null,
    rolle: ich && erlaubt ? ich.rolle : null,
    umgebung: process.env.NODE_ENV === "production" ? "production" : "development",
    installation: schulInstallation() ?? "prepped",
    herkunft: herkunftMerkmale(erlaubt ? herkunftAusIp(ip) : null),
  };
}
