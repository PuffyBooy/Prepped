import "server-only";
/**
 * Funktions-Tipps: Prepped schlägt im richtigen Moment eine Funktion vor, die die Person noch nie benutzt hat.
 * Regeln (lib/funktions-tipps-regeln.ts): nur Schüler:innen, nur wenn die Funktion für sie an ist (und die KI erlaubt, falls
 * sie KI braucht), nie auf „Heute“, höchstens ein Tipp pro Seite und Tag, jeder Tipp nur einmal, erst nach der Einführung.
 */
import { and, count, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { erklaerVersuch, fehlerheft, klassenMitglied, pruefung, seitenaufruf, tutorChat, unklarMarkierung, user } from "@/lib/db/schema";
import { kiHindernis } from "@/lib/erklaer-zurueck";
import { tippErlaubt, type TippId, type TippOrt } from "@/lib/funktions-tipps-regeln";
import { schalterAn, type SchalterSchluessel } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";

type Zaehler = { aufrufe: () => Promise<number> };

type Tipp = {
  id: TippId;
  ort: TippOrt;
  schalter: SchalterSchluessel;
  /** braucht die KI (Eltern-OK, Einwilligung, Schlüssel …) */
  ki: boolean;
  /** Ziel-Link; leer = nur Hinweis ohne Knopf */
  href: string | null;
  /** ist der Moment da und wurde die Funktion noch nie benutzt? */
  passt: (ich: AktuellerNutzer, z: Zaehler) => Promise<boolean>;
};

async function anzahl(q: Promise<{ n: number }[]>): Promise<number> {
  return (await q)[0]?.n ?? 0;
}

// Reihenfolge = Vorrang innerhalb eines Ortes
const TIPPS: Tipp[] = [
  {
    id: "tutor",
    ort: "lernseite",
    schalter: "ki_tutor",
    ki: true,
    href: null,
    passt: async (ich, z) => (await z.aufrufe()) >= 4 && (await anzahl(db.select({ n: count() }).from(tutorChat).where(eq(tutorChat.userId, ich.id)))) === 0,
  },
  {
    id: "unklar",
    ort: "lernseite",
    schalter: "unklar_markieren",
    ki: false,
    href: null,
    passt: async (ich, z) => (await z.aufrufe()) >= 6 && (await anzahl(db.select({ n: count() }).from(unklarMarkierung).where(eq(unklarMarkierung.userId, ich.id)))) === 0,
  },
  {
    id: "erklaeren",
    ort: "lernseite",
    schalter: "erklaer_zurueck",
    ki: true,
    href: "/uebungen/erklaeren",
    passt: async (ich, z) => (await z.aufrufe()) >= 8 && (await anzahl(db.select({ n: count() }).from(erklaerVersuch).where(eq(erklaerVersuch.userId, ich.id)))) === 0,
  },
  {
    id: "fehlertraining",
    ort: "uebungen",
    schalter: "fehler_training",
    ki: false,
    href: "/uebungen/fehlerheft/training",
    passt: async (ich) =>
      (await anzahl(db.select({ n: count() }).from(fehlerheft).where(and(eq(fehlerheft.userId, ich.id), eq(fehlerheft.erledigt, false))))) >= 3,
  },
  {
    id: "pruefung",
    ort: "uebungen",
    schalter: "pruefungen",
    ki: false,
    href: "/pruefungen/eintragen",
    passt: async (ich, z) => {
      if ((await z.aufrufe()) < 3) return false;
      // wer in einer Klasse/Gruppe ist, bekommt Prüfungen meist von der Lehrkraft eingetragen
      if ((await anzahl(db.select({ n: count() }).from(klassenMitglied).where(eq(klassenMitglied.userId, ich.id)))) > 0) return false;
      return (await anzahl(db.select({ n: count() }).from(pruefung).where(eq(pruefung.nurFuer, ich.id)))) === 0;
    },
  },
];

/** Welcher Tipp passt jetzt an diesem Ort? null = keiner (der häufigste Fall) */
export async function funktionsTippFuer(ort: TippOrt, ich: AktuellerNutzer): Promise<TippId | null> {
  if (ich.rolle !== "mitglied" || ich.ansichtVon || ich.demo) return null;
  if (!(await schalterAn("funktions_tipps", ich))) return null;
  const kandidaten = TIPPS.filter((t) => t.ort === ort);
  if (kandidaten.length === 0) return null;
  const [z] = await db.select({ h: user.hinweiseGesehen, erstellt: user.createdAt, tour: user.tourGesehenAm }).from(user).where(eq(user.id, ich.id));
  if (!z) return null;
  const jetzt = new Date();
  let aufrufe: Promise<number> | null = null;
  const zaehler: Zaehler = {
    aufrufe: () => (aufrufe ??= anzahl(db.select({ n: count() }).from(seitenaufruf).where(eq(seitenaufruf.userId, ich.id)))),
  };
  let kiFrei: boolean | null = null;
  for (const t of kandidaten) {
    if (!tippErlaubt({ gesehen: z.h, id: t.id, jetzt, kontoErstellt: z.erstellt, tourGesehen: Boolean(z.tour) })) continue;
    if (!(await schalterAn(t.schalter, ich))) continue;
    if (t.ki) {
      kiFrei ??= (await kiHindernis(ich)) === null;
      if (!kiFrei) continue;
    }
    if (await t.passt(ich, zaehler)) return t.id;
  }
  return null;
}

/** Ziel-Link des Tipps (für die Zeile) */
export function tippLink(id: TippId): string | null {
  return TIPPS.find((t) => t.id === id)?.href ?? null;
}
