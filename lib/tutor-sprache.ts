import "server-only";
import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { kiNutzung } from "@/lib/db/schema";
import { NutzerFehler } from "@/lib/fehler";
import { materialEinstellungenLesen } from "@/lib/material-einstellungen";
import { elevenZugang } from "@/lib/stimme";
import { kiKostenMelden } from "@/lib/nutzung-server";
import type { AktuellerNutzer } from "@/lib/session";
import { tutorEinstellungenLesen } from "@/lib/tutor";

/**
 * Spracheingabe im Tutor (🎙 und „Mündlich prüfen“ mit Stimme): Die Aufnahme aus dem Browser geht an ElevenLabs
 * Speech-to-Text und kommt als Text zurück. Prepped speichert die Aufnahme nirgends – sie liegt nur während der
 * Anfrage im Arbeitsspeicher. An ElevenLabs geht nur der Ton (kein Name, kein Benutzername).
 */

/** Größte Aufnahme in Bytes: 90 s sind mit Opus ca. 0,4–0,7 MB, mit AAC (Safari) ca. 1,5 MB */
export const SPRACHE_MAX_BYTES = 3 * 1024 * 1024;
/** So viele Aufnahmen pro Person und Tag (Schutz vor Kosten; normale Nutzung bleibt weit darunter) */
export const SPRACHE_PRO_TAG = 80;

/** Ist die Spracheingabe im Tutor benutzbar? (KI an, Admin hat sie nicht ausgeschaltet, ElevenLabs-Key da) */
export async function tutorSpracheBereit() {
  const [e, z] = await Promise.all([tutorEinstellungenLesen(), elevenZugang()]);
  return e.apiKeyVorhanden && e.spracheingabe && Boolean(z.key);
}

/** Welches Tonformat steckt in den Bytes? (WebM/Matroska, Ogg, MP4) – oder null */
export function tonFormat(b: Uint8Array): { typ: string; endung: string } | null {
  if (b.length < 12) return null;
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { typ: "audio/webm", endung: "webm" };
  if (b[0] === 0x4f && b[1] === 0x67 && b[2] === 0x67 && b[3] === 0x53) return { typ: "audio/ogg", endung: "ogg" };
  if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) return { typ: "audio/mp4", endung: "m4a" };
  return null;
}

/** Aufnahmen dieser Person heute (Wiener Zeit) */
export async function aufnahmenHeute(userId: string) {
  const [z] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(kiNutzung)
    .where(and(eq(kiNutzung.userId, userId), eq(kiNutzung.zweck, "tutor_sprache"), gte(kiNutzung.erstelltAm, sql`date_trunc('day', now() at time zone 'Europe/Vienna') at time zone 'Europe/Vienna'`)));
  return z?.n ?? 0;
}

/** Ton → Text (Deutsch). Kosten nach Länge des Tons (Sekunden in eingabe_tokens, wie beim Video-Transkript). */
export async function spracheAbschreiben(ich: Pick<AktuellerNutzer, "id" | "rolle" | "demo" | "ansichtVon">, daten: Uint8Array): Promise<string> {
  const userId = ich.id;
  const format = tonFormat(daten);
  if (!format) throw new NutzerFehler("Diese Aufnahme kann ich nicht lesen. Bitte nochmal versuchen.");
  const [e, zugang] = await Promise.all([materialEinstellungenLesen(), elevenZugang()]);
  if (!zugang.key) throw new NutzerFehler("Die Spracheingabe ist gerade nicht eingerichtet.");
  const form = new FormData();
  form.set("model_id", e.modell);
  form.set("file", new Blob([new Uint8Array(daten)], { type: format.typ }), `aufnahme.${format.endung}`);
  form.set("language_code", "deu");
  form.set("timestamps_granularity", "none");
  form.set("tag_audio_events", "false");
  form.set("diarize", "false");
  let r: Response;
  try {
    r = await fetch(`${zugang.basis}/v1/speech-to-text`, { method: "POST", headers: { "xi-api-key": zugang.key }, body: form, signal: AbortSignal.timeout(60_000) });
  } catch {
    throw new NutzerFehler("Das Abschreiben hat zu lange gedauert. Bitte nochmal versuchen oder tippen.");
  }
  if (!r.ok) {
    console.error(`[tutor-sprache] ElevenLabs antwortet mit ${r.status}`);
    if (r.status === 400 || r.status === 422) throw new NutzerFehler("Diese Aufnahme konnte nicht abgeschrieben werden. Bitte nochmal versuchen.");
    if (r.status === 429 || r.status >= 500) throw new NutzerFehler("Die Spracheingabe ist gerade überlastet. Bitte gleich nochmal – oder tippen.");
    throw new NutzerFehler("Die Spracheingabe geht gerade nicht. Bitte tippe deine Antwort.");
  }
  const j = (await r.json().catch(() => ({}))) as { text?: string; audio_duration_secs?: number };
  const sek = Math.max(1, Math.round(typeof j.audio_duration_secs === "number" ? j.audio_duration_secs : 0));
  const mikro = Math.round((sek / 3600) * e.preisProStunde * 1_000_000);
  await db
    .insert(kiNutzung)
    .values({ userId, zweck: "tutor_sprache", modell: e.modell, eingabeTokens: sek, ausgabeTokens: 0, kostenMikro: mikro })
    .catch((err) => console.error("[tutor-sprache] Kosten nicht gespeichert:", err));
  void kiKostenMelden(ich, "tutor_sprache", mikro);
  // Geräusch-Markierungen wie „(Lachen)“ oder „[Musik]“ weglassen
  return String(j.text ?? "")
    .replace(/\[[^\]]{0,40}\]|\([A-Za-zÄÖÜäöüß]+\)/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2000);
}
