import "server-only";
import { createHmac, randomUUID } from "node:crypto";
import { lesen, schreiben } from "@/lib/einstellungen";

/**
 * Fehler-Sammler (Admin → Server → Überwachung): unerwartete Fehler aus Server UND Browser, dazu Leistungsdaten
 * (Ladezeiten, Web Vitals, langsame Server-Anfragen und Datenbank-Abfragen) und – nur mit Einwilligung „Statistik“ –
 * maskierte Session-Replays gehen an einen Sentry-kompatiblen Dienst (Sentry mit EU-Standort oder GlitchTip).
 *
 *  - Server: offizielles SDK (lib/sentry-server.ts, gestartet in instrumentation.ts)
 *  - Browser: SDK wird nur nachgeladen, wenn ein DSN eingetragen ist (instrumentation-client.ts → lib/sentry-browser.ts);
 *    gesendet wird über die eigene Adresse /api/fehler (Tunnel: kein fremder Server im Browser, Adblocker blockieren nicht,
 *    Sentry sieht keine IP der Nutzer). Der Tunnel säubert alles (lib/sentry-saeubern.ts).
 *  - Fällt das SDK am Server aus (DSN erst nach dem Start eingetragen), schickt fehlerMelden unten selbst.
 *
 * Datenschutz (viele Nutzer sind minderjährig): KEIN Name, keine E-Mail, keine IP, keine Abfrage-Teile der Adresse,
 * keine Eingaben. Personen nur als undurchsichtige Kennung (nutzerKennung). Ohne DSN passiert nichts.
 *
 * DSN: Umgebungsvariable SENTRY_DSN hat Vorrang (SENTRY_DSN=aus schaltet alles ab), sonst Admin → Überwachung.
 */

const SCHLUESSEL = "fehler_sammler_dsn";
const SCHLUESSEL_RATEN = "fehler_sammler_raten";

type Ziel = { url: string; auth: string; dsn: string; schluessel: string };
let cache: { am: number; ziel: Ziel | null } | null = null;

/** DSN aus der Umgebung: undefined = nicht gesetzt (dann gilt der Admin), "" = ausdrücklich aus */
export function dsnAusUmgebung(): string | undefined {
  const w = process.env.SENTRY_DSN?.trim();
  if (!w) return undefined;
  return /^(aus|off|false|0)$/i.test(w) ? "" : w;
}

export async function dsnLesen(): Promise<string> {
  return (await lesen(SCHLUESSEL)) ?? "";
}

/** Anteile in Prozent: Leistungsdaten (Seiten/Anfragen), Replay normaler Sitzungen, Replay bei Fehlern */
export type Raten = { leistung: number; replay: number; replayFehler: number };
export const RATEN_STANDARD: Raten = { leistung: 10, replay: 0, replayFehler: 20 };
let ratenCache: Raten = { ...RATEN_STANDARD };

/** zuletzt gelesene Anteile (synchron, für den Sampler am Server; frisch nach jedem zielJetzt) */
export function raten(): Raten {
  return ratenCache;
}

function ratenPruefen(roh: unknown): Raten {
  const o = (roh && typeof roh === "object" ? roh : {}) as Record<string, unknown>;
  const zahl = (w: unknown, s: number) => (typeof w === "number" && Number.isFinite(w) ? Math.min(100, Math.max(0, w)) : s);
  return { leistung: zahl(o.leistung, RATEN_STANDARD.leistung), replay: zahl(o.replay, RATEN_STANDARD.replay), replayFehler: zahl(o.replayFehler, RATEN_STANDARD.replayFehler) };
}

export async function ratenLesen(): Promise<Raten> {
  const roh = await lesen(SCHLUESSEL_RATEN).catch(() => null);
  let r = RATEN_STANDARD;
  try {
    r = ratenPruefen(roh ? JSON.parse(roh) : null);
  } catch {
    /* Standard */
  }
  ratenCache = r;
  return r;
}

export async function ratenSpeichern(r: Raten) {
  await schreiben(SCHLUESSEL_RATEN, JSON.stringify(ratenPruefen(r)));
  cache = null;
}

/** Undurchsichtige Kennung einer Person für Sentry: gleich bei jedem Besuch, verrät aber weder Name noch Konto-ID */
export function nutzerKennung(id: string): string {
  return createHmac("sha256", process.env.BETTER_AUTH_SECRET ?? "prepped").update(`fehler-sammler:${id}`).digest("hex").slice(0, 20);
}

/** DSN wie https://<schluessel>@o123.ingest.de.sentry.io/456 → Adresse für Meldungen; null = ungültig */
export function dsnZerlegen(dsn: string): Ziel | null {
  let u: URL;
  try {
    u = new URL(dsn.trim());
  } catch {
    return null;
  }
  const lokal = u.hostname === "127.0.0.1" || u.hostname === "localhost";
  if (u.protocol !== "https:" && !(u.protocol === "http:" && lokal)) return null;
  const schluessel = decodeURIComponent(u.username);
  const teile = u.pathname.split("/").filter(Boolean);
  const projekt = teile.pop();
  if (!schluessel || !projekt || !/^\d+$/.test(projekt)) return null;
  const pfad = teile.length ? "/" + teile.join("/") : "";
  return {
    url: `${u.protocol}//${u.host}${pfad}/api/${projekt}/envelope/`,
    auth: `Sentry sentry_version=7, sentry_client=prepped/1.0, sentry_key=${schluessel}`,
    dsn: dsn.trim(),
    schluessel,
  };
}

/**
 * Liegt der Dienst in der EU? Sentry-Cloud: nur die EU-Region (ingest.de.sentry.io, Frankfurt) – die Datenschutzerklärung
 * sagt „Speicherort in der EU“. Eigener Server (z. B. GlitchTip) oder Test-Dienst (localhost): gilt als in Ordnung, das
 * muss der Admin selbst wissen. Nur ein Hinweis (Server-Log, Admin → Überwachung), kein Verbot.
 */
export function dsnInEu(dsn: string): boolean {
  let host = "";
  try {
    host = new URL(dsn.trim()).hostname.toLowerCase();
  } catch {
    return true;
  }
  if (!/(^|\.)sentry\.io$/.test(host)) return true;
  return /(^|\.)de\.sentry\.io$/.test(host);
}

let euGewarnt = "";

/** Gibt einen Fehlertext zurück oder null (leer = aus) */
export async function dsnSpeichern(roh: string): Promise<string | null> {
  const dsn = roh.trim();
  if (dsn && !dsnZerlegen(dsn)) return "Das ist kein gültiger DSN (Form: https://schlüssel@host/123).";
  await schreiben(SCHLUESSEL, dsn);
  cache = null;
  return null;
}

/** Wohin gerade gemeldet wird (Umgebung vor Admin; 60 s zwischengespeichert), null = aus */
export async function zielJetzt(): Promise<Ziel | null> {
  if (cache && Date.now() - cache.am < 60_000) return cache.ziel;
  const aus = dsnAusUmgebung();
  const [dsn] = await Promise.all([aus !== undefined ? aus : dsnLesen().catch(() => ""), ratenLesen()]);
  const z = dsn ? dsnZerlegen(dsn) : null;
  if (z && !dsnInEu(z.dsn) && euGewarnt !== z.dsn) {
    euGewarnt = z.dsn;
    console.warn("[fehler-sammler] Der DSN zeigt nicht auf die EU-Region von Sentry (ingest.de.sentry.io). Die Datenschutzerklärung sagt „Speicherort in der EU“ – bitte ein Projekt in der EU-Region verwenden.");
  }
  cache = { am: Date.now(), ziel: z };
  return z;
}
const ziel = zielJetzt;

/** Läuft das Sentry-SDK am Server? (lib/sentry-server.ts) */
export function serverSdk() {
  return (globalThis as { __preppedSentryServer?: import("@/lib/sentry-server").SentryServer }).__preppedSentryServer ?? null;
}

export type FehlerMeldung = {
  quelle: "server" | "browser";
  art: string;
  text: string;
  stack?: string;
  /** Pfad der Seite ohne Abfrage-Teil */
  pfad?: string;
  /** Ort im Code (z. B. „POST /api/tutor“) */
  ort?: string;
  nummer?: string;
  browser?: string;
};

// Bremse: höchstens 30 Meldungen pro Minute, dieselbe Meldung höchstens einmal pro Minute
let fenster = { start: 0, anzahl: 0 };
const zuletzt = new Map<string, number>();

/**
 * Pfade mit Personen-Kennungen oder geheimen Tokens vor dem Senden durch Platzhalter ersetzen – der Fehler-Dienst soll
 * weder Benutzernamen noch Einladungs-/Kalender-Tokens sehen (z. B. /profil/anna → /profil/[name]).
 */
const KENNUNGEN: [RegExp, string][] = [
  [/^\/@[^/]+/, "/@[name]"],
  [/^\/profil\/[^/]+/, "/profil/[name]"],
  [/^\/e\/[^/]+/, "/e/[code]"],
  [/^\/einladung\/[^/]+/, "/einladung/[token]"],
  [/^\/eltern\/(?!(?:bestaetigen|widerrufen)(?:\/|$))[^/]+/, "/eltern/[token]"],
  [/^\/gruppen\/weitergabe\/[^/]+/, "/gruppen/weitergabe/[token]"],
  [/^\/gruppen\/(?!weitergabe(?:\/|$))[^/]+/, "/gruppen/[id]"],
  [/^\/g\/[^/]+/, "/g/[id]"],
  [/^\/api\/kalender\/[^/]+/, "/api/kalender/[token]"],
  [/^\/admin\/nutzer\/[^/]+/, "/admin/nutzer/[id]"],
];

export function pfadOhneKennung(pfad: string): string {
  for (const [muster, ersatz] of KENNUNGEN) if (muster.test(pfad)) return pfad.replace(muster, ersatz);
  return pfad;
}

/**
 * Fehler melden (stört nie; ohne DSN nichts). Läuft das SDK am Server, geht es darüber (mit Stacktrace, Release,
 * Leistungsdaten-Verknüpfung); sonst selbst gebaut. `direkt`: immer selbst schicken und auf Antwort warten (Testfehler
 * im Admin). Gibt zurück, ob der Dienst angenommen hat (über das SDK: ob es übergeben wurde).
 */
export async function fehlerMelden(m: FehlerMeldung, fehler?: unknown, direkt = false): Promise<boolean> {
  try {
    const z = await ziel();
    if (!z) return false;
    const sdk = direkt ? null : serverSdk();
    if (sdk && m.quelle === "server") {
      sdk.melden(fehler ?? Object.assign(new Error(m.text), { name: m.art }), { ...(m.nummer ? { fehler_nr: m.nummer } : {}), ...(m.ort ? { ort: m.ort.slice(0, 200) } : {}) });
      return true;
    }
    const jetzt = Date.now();
    if (jetzt - fenster.start > 60_000) fenster = { start: jetzt, anzahl: 0 };
    if (++fenster.anzahl > 30) return false;
    const schluessel = `${m.quelle}|${m.art}|${m.text}`.slice(0, 300);
    if ((zuletzt.get(schluessel) ?? 0) > jetzt - 60_000) return false;
    zuletzt.set(schluessel, jetzt);
    if (zuletzt.size > 500) zuletzt.clear();

    const id = randomUUID().replace(/-/g, "");
    const pfad = pfadOhneKennung((m.pfad ?? "").split("?")[0].split("#")[0]).slice(0, 300);
    const ereignis = {
      event_id: id,
      timestamp: jetzt / 1000,
      platform: m.quelle === "browser" ? "javascript" : "node",
      level: "error",
      logger: m.quelle,
      environment: umgebung(),
      ...(process.env.SENTRY_RELEASE ? { release: process.env.SENTRY_RELEASE } : {}),
      transaction: m.ort?.slice(0, 200) || pfad || undefined,
      tags: { quelle: m.quelle, ...(m.nummer ? { fehler_nr: m.nummer } : {}), ...(pfad ? { seite: pfad } : {}) },
      exception: { values: [{ type: m.art.slice(0, 100) || "Error", value: m.text.slice(0, 1000), stacktrace: rahmen(m.stack) }] },
      ...(m.browser ? { request: { headers: { "User-Agent": m.browser.slice(0, 300) } } } : {}),
    };
    const kopf = JSON.stringify({ event_id: id, dsn: z.dsn, sent_at: new Date(jetzt).toISOString() });
    const teil = JSON.stringify({ type: "event" });
    const r = await fetch(z.url, {
      method: "POST",
      headers: { "content-type": "application/x-sentry-envelope", "x-sentry-auth": z.auth },
      body: `${kopf}\n${teil}\n${JSON.stringify(ereignis)}\n`,
      signal: AbortSignal.timeout(5_000),
    });
    return r.ok;
  } catch {
    return false;
  }
}

/** Fehler-Objekt → Meldung (ohne Werte aus SQL-Abfragen, siehe lib/fehler.ts fehlerKurz) */
export function meldungAusFehler(e: unknown, extra: Omit<FehlerMeldung, "quelle" | "art" | "text" | "stack">): FehlerMeldung {
  const ohneWerte = (t: string) => t.replace(/\nparams:[\s\S]*$/, " (Werte ausgeblendet)");
  if (e instanceof Error) return { quelle: "server", art: e.name, text: ohneWerte(e.message), stack: e.stack ? ohneWerte(e.stack) : undefined, ...extra };
  return { quelle: "server", art: "Error", text: ohneWerte(String(e)), ...extra };
}

/** environment in Sentry: die Adresse der Installation (prepped.at, sacrecoeur.prepped.at, localhost) */
export function umgebung() {
  try {
    return new URL(process.env.BETTER_AUTH_URL ?? "").hostname || "prepped";
  } catch {
    return "prepped";
  }
}

/** V8-Stacktrace („at f (datei:12:3)“) → Sentry-Rahmen (älteste zuerst) */
function rahmen(stack?: string) {
  if (!stack) return undefined;
  const frames: { function?: string; filename?: string; lineno?: number; colno?: number; in_app?: boolean }[] = [];
  for (const zeile of stack.split("\n").slice(0, 60)) {
    const m = /^\s*at (?:(.+?) \()?(.+?):(\d+):(\d+)\)?\s*$/.exec(zeile) ?? /^\s*(.*?)@(.+?):(\d+):(\d+)\s*$/.exec(zeile);
    if (!m) continue;
    const datei = m[2].replace(/^https?:\/\/[^/]+/, "").replace(/\?.*$/, "");
    frames.push({ function: m[1] || "?", filename: datei.slice(0, 300), lineno: Number(m[3]), colno: Number(m[4]), in_app: !datei.includes("node_modules") });
  }
  return frames.length ? { frames: frames.reverse() } : undefined;
}

/** Ist ein Fehler-Sammler eingetragen? (zwischengespeichert) */
export async function sammlerAn(): Promise<boolean> {
  return !!(await ziel());
}

/** Was der Browser braucht (instrumentation-client.ts liest es aus <meta name="prepped-fehler">), null = aus */
export type BrowserKonfig = { dsn: string; umgebung: string; release?: string; leistung: number; replay: number; replayFehler: number };

export async function browserKonfig(): Promise<BrowserKonfig | null> {
  const z = await ziel();
  if (!z) return null;
  const r = raten();
  return { dsn: z.dsn, umgebung: umgebung(), ...(process.env.SENTRY_RELEASE ? { release: process.env.SENTRY_RELEASE } : {}), ...r };
}
