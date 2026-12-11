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

/**
 * Modelle von ElevenLabs. Eleven v4/v3 können Dialoge in einem Stück sprechen (natürliche Übergänge zwischen den
 * Stimmen, Audio-Tags wie [lacht]) – damit klingt der Podcast wie ein echtes Gespräch.
 */
export const STIMM_MODELLE = [
  { id: "eleven_v4", name: "Eleven v4 – am natürlichsten (empfohlen)", dialog: true },
  { id: "eleven_v3", name: "Eleven v3 – sehr ausdrucksstark", dialog: true },
  { id: "eleven_multilingual_v2", name: "Multilingual v2 – ruhig und stabil", dialog: false },
  { id: "eleven_flash_v2_5", name: "Flash v2.5 – am günstigsten", dialog: false },
  { id: "eleven_turbo_v2_5", name: "Turbo v2.5 (veraltet)", dialog: false },
] as const;

/** Spricht das Modell Dialoge am Stück (Text to Dialogue) und versteht Audio-Tags? */
export function istDialogModell(modell: string) {
  return STIMM_MODELLE.some((m) => m.id === modell && m.dialog);
}

/** „Ausdruck“ = Stability bei ElevenLabs: niedriger = lebendiger, höher = gleichmäßiger */
export const AUSDRUCK = {
  lebendig: { name: "Lebendig – viel Betonung", stability: 0.3 },
  natuerlich: { name: "Natürlich (empfohlen)", stability: 0.5 },
  ruhig: { name: "Ruhig – gleichmäßig", stability: 0.75 },
} as const;
export type Ausdruck = keyof typeof AUSDRUCK;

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
  ausdruck: Ausdruck;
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
    // neu eingerichtet: Eleven v4; gespeicherte Wahl bleibt
    modell: STIMM_MODELLE.some((m) => m.id === c.modell) ? c.modell! : STIMM_MODELLE[0].id,
    stimmeA: c.stimmeA ?? "",
    stimmeAName: c.stimmeAName ?? "",
    stimmeB: c.stimmeB ?? "",
    stimmeBName: c.stimmeBName ?? "",
    preisProTausend: typeof c.preisProTausend === "number" ? c.preisProTausend : 0.2,
    ausdruck: c.ausdruck && c.ausdruck in AUSDRUCK ? c.ausdruck : "natuerlich",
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

/** ElevenLabs-Zugang für andere Dienste (Transkription, lib/transkript.ts): Adresse und Key ("" = keiner) */
export async function elevenZugang() {
  return { basis: BASIS, key: (await laden()).key };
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
 * Ein Stück Text sprechen lassen → MP3 (44,1 kHz, 128 kbit/s). Vor dem Aneinanderhängen mit lib/mp3.ts säubern.
 * vorher/nachher helfen ElevenLabs, die Betonung über mehrere Stücke gleich zu halten.
 */
export async function sprechen(
  text: string,
  stimme: string,
  vorher = "",
  nachher = "",
  ueber?: Partial<Pick<StimmEinstellungen, "modell" | "ausdruck">> & { sprache?: "de" | "en" },
): Promise<Buffer> {
  const e = { ...(await stimmEinstellungenLesen()), ...ueber };
  if (!/^[A-Za-z0-9]{8,64}$/.test(stimme)) throw new Error("Ungültige Stimme");
  const dialogModell = istDialogModell(e.modell);
  const body: Record<string, unknown> = {
    text,
    model_id: e.modell,
    voice_settings: { stability: AUSDRUCK[e.ausdruck].stability, similarity_boost: 0.75, ...(dialogModell ? {} : { use_speaker_boost: true }) },
  };
  // Zusammenhang über mehrere Stücke: bei den älteren Modellen per Text davor/danach
  if (!dialogModell) {
    body.previous_text = vorher.slice(-300) || undefined;
    body.next_text = nachher.slice(0, 300) || undefined;
  }
  // Sprache festlegen geht nur bei den v2.5-Modellen (v3/v4 erkennen die Sprache selbst); Englisch für Podcasts im Fach Englisch
  if (e.modell.endsWith("_v2_5")) body.language_code = ueber?.sprache ?? "de";
  const r = await anfrage(`${BASIS}/v1/text-to-speech/${stimme}?output_format=mp3_44100_128`, body, "audio/mpeg");
  return Buffer.from(await r.arrayBuffer());
}

/** POST an ElevenLabs mit Wiederholung bei Überlastung; Fehler mit verständlichem Grund */
async function anfrage(url: string, body: unknown, accept: string) {
  for (let versuch = 0; ; versuch++) {
    const r = await fetch(url, {
      method: "POST",
      headers: { "xi-api-key": await key(), "content-type": "application/json", accept },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(120_000),
    });
    if (r.ok) return r;
    // überlastet: kurz warten und nochmal (höchstens 3×)
    if ((r.status === 429 || r.status >= 500) && versuch < 3) {
      await new Promise((ok) => setTimeout(ok, 1500 * (versuch + 1)));
      continue;
    }
    // Grund an Lehrkraft/Admin weitergeben (kein Geheimnis darin)
    if (r.status === 401) throw new NutzerFehler("Der ElevenLabs-Key stimmt nicht (Admin → KI → Podcasts).");
    if (r.status === 404) throw new NutzerFehler("Eine eingestellte Stimme gibt es im ElevenLabs-Konto nicht mehr (Admin → KI → Podcasts).");
    if (r.status === 402) throw new NutzerFehler("Das ElevenLabs-Guthaben ist aufgebraucht.");
    if (r.status === 400 || r.status === 422) throw new NutzerFehler("ElevenLabs konnte den Text nicht verarbeiten – vielleicht kann das gewählte Modell das nicht (Admin → KI → Podcasts).");
    throw new NutzerFehler(`ElevenLabs antwortet mit ${r.status}. Bitte später nochmal versuchen.`);
  }
}

/** Höchstens so viele Zeichen pro Dialog-Anfrage (ElevenLabs empfiehlt ≤ 2000) */
export const DIALOG_MAX_ZEICHEN = 1900;

/**
 * Ein Stück Gespräch in einem Rutsch sprechen (Text to Dialogue, Eleven v4/v3): natürliche Übergänge zwischen den
 * Stimmen. Liefert das MP3 und für jede Zeile die Startzeit; `vorher` = request-ids der vorigen Stücke (Zusammenhang).
 */
export async function dialogSprechen(
  zeilen: { text: string; stimme: string }[],
  vorher: string[] = [],
  ueber?: Partial<Pick<StimmEinstellungen, "modell" | "ausdruck">>,
): Promise<{ mp3: Buffer; starts: (number | null)[]; requestId: string | null }> {
  const e = { ...(await stimmEinstellungenLesen()), ...ueber };
  if (zeilen.some((z) => !/^[A-Za-z0-9]{8,64}$/.test(z.stimme))) throw new Error("Ungültige Stimme");
  const r = await anfrage(
    `${BASIS}/v1/text-to-dialogue/with-timestamps?output_format=mp3_44100_128`,
    {
      inputs: zeilen.map((z) => ({ text: z.text, voice_id: z.stimme })),
      model_id: e.modell,
      settings: { stability: AUSDRUCK[e.ausdruck].stability },
      ...(vorher.length ? { previous_request_ids: vorher.slice(-3) } : {}),
    },
    "application/json",
  );
  const j = (await r.json()) as { audio_base64?: string; voice_segments?: { start_time_seconds?: number; dialogue_input_index?: number }[] };
  if (!j.audio_base64) throw new NutzerFehler("ElevenLabs hat keinen Ton geliefert. Bitte nochmal versuchen.");
  const starts: (number | null)[] = zeilen.map(() => null);
  for (const seg of j.voice_segments ?? []) {
    const i = seg.dialogue_input_index;
    if (typeof i === "number" && i >= 0 && i < starts.length && typeof seg.start_time_seconds === "number" && starts[i] === null) starts[i] = seg.start_time_seconds;
  }
  return { mp3: Buffer.from(j.audio_base64, "base64"), starts, requestId: r.headers.get("request-id") };
}
