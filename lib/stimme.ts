import "server-only";
/**
 * Sprachausgabe für Podcasts über ElevenLabs (https://elevenlabs.io).
 * Key und Einstellungen stehen im Admin-Panel (Admin → KI → Podcasts), der Key verschlüsselt in der Datenbank.
 * An ElevenLabs geht nur das Gesprächs-Skript aus dem Lernstoff – keine Namen oder Daten von Schüler:innen.
 */
import { lesen, schreiben } from "@/lib/einstellungen";
import { NutzerFehler } from "@/lib/fehler";
import { entschluesseln, verschluesseln } from "@/lib/geheim";

/** Nur für Tests: ElevenLabs-Adresse umbiegen (wie ANTHROPIC_BASE_URL beim KI-Tutor). Im Betrieb nie gesetzt. */
const BASIS = (process.env.ELEVENLABS_BASE_URL || "https://api.elevenlabs.io").replace(/\/+$/, "");

export const STIMM_MODELLE = [
  { id: "eleven_multilingual_v2", name: "Multilingual v2 – beste Qualität" },
  { id: "eleven_turbo_v2_5", name: "Turbo v2.5 – schneller, günstiger" },
  { id: "eleven_flash_v2_5", name: "Flash v2.5 – am günstigsten" },
] as const;

export type StimmEinstellungen = {
  aktiv: boolean;
  keyVorhanden: boolean;
  modell: string;
  /** Stimme A: erklärt (Lehrerin) */
  stimmeA: string;
  stimmeAName: string;
  /** Stimme B: fragt nach (Schüler) */
  stimmeB: string;
  stimmeBName: string;
  /** Preis pro 1000 Zeichen in US-$ (für Budget und Kosten-Übersicht; laut eigenem ElevenLabs-Tarif) */
  preisProTausend: number;
};

const S = { key: "tts_api_key", konfig: "tts_konfig" };

let cache: { zeit: number; e: StimmEinstellungen; key: string } | null = null;

async function laden() {
  if (cache && Date.now() - cache.zeit < 30_000) return cache;
  const [kRoh, cRoh] = await Promise.all([lesen(S.key), lesen(S.konfig)]);
  let c: Partial<StimmEinstellungen> = {};
  try {
    c = cRoh ? (JSON.parse(cRoh) as Partial<StimmEinstellungen>) : {};
  } catch {}
  const key = entschluesseln(kRoh) ?? "";
  const e: StimmEinstellungen = {
    aktiv: c.aktiv ?? false,
    keyVorhanden: Boolean(key),
    modell: STIMM_MODELLE.some((m) => m.id === c.modell) ? c.modell! : STIMM_MODELLE[0].id,
    stimmeA: c.stimmeA ?? "",
    stimmeAName: c.stimmeAName ?? "",
    stimmeB: c.stimmeB ?? "",
    stimmeBName: c.stimmeBName ?? "",
    preisProTausend: typeof c.preisProTausend === "number" ? c.preisProTausend : 0.2,
  };
  cache = { zeit: Date.now(), e, key };
  return cache;
}

export async function stimmEinstellungenLesen() {
  return (await laden()).e;
}

/** Sind Podcasts benutzbar? (an, Key da, zwei Stimmen gewählt) */
export async function podcastsBereit() {
  const e = await stimmEinstellungenLesen();
  return e.aktiv && e.keyVorhanden && Boolean(e.stimmeA) && Boolean(e.stimmeB);
}

export async function stimmEinstellungenSpeichern(e: Omit<StimmEinstellungen, "keyVorhanden">, neuerKey: string | null) {
  await schreiben(S.konfig, JSON.stringify(e));
  if (neuerKey !== null) await schreiben(S.key, neuerKey ? verschluesseln(neuerKey) : "");
  cache = null;
}

async function key() {
  const k = (await laden()).key;
  if (!k) throw new Error("Kein ElevenLabs-Key eingetragen");
  return k;
}

export type Stimme = { id: string; name: string; info: string };

/** Stimmen des ElevenLabs-Kontos (für die Auswahl im Admin). Mit `probeKey` vor dem Speichern testen. */
export async function stimmenLaden(probeKey?: string): Promise<Stimme[]> {
  const r = await fetch(`${BASIS}/v1/voices`, { headers: { "xi-api-key": probeKey || (await key()) }, cache: "no-store", signal: AbortSignal.timeout(20_000) });
  if (r.status === 401) throw new Error("Der ElevenLabs-Key stimmt nicht.");
  if (!r.ok) throw new Error(`ElevenLabs antwortet mit ${r.status}.`);
  const j = (await r.json()) as { voices?: { voice_id?: string; name?: string; labels?: Record<string, string>; category?: string }[] };
  return (j.voices ?? [])
    .filter((v) => typeof v.voice_id === "string" && /^[A-Za-z0-9]{8,64}$/.test(v.voice_id))
    .map((v) => ({
      id: v.voice_id!,
      name: String(v.name ?? v.voice_id).slice(0, 80),
      info: [v.labels?.gender, v.labels?.accent, v.labels?.age, v.category].filter(Boolean).join(", ").slice(0, 120),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "de"));
}

/**
 * Ein Stück Text sprechen lassen → MP3 (44,1 kHz, 128 kbit/s, gleichbleibende Bitrate: Dauer = Bytes · 8 / 128000).
 * vorher/nachher helfen ElevenLabs, die Betonung über mehrere Stücke gleich zu halten.
 */
export async function sprechen(text: string, stimme: string, vorher = "", nachher = ""): Promise<Buffer> {
  const e = await stimmEinstellungenLesen();
  if (!/^[A-Za-z0-9]{8,64}$/.test(stimme)) throw new Error("Ungültige Stimme");
  const body: Record<string, unknown> = {
    text,
    model_id: e.modell,
    previous_text: vorher.slice(-300) || undefined,
    next_text: nachher.slice(0, 300) || undefined,
    voice_settings: { stability: 0.5, similarity_boost: 0.75 },
  };
  // Sprache festlegen geht nur bei den v2.5-Modellen
  if (e.modell.endsWith("_v2_5")) body.language_code = "de";
  for (let versuch = 0; ; versuch++) {
    const r = await fetch(`${BASIS}/v1/text-to-speech/${stimme}?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": await key(), "content-type": "application/json", accept: "audio/mpeg" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90_000),
    });
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    // überlastet: kurz warten und nochmal (höchstens 3×)
    if ((r.status === 429 || r.status >= 500) && versuch < 3) {
      await new Promise((ok) => setTimeout(ok, 1500 * (versuch + 1)));
      continue;
    }
    // Grund an Lehrkraft/Admin weitergeben (kein Geheimnis darin)
    if (r.status === 401) throw new NutzerFehler("Der ElevenLabs-Key stimmt nicht (Admin → KI → Podcasts).");
    if (r.status === 404) throw new NutzerFehler("Eine eingestellte Stimme gibt es im ElevenLabs-Konto nicht mehr (Admin → KI → Podcasts).");
    if (r.status === 402) throw new NutzerFehler("Das ElevenLabs-Guthaben ist aufgebraucht.");
    throw new NutzerFehler(`ElevenLabs antwortet mit ${r.status}. Bitte später nochmal versuchen.`);
  }
}

/** Sekunden eines MP3 mit 128 kbit/s */
export function mp3Dauer(bytes: number) {
  return (bytes * 8) / 128_000;
}
