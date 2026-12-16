"use server";
/**
 * Mitmach-Tutorial „Deine erste Seite“ (lib/erste-seite.ts): Server-Funktionen. Gebaut wird über die Abläufe, die es
 * schon gibt (Selbst bauen bzw. Stoff hochladen der Lehrkraft) – mit allen ihren Prüfungen (Rechte, Eltern-OK,
 * Kostenbremse, Stapel pro Monat, Versuchsbremse). Hier kommt nur der Tutorial-Stand dazu.
 */
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { selbstStartenAktion } from "@/app/hochladen/aktionen";
import { lehrerStoffBauStartenAktion, lehrerStoffBauThemaAktion } from "@/app/unterricht/stoff/aktionen";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { pruefeText, pruefeZahl } from "@/lib/eingaben";
import { bauEintrag, entwurfEintrag, entwurfPruefen, ersteSeiteMoeglich, ersteSeiteStand, ES_FERTIG, ES_SPAETER, standMerken, type ErsteSeiteEntwurf } from "@/lib/erste-seite";
import { ERSTE_FRAGEN_ID, SEITE_FERTIG_WEG_ID, schrittMerken } from "@/lib/erste-schritte";
import { nutzerPflicht } from "@/lib/session";

type Ergebnis = { ok: boolean; text: string; id?: number };

/** Daten aus dem Tutorial-Formular (nur was das Tutorial abfragt) */
export type ErsteSeiteStart = {
  fach: string;
  /** Lehrkraft: Kurs (null = erst nur für mich) */
  kursId?: number | null;
  materialIds: number[];
  text: string;
  wofuer: string;
  /** Schüler:in: freiwillig gleich eine eigene Prüfung */
  pruefungNeu?: { art: string; datum: string; zeit: string } | null;
};

async function ich() {
  const n = await nutzerPflicht();
  return n.ansichtVon || n.demo ? null : n;
}

/** Tour-Fenster nicht mehr automatisch zeigen (das Tutorial ersetzt es beim ersten Login) */
async function tourGesehen(userId: string) {
  await db.update(user).set({ tourGesehenAm: new Date() }).where(eq(user.id, userId));
}

/** „Später“: Start-Fenster zu, Karte „Weitermachen“ auf Heute */
export async function ersteSeiteSpaeter() {
  const n = await ich();
  if (!n) return;
  await tourGesehen(n.id);
  await standMerken(n.id, ES_SPAETER);
  revalidatePath("/");
}

/** Fertig oder Karte weggeklickt: nichts mehr zeigen */
export async function ersteSeiteFertig() {
  const n = await ich();
  if (!n) return;
  await tourGesehen(n.id);
  await standMerken(n.id, ES_FERTIG);
  revalidatePath("/");
}

/**
 * Kurz-Check o. ä. in der Vorschau der eigenen Seite (/hochladen/vorschau) beantwortet: Dort geht nichts ins Fehlerheft,
 * aber „Erste Fragen beantworten“ auf Heute (lib/erste-schritte.ts) soll abgehakt sein.
 */
export async function ersteFragenBeantwortet() {
  const n = await ich();
  if (!n || n.rolle !== "mitglied") return;
  await schrittMerken(n.id, ERSTE_FRAGEN_ID);
}

/** Karte „Deine Seite … ist fertig“ auf Heute wegklicken */
export async function seiteFertigKarteWeg() {
  const n = await ich();
  if (!n) return;
  await schrittMerken(n.id, SEITE_FERTIG_WEG_ID);
  revalidatePath("/");
}

/**
 * Stand des offenen Assistenten merken (Schritt, Fach, Wofür, hochgeladene Dateien …): nach dem Neuladen oder einem
 * Umweg geht es dort weiter. Ab jetzt kein Start-Fenster mehr auf Heute, stattdessen die Karte „Weitermachen“.
 */
export async function ersteSeiteEntwurfMerken(entwurf: ErsteSeiteEntwurf): Promise<void> {
  const n = await ich();
  if (!n) return;
  const e = entwurfPruefen(entwurf);
  if (!e || !(await ersteSeiteMoeglich(n))) return;
  await tourGesehen(n.id);
  await standMerken(n.id, entwurfEintrag(e));
}

/** Bauen starten – Schüler:in über Selbst bauen, Lehrkraft über Stoff hochladen; immer ohne Klär-Chat */
export async function ersteSeiteStarten(daten: ErsteSeiteStart): Promise<Ergebnis> {
  const n = await ich();
  if (!n) return { ok: false, text: "Nur ansehen: Ändern geht hier nicht." };
  if (!(await ersteSeiteMoeglich(n))) return { ok: false, text: "Das Tutorial ist für dich gerade nicht verfügbar." };
  const fach = pruefeText(String(daten?.fach ?? ""), "fach", 60);
  const gemeinsam = {
    wofuer: String(daten?.wofuer ?? "").slice(0, 120),
    hinweis: "",
    materialIds: Array.isArray(daten?.materialIds) ? daten.materialIds : [],
    text: String(daten?.text ?? ""),
    gleich: true,
  };
  const r =
    n.rolle === "lehrkraft"
      ? await lehrerStoffBauStartenAktion({ ...gemeinsam, fach, pruefungId: null, kursId: daten?.kursId ? pruefeZahl(daten.kursId, "kursId") : null })
      : await selbstStartenAktion({ ...gemeinsam, fach, gruppeId: null, pruefungNeu: daten?.pruefungNeu ?? null });
  const id = "id" in r && typeof r.id === "number" ? r.id : null;
  if (r.ok && id) {
    await tourGesehen(n.id);
    await standMerken(n.id, bauEintrag(id));
    revalidatePath("/erste-seite");
  }
  return { ok: r.ok, text: r.text, id: id ?? undefined };
}

/** Lehrkraft: das fertige Thema gleich für den gewählten Kurs freigeben */
export async function ersteSeiteFreigeben(themaId: string, kursId: number | null): Promise<Ergebnis> {
  const n = await ich();
  if (!n || n.rolle !== "lehrkraft") return { ok: false, text: "Das geht nur für Lehrkräfte." };
  const stand = await ersteSeiteStand(n);
  if (!stand.bauId) return { ok: false, text: "Es gibt noch keine Seite aus dem Tutorial." };
  const r = await lehrerStoffBauThemaAktion(stand.bauId, pruefeText(themaId, "themaId", 200), "freigeben", { kursId: kursId ? pruefeZahl(kursId, "kursId") : null });
  revalidatePath("/erste-seite");
  return r;
}
