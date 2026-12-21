import "server-only";
import { startphaseStand } from "@/lib/plaene";
import { kiAnbieterLesen } from "@/lib/rechtliches";
import { pfadAn } from "@/lib/funktion-pfade";
import { aktiveFunktionen, schalterStufe } from "@/lib/schalter";
import { nutzerLesen } from "@/lib/session";
import type { Sprachdatei, Sprache } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";

/**
 * Bausteine für die öffentlichen Seiten (Etappe 6: Startseite, Preise, FAQ …).
 * Das Datum der Startphase kommt IMMER aus der Einstellung im Admin (Pläne → Startphase), nie fest aus dem Code.
 */

const MONATE = ["Jänner", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** „2027-01-30“ → „30. Januar 2027“ (Englisch: „30 January 2027“) */
export function datumLang(iso: string, sprache: Sprache = "de") {
  const [j, m, t] = iso.slice(0, 10).split("-").map(Number);
  return sprache === "en" ? `${t} ${MONTHS[m - 1]} ${j}` : `${t}. ${MONATE[m - 1]} ${j}`;
}

export type OeffentlicheStartphase = {
  /** „30. Januar 2027“ */
  bis: string;
  /** „30.1.2027“ */
  kurz: string;
  /** „30.1.“ und „2027“ (Ticket auf /preise) */
  tagMonat: string;
  jahr: string;
  /** „30. Januar“ */
  tagMonatLang: string;
  /** Gründer-Vorteil: Monate Plus nach dem Ende (0 = aus) */
  gruenderMonate: number;
};

/**
 * Läuft die Startphase gerade? Dann Datum (lang) und Gründer-Monate, sonst null (alle Startphase-Hinweise ausblenden).
 * Daten in der Sprache der Seite (lib/sprache.ts): Englisch „30 January 2027“, „30/1/2027“, „31 Aug“.
 */
export async function startphaseOeffentlich(): Promise<OeffentlicheStartphase | null> {
  const [s, sprache] = await Promise.all([startphaseStand(), spracheAktuell()]);
  if (!s.aktiv) return null;
  const [j, m, t] = s.bis.split("-").map(Number);
  if (sprache === "en")
    return { bis: datumLang(s.bis, "en"), kurz: `${t}/${m}/${j}`, tagMonat: `${t} ${MONTHS[m - 1].slice(0, 3)}`, jahr: String(j), tagMonatLang: `${t} ${MONTHS[m - 1]}`, gruenderMonate: s.gruenderMonate };
  return { bis: datumLang(s.bis), kurz: `${t}.${m}.${j}`, tagMonat: `${t}.${m}.`, jahr: String(j), tagMonatLang: `${t}. ${MONATE[m - 1]}`, gruenderMonate: s.gruenderMonate };
}

/**
 * Ist die Demo für die Person (ohne Login: für alle) erreichbar? Schalter „demo“ aus lib/schalter.ts über
 * lib/funktion-pfade.ts – so verschwinden die Demo-Links genau dann, wenn app/demo/layout.tsx die Seite sperrt.
 */
export async function demoAn() {
  return pfadAn("/demo", [...(await aktiveFunktionen(await nutzerLesen()))]);
}

/** Was die öffentlichen Texte wissen müssen (Rechts-Check Etappe 6, R2/R6) */
export type OeffentlicheLage = {
  sp: OeffentlicheStartphase | null;
  /** KI-Anfragen gehen an Anthropic in den USA (Admin → Rechtliches → KI-Region) */
  kiUsa: boolean;
  /** Eltern-Zustimmung unter 14 gilt für alle (Schalter „eltern_zustimmung“ auf „fertig“ – „tester“ gilt nicht für alle) */
  unter14: boolean;
  demo: boolean;
};

export async function oeffentlicheLage(): Promise<OeffentlicheLage> {
  const [sp, ki, stufe, demo] = await Promise.all([startphaseOeffentlich(), kiAnbieterLesen(), schalterStufe("eltern_zustimmung"), demoAn()]);
  return { sp, kiUsa: ki.usa, unter14: stufe === "fertig", demo };
}

/** Hinweis für unter 14 (R6), wo „alles drin, auch Plus“ steht */
export const UNTER14_TEXT = "Unter 14? Die KI-Funktionen schalten wir frei, sobald deine Eltern per Mail zugestimmt haben. Alles andere geht sofort.";
/** Hinweis zum Gratis-Zeitraum (R5) */
export const KEIN_ABO = "Es startet kein Abo.";

/** Dieselben Hinweise in jeder Sprache (lib/sprache.ts) */
export const HINWEISE: Sprachdatei<{ unter14: string; keinAbo: string }> = {
  de: { unter14: UNTER14_TEXT, keinAbo: KEIN_ABO },
  en: {
    unter14: "Under 14? We unlock the AI features as soon as your parents have agreed by email. Everything else works right away.",
    keinAbo: "No subscription starts.",
  },
};
