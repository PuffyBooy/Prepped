import "server-only";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { kiNutzung, material, user } from "@/lib/db/schema";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { istVoruebergehend, jobEinreihen, VoruebergehenderFehler, type JobKontext } from "@/lib/jobs";
import { materialPfad } from "@/lib/material";
import { materialEinstellungenLesen } from "@/lib/material-einstellungen";
import { protokollieren } from "@/lib/protokoll";
import { elevenZugang } from "@/lib/stimme";
import { tutorEinstellungenLesen } from "@/lib/tutor";
import { verbrauchDiesenMonat } from "@/lib/ki-bau";
import { abschnitteLesen, zeitText } from "@/lib/zeitmarken";
export { transkriptStand, type TranskriptStatus } from "@/lib/zeitmarken";

/**
 * Videos transkribieren (ElevenLabs Speech-to-Text): Tonspur mit ffmpeg herauslösen und stark komprimieren (Mono,
 * 16 kHz, Opus 24 kbit/s – eine Stunde ≈ 11 MB), an ElevenLabs schicken, aus den Wörtern mit Zeitmarken Abschnitte
 * von 20–60 Sekunden bauen: „[12:34] Jetzt rechnen wir das Integral …“. Läuft im Hintergrund, eins nach dem anderen.
 * An ElevenLabs geht nur die Tonspur – sonst nichts (kein Name, kein Titel).
 */

const ausfuehren = promisify(execFile);

export const TRANSKRIPT_MAX_ZEICHEN = 400_000;
/** Kann gerade automatisch transkribiert werden? (an und ElevenLabs-Key da) */
export async function transkriptBereit() {
  const [e, z] = await Promise.all([materialEinstellungenLesen(), elevenZugang()]);
  return e.transkript && Boolean(z.key);
}

/* ------------------------------ Warteschlange ------------------------------ */

/** Video vormerken (Status „wartet“ – sofort in der Liste sichtbar) */
export async function transkriptVormerken(id: number) {
  await db.update(material).set({ transkriptStatus: "wartet", transkriptFehler: null, transkriptAm: new Date() }).where(eq(material.id, id));
}

/** In die Warteschlange (lib/jobs.ts): läuft im Hintergrund, eins nach dem anderen, übersteht Neustarts */
export async function transkriptAusfuehren(id: number) {
  await jobEinreihen("transkript", { id }, { schluessel: `transkript:${id}` });
}

/* ------------------------------ Ablauf ------------------------------ */

type Wort = { text?: string; start?: number | null; end?: number | null; type?: string };

export async function transkribieren(id: number, k?: JobKontext) {
  const [m] = await db.select().from(material).where(eq(material.id, id));
  if (!m || m.art !== "video" || !m.datei) return;
  await db.update(material).set({ transkriptStatus: "laeuft", transkriptAm: new Date() }).where(eq(material.id, id));
  const ton = path.join(os.tmpdir(), `prepped-ton-${randomUUID()}.ogg`);
  try {
    const e = await materialEinstellungenLesen();
    const zugang = await elevenZugang();
    if (!zugang.key) throw new NutzerFehler("Kein ElevenLabs-Key eingetragen (Admin → KI → Podcasts).");
    const grund = await budgetGrund(m.besitzerId);
    if (grund) throw new NutzerFehler(grund);

    const quelle = materialPfad(m);
    const dauerDatei = await dauerLesen(quelle);
    await tonspurHerausloesen(quelle, ton);
    const daten = await fs.readFile(ton);

    const form = new FormData();
    form.set("model_id", e.modell);
    form.set("file", new Blob([new Uint8Array(daten)], { type: "audio/ogg" }), "ton.ogg");
    if (e.sprache !== "auto") form.set("language_code", e.sprache);
    form.set("timestamps_granularity", "word");
    form.set("tag_audio_events", "false");
    form.set("diarize", "false");
    const r = await fetch(`${zugang.basis}/v1/speech-to-text`, { method: "POST", headers: { "xi-api-key": zugang.key }, body: form, signal: AbortSignal.timeout(45 * 60_000) });
    if (!r.ok) {
      if (r.status === 401) throw new NutzerFehler("Der ElevenLabs-Key stimmt nicht (Admin → KI → Podcasts).");
      if (r.status === 402) throw new NutzerFehler("Das ElevenLabs-Guthaben ist aufgebraucht.");
      if (r.status === 400 || r.status === 422) throw new NutzerFehler("ElevenLabs konnte den Ton nicht verarbeiten.");
      if (r.status === 429 || r.status >= 500) throw new VoruebergehenderFehler(`ElevenLabs antwortet mit ${r.status}. Bitte später nochmal versuchen.`);
      throw new NutzerFehler(`ElevenLabs antwortet mit ${r.status}. Bitte später nochmal versuchen.`);
    }
    const j = (await r.json()) as { text?: string; words?: Wort[]; audio_duration_secs?: number };
    const text = transkriptAusWorten(j.words ?? [], j.text ?? "");
    if (!text) throw new NutzerFehler("Im Video wurde nichts gesprochen (oder der Ton ist zu leise).");
    const dauer = Math.round(j.audio_duration_secs ?? dauerDatei ?? 0) || null;

    await db
      .update(material)
      .set({ transkript: text.slice(0, TRANSKRIPT_MAX_ZEICHEN), transkriptStatus: "fertig", transkriptQuelle: "auto", transkriptFehler: null, transkriptAm: new Date(), dauerSek: dauer })
      .where(eq(material.id, id));
    // Kosten: nach Länge des Tons (Sekunden stehen in eingabe_tokens)
    const sek = dauer ?? 0;
    await db.insert(kiNutzung).values({
      userId: m.besitzerId,
      zweck: "transkript",
      modell: e.modell,
      eingabeTokens: sek,
      ausgabeTokens: 0,
      kostenMikro: Math.round((sek / 3600) * e.preisProStunde * 1_000_000),
    });
    await protokollieren("info", "ki", `Video transkribiert: Material ${id} (${zeitText(sek)})`);
  } catch (err) {
    // ElevenLabs überlastet, Netz weg …: später nochmal
    if (k && !k.letzterVersuch && istVoruebergehend(err)) {
      await db.update(material).set({ transkriptStatus: "wartet" }).where(eq(material.id, id));
      throw err;
    }
    const text = err instanceof NutzerFehler || err instanceof VoruebergehenderFehler ? err.message : fehlerText(err, "transkript", "Das Transkript hat nicht geklappt. Bitte nochmal versuchen.");
    await db.update(material).set({ transkriptStatus: "fehler", transkriptFehler: text.slice(0, 500), transkriptAm: new Date() }).where(eq(material.id, id));
    await protokollieren("warnung", "ki", `Transkript fehlgeschlagen (Material ${id}): ${text}`.slice(0, 900));
  } finally {
    await fs.rm(ton, { force: true }).catch(() => {});
  }
}

/** Grund, warum das Budget der Lehrkraft nicht reicht – oder null */
async function budgetGrund(userId: string | null) {
  if (!userId) return null;
  const [u] = await db.select({ rolle: user.role }).from(user).where(eq(user.id, userId));
  if (!u || u.rolle === "admin") return null;
  const e = await tutorEinstellungenLesen();
  const budget = Math.round(e.budgetLehrkraft * 1_000_000);
  if (budget <= 0) return "Der Seitenbau mit KI ist ausgeschaltet – damit auch die Transkription.";
  if ((await verbrauchDiesenMonat(userId)) >= budget) return "Das KI-Budget für diesen Monat ist aufgebraucht. Ab dem 1. geht es wieder.";
  return null;
}

/* ------------------------------ ffmpeg ------------------------------ */

function ffmpegFehler(e: unknown): never {
  const roh = e as { code?: string; stderr?: string };
  if (roh?.code === "ENOENT") throw new NutzerFehler("ffmpeg fehlt auf dem Server – bitte Prepped neu bauen (scripts/deploy.sh).");
  if (/does not contain any stream|matches no streams|Output file .* does not contain/i.test(String(roh?.stderr ?? ""))) throw new NutzerFehler("Das Video hat keine Tonspur.");
  throw e;
}

async function tonspurHerausloesen(quelle: string, ziel: string) {
  const basis = ["-nostdin", "-hide_banner", "-loglevel", "error", "-y", "-i", quelle, "-vn", "-sn", "-dn", "-map", "0:a:0", "-ac", "1", "-ar", "16000"];
  try {
    await ausfuehren("ffmpeg", [...basis, "-c:a", "libopus", "-b:a", "24k", "-application", "voip", "-f", "ogg", ziel], { timeout: 60 * 60_000, maxBuffer: 1024 * 1024 });
  } catch (e) {
    ffmpegFehler(e);
  }
}

/** Länge der Datei in Sekunden (ffprobe) – oder null */
async function dauerLesen(datei: string) {
  try {
    const { stdout } = await ausfuehren("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", datei], { timeout: 60_000 });
    const s = Number.parseFloat(stdout.trim());
    return Number.isFinite(s) && s > 0 ? s : null;
  } catch {
    return null;
  }
}

/* ------------------------------ Abschnitte ------------------------------ */

/**
 * Aus den Wörtern mit Zeitmarken Abschnitte bauen: neuer Abschnitt nach mindestens 20 s an einem Satzende oder einer
 * Pause, spätestens nach 60 s. Eine Zeile je Abschnitt: „[12:34] Text“.
 */
export function transkriptAusWorten(woerter: Wort[], textOhneZeit = ""): string {
  const abschnitte: { sek: number; text: string }[] = [];
  let akt: { sek: number; text: string } | null = null;
  let letztesEnde = 0;
  for (const w of woerter) {
    if (w.type === "audio_event" || typeof w.text !== "string") continue;
    if (w.type !== "spacing") {
      const start = typeof w.start === "number" ? w.start : letztesEnde;
      if (!akt) akt = { sek: Math.floor(start), text: "" };
      else {
        const dauer = start - akt.sek;
        const pause = start - letztesEnde;
        const satzEnde = /[.!?…]["»«“”']?$/.test(akt.text.trim());
        if (dauer >= 60 || (dauer >= 20 && (satzEnde || pause >= 1.5))) {
          abschnitte.push(akt);
          akt = { sek: Math.floor(start), text: "" };
        }
      }
      if (typeof w.end === "number") letztesEnde = w.end;
      // zwischen zwei Wörtern ohne Leerzeichen-Eintrag (z. B. über ein Satzende hinweg) eines einfügen
      if (akt && akt.text && !/\s$/.test(akt.text)) akt.text += " ";
    }
    if (akt) akt.text += w.text;
  }
  if (akt) abschnitte.push(akt);
  const zeilen = abschnitte.map((a) => ({ sek: a.sek, text: a.text.replace(/\s+/g, " ").trim() })).filter((a) => a.text);
  if (!zeilen.length) return textOhneZeit.trim() ? `[0:00] ${textOhneZeit.replace(/\s+/g, " ").trim()}` : "";
  return zeilen.map((a) => `[${zeitText(a.sek)}] ${a.text}`).join("\n");
}

/** Von Hand eingefügtes/korrigiertes Transkript prüfen: Zeilen mit Zeitmarke bleiben; ohne Marken alles als ein Abschnitt */
export function transkriptSaeubern(roh: string): string {
  const text = roh.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, TRANSKRIPT_MAX_ZEICHEN);
  if (!text) return "";
  if (abschnitteLesen(text).length) return text;
  return `[0:00] ${text.replace(/\s+/g, " ")}`;
}

/* ------------------------------ Kosten ------------------------------ */

export async function transkriptKostenMonat() {
  const [z] = await db
    .select({ kosten: sql<string>`coalesce(sum(${kiNutzung.kostenMikro}), 0)::text`, videos: sql<number>`count(*)::int`, sek: sql<number>`coalesce(sum(${kiNutzung.eingabeTokens}), 0)::int` })
    .from(kiNutzung)
    .where(and(eq(kiNutzung.zweck, "transkript"), gte(kiNutzung.erstelltAm, sql`date_trunc('month', now() at time zone 'Europe/Vienna') at time zone 'Europe/Vienna'`)));
  return { kosten: Number(z?.kosten ?? 0), videos: z?.videos ?? 0, minuten: Math.round((z?.sek ?? 0) / 60) };
}
