"use server";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { schule } from "@/lib/db/schema";
import { pruefeText, pruefeWahr, pruefeZahl, pruefeZahlOderNull } from "@/lib/eingaben";
import { protokollieren } from "@/lib/protokoll";
import {
  darfSchuleVerwalten,
  domainsAus,
  farbeOderNull,
  mitgliedSetzen,
  rolleAnSchule,
  SCHUL_ROLLEN,
  schuleVerlassen,
  schuleZuId,
  type Schule,
  type SchulRolle,
} from "@/lib/schulen";
import { anzahlSchulAdmins, einstellungenAus, logoEntfernen, logoSpeichern, schulCodeNeu } from "@/lib/schul-verwaltung";
import { nutzerPflicht, type AktuellerNutzer } from "@/lib/session";

/**
 * Server-Funktionen der Schul-Verwaltung (app/schule/[slug]/verwalten). Jede prüft selbst: Plattform-Admin oder
 * Schul-Admin genau dieser Schule, nicht in der Demo (lib/schulen.ts darfSchuleVerwalten). „Als Nutzer ansehen“
 * sperrt lib/session.ts (nur lesen). Jede Änderung landet im Protokoll.
 */

export type Ergebnis = { ok: boolean; text: string };

const NEIN: Ergebnis = { ok: false, text: "Das darfst du an dieser Schule nicht." };

async function zugang(schuleId: unknown): Promise<{ ich: AktuellerNutzer; s: Schule } | null> {
  const id = pruefeZahl(schuleId, "schuleId");
  const ich = await nutzerPflicht();
  const s = await schuleZuId(id);
  if (!s || !(await darfSchuleVerwalten(ich, s.id))) return null;
  return { ich, s };
}

const wer = (ich: AktuellerNutzer) => ({ id: ich.id, name: ich.benutzername });
const fertig = (s: Schule) => revalidatePath(`/schule/${s.slug}`, "layout");

/* ---------- Aussehen (nur offizielle Schulen) ---------- */

export async function aussehenSpeichern(schuleId: number, name: string, farbe: string | null): Promise<Ergebnis> {
  name = pruefeText(name, "name", 200).trim();
  farbe = farbe === null ? null : pruefeText(farbe, "farbe", 20);
  const z = await zugang(schuleId);
  if (!z) return NEIN;
  const { ich, s } = z;
  if (!s.offiziell) return { ok: false, text: "Name, Logo und Farbe gibt es nur für offizielle Schulen." };
  if (name.length < 3) return { ok: false, text: "Bitte einen Namen mit mindestens 3 Zeichen." };
  const f = farbe === null || farbe.trim() === "" ? null : farbeOderNull(farbe);
  if (farbe && farbe.trim() && !f) return { ok: false, text: "Die Farbe bitte als #rrggbb angeben (z. B. #1d4ed8)." };
  await db.update(schule).set({ name, akzentfarbe: f }).where(eq(schule.id, s.id));
  const teile = [name !== s.name ? `Name „${s.name}“ → „${name}“` : null, f !== s.akzentfarbe ? `Akzentfarbe ${f ?? "zurückgesetzt"}` : null].filter(Boolean);
  if (teile.length) await protokollieren("info", "schulen", `Schule „${s.name}“ (#${s.id}): ${teile.join(", ")}`, wer(ich), { schuleId: s.id });
  fertig(s);
  return { ok: true, text: "Gespeichert." };
}

export async function logoHochladen(formular: FormData): Promise<Ergebnis> {
  const id = Number.parseInt(String(formular.get("schuleId") ?? ""), 10);
  const datei = formular.get("logo");
  const z = await zugang(Number.isSafeInteger(id) ? id : -1);
  if (!z) return NEIN;
  const { ich, s } = z;
  if (!s.offiziell) return { ok: false, text: "Ein Logo gibt es nur für offizielle Schulen." };
  if (!(datei instanceof File)) return { ok: false, text: "Bitte eine Bilddatei wählen." };
  const r = await logoSpeichern(s.id, datei);
  if (!r.ok) return { ok: false, text: r.fehler };
  await protokollieren("info", "schulen", `Schule „${s.name}“ (#${s.id}): neues Logo (${Math.round(datei.size / 1024)} KB)`, wer(ich), { schuleId: s.id });
  fertig(s);
  return { ok: true, text: "Logo gespeichert." };
}

export async function logoLoeschen(schuleId: number): Promise<Ergebnis> {
  const z = await zugang(schuleId);
  if (!z) return NEIN;
  await logoEntfernen(z.s.id);
  await protokollieren("info", "schulen", `Schule „${z.s.name}“ (#${z.s.id}): Logo entfernt`, wer(z.ich), { schuleId: z.s.id });
  fertig(z.s);
  return { ok: true, text: "Logo entfernt." };
}

/* ---------- Personen ---------- */

const ROLLEN = Object.keys(SCHUL_ROLLEN) as SchulRolle[];

/** Darf der letzte Schul-Admin hier wegfallen? Plattform-Admins dürfen das, sonst nie. */
async function letzterAdminSperre(ich: AktuellerNutzer, schuleId: number, userId: string): Promise<string | null> {
  if (ich.rolle === "admin") return null;
  if ((await rolleAnSchule(schuleId, userId)) !== "schul_admin") return null;
  if ((await anzahlSchulAdmins(schuleId)) > 1) return null;
  return "Die Schule braucht mindestens einen Schul-Admin. Ernenne zuerst eine andere Person zum Schul-Admin.";
}

export async function rolleAendern(schuleId: number, userId: string, rolle: string): Promise<Ergebnis> {
  userId = pruefeText(userId, "userId", 100);
  rolle = pruefeText(rolle, "rolle", 40);
  const z = await zugang(schuleId);
  if (!z) return NEIN;
  const { ich, s } = z;
  if (!ROLLEN.includes(rolle as SchulRolle)) return { ok: false, text: "Unbekannte Rolle." };
  const alt = await rolleAnSchule(s.id, userId);
  if (!alt) return { ok: false, text: "Diese Person ist nicht an der Schule." };
  if (alt === rolle) return { ok: true, text: "Unverändert." };
  if (alt === "schul_admin") {
    const sperre = await letzterAdminSperre(ich, s.id, userId);
    if (sperre) return { ok: false, text: sperre };
  }
  await mitgliedSetzen(s.id, userId, { rolle: rolle as SchulRolle });
  await protokollieren("info", "schulen", `Schule „${s.name}“ (#${s.id}): Rolle von ${userId} ${alt} → ${rolle}`, wer(ich), { schuleId: s.id, zielId: userId });
  fertig(s);
  return { ok: true, text: "Rolle geändert." };
}

export async function bestaetigungAendern(schuleId: number, userId: string, an: boolean): Promise<Ergebnis> {
  userId = pruefeText(userId, "userId", 100);
  an = pruefeWahr(an, "an");
  const z = await zugang(schuleId);
  if (!z) return NEIN;
  const { ich, s } = z;
  if (!(await rolleAnSchule(s.id, userId))) return { ok: false, text: "Diese Person ist nicht an der Schule." };
  await mitgliedSetzen(s.id, userId, { bestaetigt: an ? "admin" : null });
  await protokollieren("info", "schulen", `Schule „${s.name}“ (#${s.id}): ${userId} ${an ? "bestätigt" : "Bestätigung entfernt"}`, wer(ich), { schuleId: s.id, zielId: userId });
  fertig(s);
  return { ok: true, text: an ? "Bestätigt." : "Bestätigung entfernt." };
}

export async function mitgliedEntfernen(schuleId: number, userId: string): Promise<Ergebnis> {
  userId = pruefeText(userId, "userId", 100);
  const z = await zugang(schuleId);
  if (!z) return NEIN;
  const { ich, s } = z;
  if (!(await rolleAnSchule(s.id, userId))) return { ok: false, text: "Diese Person ist nicht an der Schule." };
  const sperre = await letzterAdminSperre(ich, s.id, userId);
  if (sperre) return { ok: false, text: sperre };
  await schuleVerlassen(userId, s.id);
  await protokollieren("info", "schulen", `Schule „${s.name}“ (#${s.id}): ${userId} aus der Schule entfernt`, wer(ich), { schuleId: s.id, zielId: userId });
  fertig(s);
  return { ok: true, text: "Aus der Schule entfernt." };
}

/* ---------- Bestätigung: Mail-Domains und Schul-Code ---------- */

export async function domainsSpeichern(schuleId: number, text: string): Promise<Ergebnis> {
  text = pruefeText(text, "domains", 2000);
  const z = await zugang(schuleId);
  if (!z) return NEIN;
  const { ich, s } = z;
  const domains = domainsAus(text);
  const verworfen = text.split(/[\s,;]+/).filter(Boolean).length - domains.length;
  await db.update(schule).set({ mailDomains: domains }).where(eq(schule.id, s.id));
  await protokollieren("info", "schulen", `Schule „${s.name}“ (#${s.id}): Mail-Domains ${domains.join(", ") || "(keine)"}`, wer(ich), { schuleId: s.id });
  fertig(s);
  return { ok: true, text: `Gespeichert: ${domains.join(", ") || "keine Domains"}.` + (verworfen > 0 ? ` ${verworfen} ungültige Angabe(n) weggelassen.` : "") };
}

export async function codeErzeugen(schuleId: number): Promise<Ergebnis> {
  const z = await zugang(schuleId);
  if (!z) return NEIN;
  await schulCodeNeu(z.s.id);
  await protokollieren("info", "schulen", `Schule „${z.s.name}“ (#${z.s.id}): neuer Schul-Code`, wer(z.ich), { schuleId: z.s.id });
  fertig(z.s);
  return { ok: true, text: "Neuer Schul-Code erzeugt. Der alte gilt nicht mehr." };
}

export async function codeLoeschen(schuleId: number): Promise<Ergebnis> {
  const z = await zugang(schuleId);
  if (!z) return NEIN;
  await db.update(schule).set({ code: null }).where(eq(schule.id, z.s.id));
  await protokollieren("info", "schulen", `Schule „${z.s.name}“ (#${z.s.id}): Schul-Code gelöscht`, wer(z.ich), { schuleId: z.s.id });
  fertig(z.s);
  return { ok: true, text: "Schul-Code gelöscht." };
}

/* ---------- Einstellungen ---------- */

export type EinstellungenEingabe = {
  ki: boolean;
  uploadMaxMb: number | null;
  mitschriften: number | null;
  abgaben: number | null;
  tutorChats: number | null;
  avv: boolean;
  verantwortlich: string;
};

export async function einstellungenSpeichern(schuleId: number, e: EinstellungenEingabe): Promise<Ergebnis> {
  if (!e || typeof e !== "object") return { ok: false, text: "Ungültige Eingabe." };
  const werte = einstellungenAus({
    ki: pruefeWahr(e.ki, "ki"),
    uploadMaxMb: pruefeZahlOderNull(e.uploadMaxMb, "uploadMaxMb"),
    mitschriften: pruefeZahlOderNull(e.mitschriften, "mitschriften"),
    abgaben: pruefeZahlOderNull(e.abgaben, "abgaben"),
    tutorChats: pruefeZahlOderNull(e.tutorChats, "tutorChats"),
    avv: pruefeWahr(e.avv, "avv"),
    verantwortlich: pruefeText(e.verantwortlich, "verantwortlich", 2000),
  });
  const z = await zugang(schuleId);
  if (!z) return NEIN;
  const { ich, s } = z;
  await db.update(schule).set({ einstellungen: { ...(s.einstellungen ?? {}), ...werte } }).where(eq(schule.id, s.id));
  await protokollieren("info", "schulen", `Schule „${s.name}“ (#${s.id}): Einstellungen ${JSON.stringify(werte)}`, wer(ich), { schuleId: s.id });
  fertig(s);
  return { ok: true, text: "Einstellungen gespeichert." };
}
