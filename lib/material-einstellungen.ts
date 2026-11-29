import "server-only";
import { lesen, schreiben } from "@/lib/einstellungen";
import type { Rolle } from "@/lib/session";

/**
 * Einstellungen für Material und Videos (Admin → Einstellungen → Material & Videos), in der Datenbank – nichts in der .env.
 * - Videos: größte erlaubte Datei
 * - Transkription: Videos beim Hochladen automatisch abschreiben lassen (ElevenLabs Speech-to-Text, Key aus Admin → KI)
 */

export const VIDEO_MB = { standard: 500, min: 50, max: 2000 } as const;
/**
 * andere Dateien (PDF, Fotos, Word …): Grenze pro Rolle – Schüler (Mitschriften, Abgaben), Lehrkräfte (Material,
 * Mitschriften); der Admin darf immer bis max. Große Dateien kommen in Teilen (lib/teil-upload.ts), nie ganz in den Speicher.
 */
export const DATEI_MB = { schueler: 50, lehrkraft: 200, min: 5, max: 500 } as const;

/** PDFs mit mehr Seiten schickt der Auszug (lib/pdf-auszug.ts) nicht an die KI – gespeichert werden sie trotzdem */
export const MAX_SEITEN = { standard: 600, min: 50, max: 5000 } as const;

/** Sprachen für die Transkription (ISO 639-3 wie bei ElevenLabs); „auto“ = selbst erkennen */
export const STT_SPRACHEN = [
  { id: "deu", name: "Deutsch" },
  { id: "eng", name: "Englisch" },
  { id: "fra", name: "Französisch" },
  { id: "spa", name: "Spanisch" },
  { id: "ita", name: "Italienisch" },
  { id: "auto", name: "Automatisch erkennen" },
] as const;

export const STT_MODELLE = [
  { id: "scribe_v3", name: "Scribe v3 (empfohlen)" },
  { id: "scribe_v2", name: "Scribe v2" },
] as const;

export type MaterialEinstellungen = {
  /** größtes Video in MB */
  videoMaxMb: number;
  /** größte andere Datei (PDF, Fotos, Word …) in MB für Schüler */
  mbSchueler: number;
  /** … und für Lehrkräfte (der Admin: immer DATEI_MB.max) */
  mbLehrkraft: number;
  /** Videos automatisch transkribieren */
  transkript: boolean;
  sprache: string;
  modell: string;
  /** Preis pro Stunde Ton in US-$ (laut ElevenLabs-Tarif; für Budget und Kosten-Übersicht) */
  preisProStunde: number;
  /** Videos nach dem Hochladen verkleinern (lib/verkleinern.ts): auf 720p, 1080p oder gar nicht */
  verkleinernVideo: "aus" | "720" | "1080";
  /** Fotos verkleinern (längste Seite höchstens 2400 Pixel, richtig gedreht, ohne Standort-Daten) */
  verkleinernBilder: boolean;
  /** PDFs verkleinern (Inhalt bleibt, nur sehr hoch aufgelöste Bilder darin auf 200 dpi) */
  verkleinernPdf: boolean;
  /** PDFs mit mehr Seiten gehen nicht an die KI (Kosten, Dauer) */
  maxSeiten: number;
};

export const VERKLEINERN_VIDEO = ["720", "1080", "aus"] as const;

const SCHLUESSEL = "material_konfig";
let cache: { zeit: number; e: MaterialEinstellungen } | null = null;

export function videoMbBegrenzen(mb: number) {
  if (!Number.isFinite(mb)) return VIDEO_MB.standard;
  return Math.min(VIDEO_MB.max, Math.max(VIDEO_MB.min, Math.round(mb)));
}

export function dateiMbBegrenzen(mb: number, standard: number) {
  if (!Number.isFinite(mb)) return standard;
  return Math.min(DATEI_MB.max, Math.max(DATEI_MB.min, Math.round(mb)));
}

export function maxSeitenBegrenzen(n: number) {
  if (!Number.isFinite(n)) return MAX_SEITEN.standard;
  return Math.min(MAX_SEITEN.max, Math.max(MAX_SEITEN.min, Math.round(n)));
}

export async function materialEinstellungenLesen(): Promise<MaterialEinstellungen> {
  // kurz zwischengespeichert: Upload-Route und Admin-Aktion haben eigene Kopien des Moduls – Änderungen gelten nach ≤ 5 s
  if (cache && Date.now() - cache.zeit < 5_000) return cache.e;
  let c: Partial<MaterialEinstellungen> = {};
  try {
    const roh = await lesen(SCHLUESSEL);
    c = roh ? (JSON.parse(roh) as Partial<MaterialEinstellungen>) : {};
  } catch {}
  const e: MaterialEinstellungen = {
    videoMaxMb: videoMbBegrenzen(typeof c.videoMaxMb === "number" ? c.videoMaxMb : VIDEO_MB.standard),
    mbSchueler: dateiMbBegrenzen(typeof c.mbSchueler === "number" ? c.mbSchueler : DATEI_MB.schueler, DATEI_MB.schueler),
    mbLehrkraft: dateiMbBegrenzen(typeof c.mbLehrkraft === "number" ? c.mbLehrkraft : DATEI_MB.lehrkraft, DATEI_MB.lehrkraft),
    transkript: c.transkript ?? true,
    sprache: STT_SPRACHEN.some((s) => s.id === c.sprache) ? c.sprache! : "deu",
    modell: STT_MODELLE.some((m) => m.id === c.modell) ? c.modell! : STT_MODELLE[0].id,
    preisProStunde: typeof c.preisProStunde === "number" && c.preisProStunde >= 0 && c.preisProStunde < 100 ? c.preisProStunde : 0.2,
    verkleinernVideo: (VERKLEINERN_VIDEO as readonly string[]).includes(c.verkleinernVideo ?? "") ? c.verkleinernVideo! : "720",
    verkleinernBilder: c.verkleinernBilder ?? true,
    verkleinernPdf: c.verkleinernPdf ?? true,
    maxSeiten: maxSeitenBegrenzen(typeof c.maxSeiten === "number" ? c.maxSeiten : MAX_SEITEN.standard),
  };
  cache = { zeit: Date.now(), e };
  return e;
}

export async function materialEinstellungenSpeichern(e: MaterialEinstellungen) {
  await schreiben(
    SCHLUESSEL,
    JSON.stringify({
      ...e,
      videoMaxMb: videoMbBegrenzen(e.videoMaxMb),
      mbSchueler: dateiMbBegrenzen(e.mbSchueler, DATEI_MB.schueler),
      mbLehrkraft: dateiMbBegrenzen(e.mbLehrkraft, DATEI_MB.lehrkraft),
      maxSeiten: maxSeitenBegrenzen(e.maxSeiten),
    }),
  );
  cache = null;
}

/** Größtes erlaubtes Video in MB */
export async function maxVideoMb() {
  return (await materialEinstellungenLesen()).videoMaxMb;
}

/** Größte andere Datei (kein Video) in MB für diese Rolle */
export async function maxDateiMb(rolle: Rolle) {
  if (rolle === "admin") return DATEI_MB.max;
  const e = await materialEinstellungenLesen();
  return rolle === "lehrkraft" ? e.mbLehrkraft : e.mbSchueler;
}

/** Grenze für nginx davor: etwas Luft über der größten erlaubten Datei */
export function nginxGrenzeMb(videoMb: number, dateiMb = 0) {
  return Math.max(videoMb, dateiMb) + 10;
}
