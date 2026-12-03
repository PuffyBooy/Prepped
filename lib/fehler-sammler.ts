import "server-only";
import { randomUUID } from "node:crypto";
import { lesen, schreiben } from "@/lib/einstellungen";

/**
 * Fehler-Sammler (Admin → Server → Überwachung): unerwartete Fehler aus Server UND Browser gehen zusätzlich an einen
 * Sentry-kompatiblen Dienst (Sentry mit EU-Standort oder ein eigenes GlitchTip). Dort sieht man sie gruppiert, mit
 * Stelle im Code, Seite und Browser – und wird per Mail benachrichtigt.
 *
 * Ohne SDK und ohne fremdes Skript im Browser: der Browser meldet an /api/fehler (eigene Adresse), der Server schickt
 * weiter. Datenschutz (viele Nutzer sind minderjährig): KEINE Person, kein Name, keine IP, keine Abfrage-Teile der
 * Adresse, keine Formular-Inhalte – nur Fehlerart, Meldung, Stacktrace, Pfad, Browser/Gerät und die Fehler-Nr.
 * Ohne eingetragenen DSN passiert nichts.
 */

const SCHLUESSEL = "fehler_sammler_dsn";

type Ziel = { url: string; auth: string; dsn: string };
let cache: { am: number; ziel: Ziel | null } | null = null;

export async function dsnLesen(): Promise<string> {
  return (await lesen(SCHLUESSEL)) ?? "";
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
  };
}

/** Gibt einen Fehlertext zurück oder null (leer = aus) */
export async function dsnSpeichern(roh: string): Promise<string | null> {
  const dsn = roh.trim();
  if (dsn && !dsnZerlegen(dsn)) return "Das ist kein gültiger DSN (Form: https://schlüssel@host/123).";
  await schreiben(SCHLUESSEL, dsn);
  cache = null;
  return null;
}

async function ziel(): Promise<Ziel | null> {
  if (cache && Date.now() - cache.am < 60_000) return cache.ziel;
  const dsn = await dsnLesen().catch(() => "");
  const z = dsn ? dsnZerlegen(dsn) : null;
  cache = { am: Date.now(), ziel: z };
  return z;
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
  [/^\/eltern\/(?!bestaetigen(?:\/|$))[^/]+/, "/eltern/[token]"],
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

/** Fehler melden (stört nie; ohne DSN nichts). Gibt zurück, ob der Dienst angenommen hat. */
export async function fehlerMelden(m: FehlerMeldung): Promise<boolean> {
  try {
    const z = await ziel();
    if (!z) return false;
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
      server_name: undefined,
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

function umgebung() {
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

/** Ist ein Fehler-Sammler eingetragen? (zwischengespeichert, für das Layout) */
export async function sammlerAn(): Promise<boolean> {
  return !!(await ziel());
}
