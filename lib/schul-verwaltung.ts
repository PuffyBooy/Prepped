import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import type { CSSProperties } from "react";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { schule, schulMitglied, user, type SchulEinstellungen } from "@/lib/db/schema";
import { inhaltPasst } from "@/lib/dateipruefung";
import { UPLOAD_ORDNER } from "@/lib/mitschriften";
import { farbeOderNull, neuerSchulCode, type Schule } from "@/lib/schulen";
import { schulAkzent } from "@/lib/stile";

/**
 * Schul-Verwaltung (Etappe 2): was der Schul-Admin (oder der Plattform-Admin) an seiner Schule einstellt –
 * Logo, Einstellungen, letzter Schul-Admin, Schul-Code. Die Seite dazu: app/schule/[slug]/verwalten.
 *
 * Logos liegen unter UPLOAD_ORDNER/schulen/<id>/logo.<png|jpg|webp> (kein SVG: darin kann Skript stecken).
 * In schule.logo steht die Adresse zum Anzeigen (/api/schulen/<id>/logo?v=…), damit ein neues Logo sofort sichtbar ist.
 */

export const LOGO_MAX_BYTES = 512 * 1024;
export const LOGO_TYPEN: Record<string, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };
const ENDUNG_AUS_TYP: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

export function logoOrdner(schuleId: number) {
  return path.join(/*turbopackIgnore: true*/ UPLOAD_ORDNER, "schulen", String(schuleId));
}

/** Gespeicherte Logo-Datei einer Schule (oder null) */
export async function logoDatei(schuleId: number): Promise<{ pfad: string; typ: string } | null> {
  for (const [endung, typ] of Object.entries(LOGO_TYPEN)) {
    const pfad = path.join(logoOrdner(schuleId), `logo.${endung}`);
    try {
      const st = await fs.stat(pfad);
      if (st.isFile()) return { pfad, typ };
    } catch {}
  }
  return null;
}

async function logoDateienLoeschen(schuleId: number) {
  for (const endung of Object.keys(LOGO_TYPEN)) await fs.rm(path.join(logoOrdner(schuleId), `logo.${endung}`), { force: true });
}

/** Logo speichern: nur PNG, JPEG oder WebP (Inhalt geprüft, nicht nur die Endung), höchstens 512 KB */
export async function logoSpeichern(schuleId: number, datei: File): Promise<{ ok: true; url: string } | { ok: false; fehler: string }> {
  if (!datei.size) return { ok: false, fehler: "Bitte eine Bilddatei wählen." };
  if (datei.size > LOGO_MAX_BYTES) return { ok: false, fehler: "Das Logo ist zu groß (höchstens 512 KB)." };
  const ausName = /\.([a-z0-9]+)$/i.exec(datei.name)?.[1]?.toLowerCase();
  const endung = ausName === "jpeg" ? "jpg" : (ausName ?? ENDUNG_AUS_TYP[datei.type]);
  if (!endung || !LOGO_TYPEN[endung]) return { ok: false, fehler: "Nur PNG, JPEG oder WebP (kein SVG)." };
  const inhalt = Buffer.from(await datei.arrayBuffer());
  if (!inhaltPasst(endung, inhalt)) return { ok: false, fehler: "Der Inhalt passt nicht zur Dateiendung. Bitte die Originaldatei hochladen." };
  await fs.mkdir(logoOrdner(schuleId), { recursive: true });
  await logoDateienLoeschen(schuleId);
  await fs.writeFile(path.join(logoOrdner(schuleId), `logo.${endung}`), inhalt);
  const url = `/api/schulen/${schuleId}/logo?v=${Date.now().toString(36)}`;
  await db.update(schule).set({ logo: url }).where(eq(schule.id, schuleId));
  return { ok: true, url };
}

export async function logoEntfernen(schuleId: number) {
  await logoDateienLoeschen(schuleId);
  await db.update(schule).set({ logo: null }).where(eq(schule.id, schuleId));
}

/**
 * CSS-Variablen der Schulfarbe für Hell und Dunkel (--schule-hell, --schule-dunkel …). Welche gilt, wählt
 * lib/stile/schule.css am Element mit data-schule. Ungültige oder fehlende Farbe: keine Variablen.
 */
export function akzentVariablen(farbe: string | null | undefined): CSSProperties | null {
  const f = farbeOderNull(farbe);
  if (!f) return null;
  const v: Record<string, string> = {};
  for (const [art, dunkel] of [["hell", false], ["dunkel", true]] as const) {
    const a = schulAkzent(f, dunkel) as Record<string, string>;
    v[`--schule-${art}`] = a["--schule"];
    v[`--schule-${art}-text`] = a["--schule-text"];
    v[`--schule-${art}-soft`] = a["--schule-soft"];
  }
  return v as CSSProperties;
}

/** Wird Prepped an der Schule schon benutzt (mindestens eine Person)? Keine Zahl – die ist nicht öffentlich. */
export async function schuleGenutzt(schuleId: number): Promise<boolean> {
  const [z] = await db.select({ id: schulMitglied.userId }).from(schulMitglied).where(eq(schulMitglied.schuleId, schuleId)).limit(1);
  return Boolean(z);
}

/** Wie viele Schul-Admins hat die Schule? */
export async function anzahlSchulAdmins(schuleId: number): Promise<number> {
  const [z] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schulMitglied)
    .where(and(eq(schulMitglied.schuleId, schuleId), eq(schulMitglied.rolle, "schul_admin")));
  return z?.n ?? 0;
}

/** Neuen Schul-Code setzen (bei der seltenen Kollision nochmal würfeln) */
export async function schulCodeNeu(schuleId: number): Promise<string> {
  for (let i = 0; ; i++) {
    const code = neuerSchulCode();
    try {
      await db.update(schule).set({ code }).where(eq(schule.id, schuleId));
      return code;
    } catch (e) {
      if (i >= 4) throw e;
    }
  }
}

const monate = (x: unknown): number | null => {
  const n = typeof x === "number" ? x : Number.parseInt(String(x ?? ""), 10);
  return Number.isFinite(n) && n > 0 ? Math.min(120, Math.round(n)) : null;
};

/** Einstellungen aus Formular-Werten (leer = Vorgabe der Plattform) */
export function einstellungenAus(roh: {
  ki: boolean;
  uploadMaxMb: unknown;
  mitschriften: unknown;
  abgaben: unknown;
  tutorChats: unknown;
  avv: boolean;
  verantwortlich: string;
}): SchulEinstellungen {
  const mb = typeof roh.uploadMaxMb === "number" ? roh.uploadMaxMb : Number.parseInt(String(roh.uploadMaxMb ?? ""), 10);
  return {
    ki: roh.ki,
    uploadMaxMb: Number.isFinite(mb) && mb > 0 ? Math.min(2000, Math.round(mb)) : null,
    loeschfristMonate: { mitschriften: monate(roh.mitschriften), abgaben: monate(roh.abgaben), tutorChats: monate(roh.tutorChats) },
    avv: roh.avv,
    verantwortlich: roh.verantwortlich.trim().slice(0, 2000),
  };
}

export function einstellungenVon(s: Pick<Schule, "einstellungen">): SchulEinstellungen {
  return (s.einstellungen ?? {}) as SchulEinstellungen;
}

/**
 * Darf diese Person die KI benutzen, was ihre Schule betrifft? false, wenn die Hauptschule die KI ausgeschaltet hat
 * (einstellungen.ki === false), sonst true. (Noch nicht im Tutor eingebaut – kommt Schritt für Schritt.)
 */
export async function kiFuerSchuleErlaubt(userId: string): Promise<boolean> {
  const [z] = await db
    .select({ einstellungen: schule.einstellungen })
    .from(user)
    .innerJoin(schule, eq(schule.id, user.hauptSchuleId))
    .where(eq(user.id, userId));
  return (z?.einstellungen as SchulEinstellungen | undefined)?.ki !== false;
}
