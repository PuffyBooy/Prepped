import "server-only";
import { and, eq, gt, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { einstellung, umfrageAntwort, umfrageGezeigt, user } from "@/lib/db/schema";
import { feedbackAnlegen } from "@/lib/feedback";
import { schalterAn } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";
import { GESICHTER, istSchlecht, stelleInfo, UMFRAGE_STELLEN, UMFRAGE_TEXT_MAX, type UmfrageStelle } from "@/lib/umfragen-stellen";

/**
 * Aktives Feedback (In-App-Mikro-Umfragen), Schalter „umfragen“. Stellen und Fragen: lib/umfragen-stellen.ts.
 *
 * Ablauf im Browser (components/umfrage/UmfrageHost.tsx): an einer Stelle `umfrageAnfragen("uebung", { bezug })` →
 * POST /api/umfrage {aktion: "fragen"} → umfrageFragen() entscheidet, ob jetzt gefragt wird (und merkt sich das) →
 * Karte unten → „antworten“ (umfrageAntworten) oder „weg“ (umfrageWeg).
 * Tutor: 👍/👎 sind immer da (components/umfrage/TutorDaumen.tsx), ohne Häufigkeitsgrenze, nur Schalter + Stelle an.
 *
 * Nicht nerven (NICHT_NERVEN): höchstens 1 Karte pro Tag und 3 pro Woche (über alle Stellen außer Tutor), dieselbe
 * Stelle frühestens nach wiederNachTagen, nur bei einem Teil der Gelegenheiten (quote). Weggeklickt → 30 Tage Ruhe an
 * dieser Stelle, zweimal weggeklickt → dort für immer aus. „Keine Fragen mehr“ im Konto (user.umfragen_aus) → keine
 * Karten mehr (Daumen beim Tutor bleiben, die sind keine Frage, sondern ein Knopf).
 * Unter 14 oder Alter nicht angegeben (Schüler:innen ohne mind14 = true): nur Gesichter/Daumen/Chips, kein Textfeld.
 * Antworten mit Text landen zusätzlich im Feedback-Postfach („[Umfrage: …] …“), damit der Admin antworten kann.
 * Einzelne Stellen schaltet der Admin unter Admin → Postfach → Umfragen ab (einstellung „umfragen_stellen_aus“).
 */

export const NICHT_NERVEN = { proTag: 1, proWoche: 3, wegRuheTage: 30, wegHoechstens: 2, empfehlungAbTagen: 14 } as const;
export const STELLEN_AUS_SCHLUESSEL = "umfragen_stellen_aus";

const TAG = 24 * 60 * 60 * 1000;
const vor = (tage: number) => new Date(Date.now() - tage * TAG);

type Ich = Pick<AktuellerNutzer, "id" | "rolle" | "demo" | "ansichtVon">;

/** Stellen, die der Admin abgeschaltet hat */
export async function stellenAus(): Promise<Set<UmfrageStelle>> {
  const [z] = await db.select({ wert: einstellung.wert }).from(einstellung).where(eq(einstellung.schluessel, STELLEN_AUS_SCHLUESSEL));
  return new Set((z?.wert ?? "").split(",").filter((s): s is UmfrageStelle => s in UMFRAGE_STELLEN));
}

export async function stellenAusSetzen(aus: UmfrageStelle[]) {
  const wert = [...new Set(aus)].join(",");
  await db
    .insert(einstellung)
    .values({ schluessel: STELLEN_AUS_SCHLUESSEL, wert })
    .onConflictDoUpdate({ target: einstellung.schluessel, set: { wert, aktualisiertAm: new Date() } });
}

/** Darf an dieser Stelle grundsätzlich gefragt werden? (Schalter, Stelle an, Rolle, nicht Demo / „Ansehen als“) */
export async function stelleAn(ich: Ich | null, stelle: UmfrageStelle): Promise<boolean> {
  if (!ich || ich.demo || ich.ansichtVon) return false;
  const info = stelleInfo(stelle);
  if (info.rollen && !info.rollen.includes(ich.rolle)) return false;
  if (!(await schalterAn("umfragen", ich))) return false;
  return !(await stellenAus()).has(stelle);
}

async function personDaten(id: string) {
  const [u] = await db
    .select({ aus: user.umfragenAus, mind14: user.mind14, rolle: user.role, seit: user.createdAt, schuleId: user.hauptSchuleId })
    .from(user)
    .where(eq(user.id, id));
  return u ?? null;
}

export type FragenErgebnis = { zeigen: false } | { zeigen: true; freitext: boolean };

/**
 * Soll jetzt an dieser Stelle gefragt werden? Wenn ja, wird „gezeigt“ gleich vermerkt (zählt für die Grenzen).
 * zufall: nur für Tests ersetzbar (Standard Math.random).
 */
export async function umfrageFragen(ich: Ich | null, stelle: UmfrageStelle, opt: { bezug?: string; zufall?: number } = {}): Promise<FragenErgebnis> {
  const nein = { zeigen: false } as const;
  if (stelle === "tutor") return nein; // Tutor: Daumen, keine Karte
  if (!ich || !(await stelleAn(ich, stelle))) return nein;
  const p = await personDaten(ich.id);
  if (!p || p.aus) return nein;
  const info = stelleInfo(stelle);
  if (stelle === "empfehlung" && p.seit > vor(NICHT_NERVEN.empfehlungAbTagen)) return nein;

  const bezug = (opt.bezug ?? "").slice(0, 100);
  if (bezug) {
    const [schon] = await db
      .select({ id: umfrageAntwort.id })
      .from(umfrageAntwort)
      .where(and(eq(umfrageAntwort.userId, ich.id), eq(umfrageAntwort.stelle, stelle), eq(umfrageAntwort.bezug, bezug)));
    if (schon) return nein;
  }

  const [hier] = await db
    .select()
    .from(umfrageGezeigt)
    .where(and(eq(umfrageGezeigt.userId, ich.id), eq(umfrageGezeigt.stelle, stelle)));
  if (hier) {
    if (hier.wegAnzahl >= NICHT_NERVEN.wegHoechstens) return nein;
    if (hier.wegAm && hier.wegAm > vor(NICHT_NERVEN.wegRuheTage)) return nein;
    if (info.wiederNachTagen > 0 && hier.zuletztAm > vor(info.wiederNachTagen)) return nein;
  }

  const [zaehler] = await db
    .select({
      tag: sql<number>`count(*) filter (where ${umfrageGezeigt.zuletztAm} > ${vor(1)})`.mapWith(Number),
      woche: sql<number>`count(*)`.mapWith(Number),
    })
    .from(umfrageGezeigt)
    .where(and(eq(umfrageGezeigt.userId, ich.id), ne(umfrageGezeigt.stelle, "tutor"), gt(umfrageGezeigt.zuletztAm, vor(7))));
  if ((zaehler?.tag ?? 0) >= NICHT_NERVEN.proTag || (zaehler?.woche ?? 0) >= NICHT_NERVEN.proWoche) return nein;

  if ((opt.zufall ?? Math.random()) >= info.quote) return nein;

  const jetzt = new Date();
  await db
    .insert(umfrageGezeigt)
    .values({ userId: ich.id, stelle, zuletztAm: jetzt, anzahl: 1 })
    .onConflictDoUpdate({ target: [umfrageGezeigt.userId, umfrageGezeigt.stelle], set: { zuletztAm: jetzt, anzahl: sql`${umfrageGezeigt.anzahl} + 1` } });
  return { zeigen: true, freitext: p.rolle !== "mitglied" || p.mind14 === true };
}

/** Karte weggeklickt (ohne Antwort): 30 Tage Ruhe an dieser Stelle, beim zweiten Mal dort aus */
export async function umfrageWeg(ich: Ich, stelle: UmfrageStelle) {
  const jetzt = new Date();
  await db
    .insert(umfrageGezeigt)
    .values({ userId: ich.id, stelle, zuletztAm: jetzt, wegAm: jetzt, wegAnzahl: 1 })
    .onConflictDoUpdate({ target: [umfrageGezeigt.userId, umfrageGezeigt.stelle], set: { wegAm: jetzt, wegAnzahl: sql`${umfrageGezeigt.wegAnzahl} + 1` } });
}

export type AntwortEingabe = {
  stelle: UmfrageStelle;
  wert: number;
  gruende?: string[];
  text?: string;
  bezug?: string;
  fach?: string;
  seite?: string;
  geraet?: string;
};

/** Prüft den Wert passend zur Art der Stelle */
export function wertGueltig(stelle: UmfrageStelle, wert: number) {
  if (!Number.isInteger(wert)) return false;
  const art = stelleInfo(stelle).art;
  if (art === "skala") return wert >= 0 && wert <= 10;
  if (art === "daumen") return wert === 1 || wert === 3;
  return wert >= 1 && wert <= 3;
}

function wertText(stelle: UmfrageStelle, wert: number) {
  const art = stelleInfo(stelle).art;
  if (art === "skala") return `${wert}/10`;
  if (art === "daumen") return wert === 3 ? "👍" : "👎";
  return GESICHTER.find((g) => g.wert === wert)?.zeichen ?? String(wert);
}

/**
 * Antwort speichern (eine pro Person, Stelle und Bezug – eine neue ersetzt die alte). Text (nur ab 14) geht zusätzlich
 * ins Feedback-Postfach. Gibt false zurück, wenn die Stelle für die Person nicht an ist oder der Wert nicht passt.
 */
export async function umfrageAntworten(ich: Ich, e: AntwortEingabe): Promise<{ ok: boolean; feedbackId?: number }> {
  if (!wertGueltig(e.stelle, e.wert) || !(await stelleAn(ich, e.stelle))) return { ok: false };
  const p = await personDaten(ich.id);
  if (!p) return { ok: false };
  const info = stelleInfo(e.stelle);
  const erlaubt = new Set([...info.gruende, ...(info.gutGruende ?? [])].map((g) => g.schluessel));
  const gruende = [...new Set((e.gruende ?? []).filter((g) => erlaubt.has(g)))];
  const text = p.rolle === "mitglied" && p.mind14 !== true ? "" : String(e.text ?? "").trim().slice(0, UMFRAGE_TEXT_MAX);
  const bezug = String(e.bezug ?? "").slice(0, 100);
  const werte = {
    wert: e.wert,
    gruende: gruende.join(","),
    text,
    fach: String(e.fach ?? "").slice(0, 80),
    seite: String(e.seite ?? "").split(/[?#]/)[0].slice(0, 300),
    rolle: ich.rolle,
    schuleId: p.schuleId ?? null,
    erstelltAm: new Date(),
  };

  let feedbackId: number | undefined;
  if (text) {
    const chips = gruende.map((g) => [...info.gruende, ...(info.gutGruende ?? [])].find((x) => x.schluessel === g)?.text).filter(Boolean);
    const kopf = `[Umfrage: ${info.name}] ${wertText(e.stelle, e.wert)}${chips.length ? ` · ${chips.join(", ")}` : ""}`;
    const fb = await feedbackAnlegen({ userId: ich.id, text: `${kopf}\n${text}`, seite: werte.seite || "/", geraet: e.geraet ?? "", bild: "" });
    feedbackId = fb.id;
  }

  await db
    .insert(umfrageAntwort)
    .values({ userId: ich.id, stelle: e.stelle, bezug, ...werte, feedbackId: feedbackId ?? null })
    .onConflictDoUpdate({
      target: [umfrageAntwort.userId, umfrageAntwort.stelle, umfrageAntwort.bezug],
      set: { ...werte, ...(feedbackId ? { feedbackId } : {}) },
    });
  const jetzt = new Date();
  await db
    .insert(umfrageGezeigt)
    .values({ userId: ich.id, stelle: e.stelle, zuletztAm: jetzt, beantwortetAm: jetzt })
    .onConflictDoUpdate({ target: [umfrageGezeigt.userId, umfrageGezeigt.stelle], set: { beantwortetAm: jetzt } });
  return { ok: true, feedbackId };
}

/** „Keine Fragen mehr zeigen“ (Mein Konto) */
export async function umfragenAusSetzen(userId: string, aus: boolean) {
  await db.update(user).set({ umfragenAus: aus }).where(eq(user.id, userId));
}

export async function umfragenAusLesen(userId: string) {
  const [z] = await db.select({ aus: user.umfragenAus }).from(user).where(eq(user.id, userId));
  return z?.aus ?? false;
}

/** Hilfe für die Auswertung: ist die Antwort „nicht so gut“? */
export function antwortSchlecht(stelle: UmfrageStelle, wert: number) {
  return istSchlecht(stelleInfo(stelle).art, wert);
}

/**
 * Eine Stelle an- oder abschalten (einstellung „umfragen_stellen_aus“), idempotent: Gibt zurück, ob sich etwas geändert hat.
 * Gemeinsam für Admin → Postfach → Umfragen und das HQ (lib/hq/aktionen.ts); das Protokoll schreibt der Aufrufer.
 */
export async function stelleSchalten(stelle: UmfrageStelle, an: boolean): Promise<boolean> {
  const aus = await stellenAus();
  if (an === !aus.has(stelle)) return false;
  if (an) aus.delete(stelle);
  else aus.add(stelle);
  await stellenAusSetzen([...aus]);
  return true;
}
