import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { kiAuftrag, material, podcast, stoffBau } from "@/lib/db/schema";
import type { JobArt, JobKontext, JobZeile } from "@/lib/jobs";
import type { AktuellerNutzer } from "@/lib/session";

/**
 * Was jede Art von Job tut (lib/jobs.ts reiht ein und arbeitet ab). Die Daten kommen aus der Datenbank (JSON),
 * deshalb hier geprüft. `ich` ist die Person, die den Auftrag gegeben hat (für Budget, Kosten und Protokoll).
 */

const zahl = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : Number.NaN);
const nutzer = (x: unknown) => {
  const n = x as AktuellerNutzer | undefined;
  if (!n || typeof n.id !== "string") throw new Error("Job ohne Person");
  return n;
};

export const JOB_ARBEIT: Record<JobArt, (d: Record<string, unknown>, k: JobKontext) => Promise<void>> = {
  verkleinern: async (d, k) => {
    const { verkleinern } = await import("@/lib/verkleinern");
    await verkleinern(String(d.datei ?? ""), k.signal);
  },
  bedeutung: async () => {
    const { bedeutungAufbauen } = await import("@/lib/bedeutung");
    await bedeutungAufbauen();
  },
  ki_seite: async (d, k) => {
    const { auftragAusfuehren } = await import("@/lib/ki-bau");
    await auftragAusfuehren(zahl(d.auftragId), nutzer(d.ich), k);
  },
  stoff_bau: async (d, k) => {
    const { bauAusfuehren } = await import("@/lib/stoff-bau");
    await bauAusfuehren(zahl(d.id), nutzer(d.ich), k);
  },
  stoff_chat: async (d, k) => {
    const { stapelKlaeren } = await import("@/lib/stoff-bau");
    await stapelKlaeren(zahl(d.id), nutzer(d.ich), k);
  },
  mitschrift_text: async (d, k) => {
    const { mitschriftAbschreiben } = await import("@/lib/mitschrift-text");
    await mitschriftAbschreiben(zahl(d.id), nutzer(d.ich), k, d);
  },
  transkript: async (d, k) => {
    const { transkribieren } = await import("@/lib/transkript");
    await transkribieren(zahl(d.id), k);
  },
  pdf_auszug: async (d, k) => {
    const { auszugErstellen } = await import("@/lib/pdf-auszug");
    await auszugErstellen(zahl(d.id), k);
  },
  podcast: async (d, k) => {
    const { podcastBauen } = await import("@/lib/podcast");
    await podcastBauen(nutzer(d.ich), String(d.themaId ?? ""), zahl(d.seiteId) || 0, k);
  },
  gleich_dazu: async (d, k) => {
    const { gleichDazuAusfuehren } = await import("@/lib/gleich-dazu");
    await gleichDazuAusfuehren(d, nutzer(d.ich), k);
  },
};

/**
 * Ein Job wurde endgültig aufgegeben (zu oft abgestürzt oder vom Admin abgebrochen):
 * den sichtbaren Stand (Material, KI-Auftrag, Podcast …) auf „Fehler“ setzen, damit nichts ewig „läuft“.
 */
export async function jobAufgegeben(j: JobZeile, text: string) {
  const d = (j.daten ?? {}) as Record<string, unknown>;
  switch (j.art) {
    case "ki_seite":
      await db.update(kiAuftrag).set({ status: "fehler", fehler: text, fertigAm: new Date() }).where(eq(kiAuftrag.id, zahl(d.auftragId)));
      break;
    case "gleich_dazu":
      await db.update(kiAuftrag).set({ status: "fehler", fehler: text, fertigAm: new Date() }).where(eq(kiAuftrag.id, zahl(d.id)));
      break;
    case "stoff_bau":
      await db.update(stoffBau).set({ status: "fehler", fehler: text, fertigAm: new Date() }).where(eq(stoffBau.id, zahl(d.id)));
      break;
    case "stoff_chat": {
      const { klaerenAufgegeben } = await import("@/lib/stoff-bau");
      await klaerenAufgegeben(zahl(d.id), text);
      break;
    }
    case "transkript":
      await db.update(material).set({ transkriptStatus: "fehler", transkriptFehler: text, transkriptAm: new Date() }).where(eq(material.id, zahl(d.id)));
      break;
    case "verkleinern": {
      const { verkleinernAufgegeben } = await import("@/lib/verkleinern");
      await verkleinernAufgegeben(String(d.datei ?? ""), text);
      break;
    }
    case "pdf_auszug":
      await db.update(material).set({ auszugStatus: "fehler", auszugFehler: text, auszugAm: new Date() }).where(eq(material.id, zahl(d.id)));
      break;
    case "podcast": {
      const { podcastLesen } = await import("@/lib/podcast");
      const p = await podcastLesen(String(d.themaId ?? ""), zahl(d.seiteId) || 0);
      if (p) await db.update(podcast).set({ status: p.datei ? "fertig" : "fehler", fehler: text, aktualisiertAm: new Date() }).where(eq(podcast.id, p.id));
      break;
    }
  }
}
