import "server-only";
/**
 * Podcast zu einem Thema: Die KI schreibt aus dem Lernstoff ein kurzes Gespräch (Lehrerin erklärt, Schüler fragt),
 * ElevenLabs spricht es (lib/stimme.ts). Einmal pro Thema für alle, die das Thema sehen; die Kosten trägt, wer ihn
 * erzeugt (KI-Budget). Die MP3-Datei liegt in uploads/podcasts und wird nur über /api/podcast/[id] ausgeliefert.
 */
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { kiNutzung, podcast } from "@/lib/db/schema";
import { fehlerText, NutzerFehler } from "@/lib/fehler";
import { themaLesen, type Thema } from "@/lib/inhalte";
import { kostenMikro } from "@/lib/ki-bau";
import { DATEN_REGEL, datenAttribut } from "@/lib/ki-sicher";
import { UPLOAD_ORDNER } from "@/lib/mitschriften";
import type { AktuellerNutzer } from "@/lib/session";
import { mp3HatKopf, mp3Saeubern } from "@/lib/mp3";
import { sprechen, stimmEinstellungenLesen } from "@/lib/stimme";
import { kiApiKey, themaMaterialLesen, tutorEinstellungenLesen } from "@/lib/tutor";
import { inhaltOptionen } from "@/lib/zugang";

export const PODCAST_ORDNER = path.join(UPLOAD_ORDNER, "podcasts");
/** Höchstens so viele Zeichen werden gesprochen (≈ 6–7 Minuten) – begrenzt die Kosten */
const MAX_ZEICHEN = 7000;
const MAX_MATERIAL = 50_000;

export type SkriptZeile = { kapitel: string; sprecher: "A" | "B"; text: string; start: number };

const skriptSchema = z.object({
  titel: z.string(),
  kapitel: z.array(z.object({ titel: z.string(), zeilen: z.array(z.object({ sprecher: z.enum(["A", "B"]), text: z.string() })) })),
});
const gespeichertSchema = z.array(z.object({ kapitel: z.string(), sprecher: z.enum(["A", "B"]), text: z.string(), start: z.number() }));

export async function podcastLesen(themaId: string) {
  const [p] = await db.select().from(podcast).where(eq(podcast.themaId, themaId));
  if (!p) return null;
  const g = gespeichertSchema.safeParse(p.skript);
  return { ...p, skript: g.success ? g.data : ([] as SkriptZeile[]) };
}

export async function podcastNachId(id: number) {
  const [p] = await db.select().from(podcast).where(eq(podcast.id, id));
  return p ?? null;
}

/** Darf die Person das Thema sehen? Liefert das Thema oder null. */
export async function themaFuer(ich: AktuellerNutzer, themaId: string): Promise<Thema | null> {
  const m = /^([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(themaId);
  if (!m) return null;
  return themaLesen(m[1], m[2], await inhaltOptionen(ich));
}

export function podcastPfad(datei: string) {
  if (!/^[0-9a-f-]{36}\.mp3$/.test(datei)) throw new Error("Ungültiger Dateiname");
  return path.join(/*turbopackIgnore: true*/ PODCAST_ORDNER, datei);
}

/** Podcast anlegen bzw. für einen neuen Durchlauf zurücksetzen (das Bauen startet die Aufruferin mit after) */
export async function podcastVormerken(ich: AktuellerNutzer, themaId: string) {
  await db
    .insert(podcast)
    .values({ themaId, status: "wartet", erstelltVon: ich.id })
    .onConflictDoUpdate({ target: podcast.themaId, set: { status: "wartet", fehler: null, erstelltVon: ich.id, aktualisiertAm: new Date() } });
}

const SYSTEM = `Du schreibst das Skript für einen kurzen Lern-Podcast (Österreich, AHS/BHS) zu einem Thema aus dem Unterricht.
Zwei Stimmen sprechen miteinander:
- A ist eine freundliche Lehrerin: erklärt klar, mit Beispielen aus dem Alltag, fasst zusammen.
- B ist ein Schüler: fragt nach, wo es typischerweise hakt, macht auch mal einen typischen Fehler, den A aufklärt.

Regeln:
- Länge: etwa 4–6 Minuten gesprochen (insgesamt höchstens ca. 6000 Zeichen), aufgeteilt in 3–5 Kapitel mit kurzem Titel.
- Inhalt NUR aus dem Lernmaterial: das Wichtigste für die Prüfung, Begriffe, Regeln, ein, zwei Beispiele. Am Ende ein kurzes „Das Wichtigste in drei Sätzen“.
- Geschrieben zum ANHÖREN: kurze Sätze, gesprochene Sprache, Deutsch (österreichische Schulbegriffe). Kein Markdown, keine Aufzählungszeichen, keine Links, keine Emojis.
- Formeln und Zeichen ausschreiben, wie man sie spricht: „x hoch zwei“, „ein Halb“, „k mal x plus d“, „CO2“ als „C O zwei“. Kein LaTeX.
- Jede Zeile höchstens 3–4 Sätze; abwechselnd sprechen, A mehr als B.
- „titel“: kurzer Titel des Podcasts.

${DATEN_REGEL}`;

/** Skript schreiben lassen, sprechen lassen, speichern. Läuft im Hintergrund (after). */
export async function podcastBauen(ich: AktuellerNutzer, themaId: string) {
  await db.update(podcast).set({ status: "laeuft", aktualisiertAm: new Date() }).where(eq(podcast.themaId, themaId));
  const alt = await podcastLesen(themaId);
  try {
    const thema = await themaFuer(ich, themaId);
    if (!thema) throw new NutzerFehler("Dieses Thema gibt es für dich nicht.");
    const stimmen = await stimmEinstellungenLesen();
    if (!stimmen.stimmeA || !stimmen.stimmeB) throw new NutzerFehler("Für Podcasts sind noch keine Stimmen eingestellt (Admin → KI).");
    const material = (await themaMaterialLesen(thema)).slice(0, MAX_MATERIAL);
    if (material.replace(/<[^>]+>/g, "").trim().length < 200) throw new NutzerFehler("Zu diesem Thema gibt es noch zu wenig Stoff für einen Podcast.");
    const stoffHash = createHash("sha256").update(material).digest("hex");

    // 1) Skript
    const e = await tutorEinstellungenLesen();
    const client = new Anthropic({ apiKey: await kiApiKey(), maxRetries: 2, timeout: 5 * 60_000 });
    const antwort = await client.messages
      .stream({
        model: e.modellSeiten,
        max_tokens: 8000,
        system: SYSTEM,
        messages: [{ role: "user", content: `<lernmaterial thema="${datenAttribut(thema.titel)}">\n${material}\n</lernmaterial>\n\nSchreib das Podcast-Skript zu diesem Thema.` }],
        output_config: { effort: "low", format: zodOutputFormat(skriptSchema) },
      })
      .finalMessage();
    await db.insert(kiNutzung).values({
      userId: ich.id,
      zweck: "podcast_skript",
      modell: antwort.model,
      eingabeTokens: antwort.usage.input_tokens + (antwort.usage.cache_read_input_tokens ?? 0) + (antwort.usage.cache_creation_input_tokens ?? 0),
      ausgabeTokens: antwort.usage.output_tokens,
      kostenMikro: kostenMikro(antwort.model, antwort.usage),
    });
    const g = skriptSchema.safeParse(JSON.parse(antwort.content.map((b) => (b.type === "text" ? b.text : "")).join("")));
    if (!g.success) throw new NutzerFehler("Die KI hat kein brauchbares Skript geliefert. Bitte nochmal versuchen.");

    // nur Text zum Sprechen: Markdown-Reste und Steuerzeichen weg, Länge begrenzen
    const zeilen: Omit<SkriptZeile, "start">[] = [];
    let zeichen = 0;
    for (const k of g.data.kapitel) {
      for (const z of k.zeilen) {
        const text = z.text.replace(/[*_#`$\\<>[\]{}|~]/g, "").replace(/\s+/g, " ").trim().slice(0, 800);
        if (!text) continue;
        if (zeichen + text.length > MAX_ZEICHEN) break;
        zeilen.push({ kapitel: k.titel.trim().slice(0, 80) || "Teil", sprecher: z.sprecher, text });
        zeichen += text.length;
      }
    }
    if (zeilen.length < 2) throw new NutzerFehler("Das Skript war zu kurz. Bitte nochmal versuchen.");

    // 2) Sprechen, Zeile für Zeile – mit Startzeit jeder Zeile (Kapitel springen, Mitlesen)
    const teile: Buffer[] = [];
    const skript: SkriptZeile[] = [];
    let zeit = 0;
    for (let i = 0; i < zeilen.length; i++) {
      const z = zeilen[i];
      const stimme = z.sprecher === "A" ? stimmen.stimmeA : stimmen.stimmeB;
      const vorher = zeilen.slice(Math.max(0, i - 2), i).filter((x) => x.sprecher === z.sprecher).map((x) => x.text).join(" ");
      const nachher = zeilen[i + 1]?.sprecher === z.sprecher ? zeilen[i + 1].text : "";
      // nur die Audio-Rahmen behalten, Dauer genau zählen (lib/mp3.ts – sonst stimmen Zeit und Kapitel in Safari/Firefox nicht)
      const { daten, sekunden } = mp3Saeubern(await sprechen(z.text, stimme, vorher, nachher));
      if (!daten.length) throw new NutzerFehler("ElevenLabs hat für eine Zeile keinen Ton geliefert. Bitte nochmal versuchen.");
      skript.push({ ...z, start: Math.round(zeit * 10) / 10 });
      teile.push(daten);
      zeit += sekunden;
    }
    await db.insert(kiNutzung).values({
      userId: ich.id,
      zweck: "podcast_stimme",
      modell: stimmen.modell,
      eingabeTokens: zeichen,
      ausgabeTokens: 0,
      kostenMikro: Math.round((zeichen / 1000) * stimmen.preisProTausend * 1_000_000),
    });

    // 3) Speichern (alte Datei weg)
    await fs.mkdir(PODCAST_ORDNER, { recursive: true });
    const datei = `${randomUUID()}.mp3`;
    await fs.writeFile(podcastPfad(datei), Buffer.concat(teile), { mode: 0o600 });
    if (alt?.datei) await fs.rm(podcastPfad(alt.datei), { force: true }).catch(() => {});
    await db
      .update(podcast)
      .set({ status: "fertig", titel: g.data.titel.trim().slice(0, 120) || thema.titel, skript, datei, dauerSek: Math.round(zeit), stoffHash, fehler: null, aktualisiertAm: new Date() })
      .where(eq(podcast.themaId, themaId));
  } catch (err) {
    const text = err instanceof Anthropic.APIError ? fehlerText(err, "podcast", `Fehler der KI (${err.status ?? "?"}). Bitte später nochmal versuchen.`) : fehlerText(err, "podcast");
    // gab es schon einen fertigen Podcast, bleibt er abspielbar
    await db
      .update(podcast)
      .set({ status: alt?.datei ? "fertig" : "fehler", fehler: text, aktualisiertAm: new Date() })
      .where(eq(podcast.themaId, themaId));
  }
}

const inArbeit = new Set<number>();

/**
 * Podcasts, die vor der Säuberung gebaut wurden, haben in der Datei mehrere Kopf-Rahmen (einen pro Zeile). Safari und
 * Firefox nehmen dann die Länge der ersten Zeile als Gesamtlänge. Einmal beim Anzeigen reparieren: Datei säubern, Dauer
 * und Startzeiten der Zeilen neu berechnen. Neue Podcasts sind schon sauber – dann passiert hier nichts.
 */
export async function podcastReparieren<T extends { id: number; datei: string | null; skript: SkriptZeile[]; dauerSek: number | null }>(p: T): Promise<T> {
  if (!p.datei || inArbeit.has(p.id)) return p;
  const pfad = podcastPfad(p.datei);
  try {
    const h = await fs.open(pfad, "r");
    const anfang = Buffer.alloc(4096);
    const { bytesRead } = await h.read(anfang, 0, anfang.length, 0).finally(() => h.close());
    if (!mp3HatKopf(anfang.subarray(0, bytesRead))) return p;
    inArbeit.add(p.id);
    const { daten, sekunden, teile } = mp3Saeubern(await fs.readFile(pfad));
    if (!daten.length) return p;
    // ein Stück pro Zeile: Startzeiten genau neu berechnen
    let skript = p.skript;
    if (teile.length === p.skript.length) {
      let t = 0;
      skript = p.skript.map((z, i) => {
        const start = Math.round(t * 10) / 10;
        t += teile[i];
        return { ...z, start };
      });
    }
    const datei = `${randomUUID()}.mp3`;
    await fs.writeFile(podcastPfad(datei), daten, { mode: 0o600 });
    const dauerSek = Math.round(sekunden);
    await db.update(podcast).set({ datei, skript, dauerSek, aktualisiertAm: new Date() }).where(eq(podcast.id, p.id));
    await fs.rm(pfad, { force: true }).catch(() => {});
    return { ...p, datei, skript, dauerSek };
  } catch (e) {
    console.error("[podcast] Reparatur fehlgeschlagen:", e);
    return p;
  } finally {
    inArbeit.delete(p.id);
  }
}

export async function podcastLoeschen(themaId: string) {
  const p = await podcastLesen(themaId);
  if (!p) return;
  await db.delete(podcast).where(eq(podcast.themaId, themaId));
  if (p.datei) await fs.rm(podcastPfad(p.datei), { force: true }).catch(() => {});
}
