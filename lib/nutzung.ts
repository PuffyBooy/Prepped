import "server-only";
import { createHmac } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { istSchulInstallation } from "@/lib/schul-installation";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Nutzungsmessung mit PostHog (Produkt-Analyse: Seitenaufrufe, Klicks, Registrierungs-Schritte, maskierte
 * Sitzungsaufzeichnungen). Läuft NUR mit Einwilligung „Statistik“ im Cookie-Banner (components/NutzungMessen.tsx prüft
 * das im Browser) und geht immer über die eigene Adresse /api/nutzung (Proxy: PostHog sieht weder IP noch Cookies).
 *
 * Nie für: Schüler:innen, die nicht bestätigt haben, dass sie mindestens 14 sind (DSGVO Art. 8, Österreich 14 Jahre),
 * Demo-Konten, „Als Nutzer ansehen“. Nie auf Schul-Installationen (sacrecoeur.…) und Test-Servern (test.…).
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
  if (istSchulInstallation()) return null;
  const host = eigenerHost();
  if (/^(test|staging|sacrecoeur)\./.test(host)) return null;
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
};

/** Darf diese (angemeldete) Person gemessen werden? Ohne Login: ja (dann entscheidet nur die Einwilligung). */
export async function nutzungErlaubt(ich: Pick<AktuellerNutzer, "id" | "rolle" | "demo" | "ansichtVon"> | null): Promise<boolean> {
  if (!ich) return true;
  if (ich.demo !== null || ich.ansichtVon) return false;
  if (ich.rolle !== "mitglied") return true;
  // Schüler:innen nur, wenn sie ausdrücklich „mindestens 14“ angegeben haben („noch nicht beantwortet“ zählt als nein)
  const [u] = await db.select({ mind14: user.mind14 }).from(user).where(eq(user.id, ich.id));
  return u?.mind14 === true;
}

/** `erlaubt` aus nutzungErlaubt (app/layout.tsx holt es einmal, auch für das Sentry-Replay) */
export function nutzungKonfig(ich: Pick<AktuellerNutzer, "id" | "rolle"> | null, erlaubt: boolean): NutzungKonfig | null {
  const schluessel = nutzungSchluessel();
  if (!schluessel) return null;
  return {
    schluessel,
    erlaubt,
    kennung: ich && erlaubt ? nutzungKennung(ich.id) : null,
    rolle: ich && erlaubt ? ich.rolle : null,
    umgebung: process.env.NODE_ENV === "production" ? "production" : "development",
  };
}
