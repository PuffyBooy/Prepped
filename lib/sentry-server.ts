import "server-only";
import { createRequire } from "node:module";
import path from "node:path";
import * as Sentry from "@sentry/nextjs";
import { dsnZerlegen, raten, umgebung, zielJetzt } from "@/lib/fehler-sammler";
import { DATEN_SAMMELN, IGNORIEREN, istLaerm } from "@/lib/sentry-filter";
import { ereignisSaeubern, objektSaeubern, textSaeubern } from "@/lib/sentry-saeubern";

/**
 * Fehler-Sammler am Server mit dem offiziellen Sentry-SDK (@sentry/nextjs): Fehler mit Stacktrace (Source Maps),
 * Leistungsdaten (wie lange Seiten, Server-Funktionen, Routen und Datenbank-Abfragen brauchen) und Releases.
 *
 * Gestartet von instrumentation.ts – nur, wenn beim Start ein DSN da ist (SENTRY_DSN oder Admin → Überwachung).
 * Ändert der Admin den DSN später, schickt der Transport unten gleich an den neuen; ist er leer, geht nichts mehr raus.
 * Wird der DSN erst nach dem Start eingetragen, meldet lib/fehler-sammler.ts Fehler bis zum nächsten Neustart selbst.
 *
 * Datenschutz: dataCollection fast aus (keine IP, keine Cookies, keine Kopfzeilen, keine Abfrage-Werte), alles läuft durch lib/sentry-saeubern.ts
 * (keine Abfrage-Teile, Pfade als Route, keine E-Mails). Personen nur als undurchsichtige Kennung (lib/fehler-sammler.ts).
 */

/** Wege von außen (lib/fehler-sammler.ts, lib/session.ts), ohne @sentry/nextjs selbst zu laden */
export type SentryServer = {
  melden: (e: unknown, tags: Record<string, string>) => string;
  nutzer: (kennung: string | null, rolle?: string) => void;
  /** Merkmal für alle Meldungen dieser Anfrage (z. B. nutzung_kennung, lib/nutzung-server.ts) */
  merkmal: (name: string, wert: string) => void;
};

/** Interne Aufrufe und Dateien: keine Leistungsdaten (der Takt ruft /api/zeitplan alle 15 s auf) */
const OHNE_MESSUNG = /\/api\/(zeitplan|gesund|fehler|intern\/)|\/_next\/|\/(sw\.js|manifest\.webmanifest|favicon\.ico|robots\.txt|sitemap\.xml)|\.(js|css|png|svg|ico|woff2?)$/;

export function starten(dsn: string) {
  const g = globalThis as { __preppedSentryServer?: SentryServer };
  if (g.__preppedSentryServer) return;
  Sentry.init({
    dsn,
    environment: umgebung(),
    release: process.env.SENTRY_RELEASE || undefined,
    dataCollection: DATEN_SAMMELN,
    includeLocalVariables: false,
    // SENTRY_DEBUG=1: das SDK erzählt im Server-Log, was es tut (Fehlersuche)
    debug: process.env.SENTRY_DEBUG === "1",
    tracesSampler: (ctx) => {
      // Name steht beim Entscheiden oft noch nicht fest („GET“) – darum auch die Adresse aus den Attributen
      const a = ctx.attributes ?? {};
      const wo = [ctx.name, a["http.target"], a["url.path"], a["http.route"], a["next.route"], a["url.full"], a["http.url"]].filter(Boolean).join(" ");
      if (OHNE_MESSUNG.test(wo)) return 0;
      // Aufrufe des Servers an sich selbst (Takt) ohne Seitenaufruf dahinter: nicht messen
      if (/(127\.0\.0\.1|localhost)(:\d+)?\//.test(String(a["url.full"] ?? a["http.url"] ?? "")) || /^(GET|POST) (127\.0\.0\.1|localhost)/.test(ctx.name ?? "")) return 0;
      return ctx.inheritOrSampleWith(raten().leistung / 100);
    },
    ignoreErrors: IGNORIEREN,
    initialScope: { tags: { quelle: "server", rolle_prozess: (process.env.PREPPED_ROLLE ?? "").trim() || "alles" } },
    beforeSend: (e) => (istLaerm(e) ? null : (ereignisSaeubern(e as unknown as Record<string, unknown>) as unknown as typeof e)),
    // Leistungsdaten gehen in v11 als einzelne Spans (nicht als Transaktion): auch hier Adressen und E-Mails säubern
    beforeSendSpan: (span) => objektSaeubern(span),
    beforeSendTransaction: (e) => ereignisSaeubern(e as unknown as Record<string, unknown>) as unknown as typeof e,
    // Logs (Sentry → Explore → Logs): Warnungen und Fehler aus dem Server-Log (console.warn/console.error), mit dem
    // Trace der Anfrage verknüpft – so sieht man neben einem Fehler, was der Server dazu geschrieben hat. Kein info/log
    // (zu viel, Gratis-Kontingent). Gesäubert wie alles andere: keine E-Mails, keine Abfrage-Teile, nur die undurchsichtige
    // Kennung als Person, höchstens 2000 Zeichen.
    integrations: [Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] })],
    beforeSendLog: (log) => logSaeubern(log),
    beforeBreadcrumb: (b) => (b.category === "console" && b.level !== "error" && b.level !== "warning" ? null : b),
    transport: (optionen: Parameters<typeof Sentry.makeNodeTransport>[0]) =>
      Sentry.createTransport(optionen, async (anfrage) => {
        // immer an den aktuell eingetragenen DSN (Admin kann ihn ändern); leer = nichts senden
        const z = await zielJetzt();
        if (!z) return {};
        let body = anfrage.body;
        if (z.dsn !== dsn) body = kopfAnpassen(body, z.dsn);
        try {
          const r = await Sentry.suppressTracing(() =>
            fetch(z.url, {
              method: "POST",
              headers: { "content-type": "application/x-sentry-envelope", "x-sentry-auth": z.auth },
              body: body as BodyInit,
              signal: AbortSignal.timeout(10_000),
            }),
          );
          return {
            statusCode: r.status,
            headers: { "x-sentry-rate-limits": r.headers.get("x-sentry-rate-limits"), "retry-after": r.headers.get("retry-after") },
          };
        } catch {
          return {};
        }
      }),
  });
  // Datenbank-Abfragen messen: Next.js lädt pg später per import() (ESM), daran kommt der Haken des SDK nicht vorbei.
  // Jetzt einmal per require laden – das SDK bereitet es dabei vor, und import() bekommt genau dieses Modul.
  try {
    createRequire(path.join(process.cwd(), "package.json"))("pg");
  } catch {
    /* ohne pg (z. B. Tests): egal */
  }
  g.__preppedSentryServer = {
    melden: (e, tags) => Sentry.withScope((s) => (s.setTags(tags), Sentry.captureException(e))),
    nutzer: (kennung, rolle) => {
      const s = Sentry.getIsolationScope();
      s.setUser(kennung ? { id: kennung } : null);
      if (rolle) s.setTag("rolle", rolle);
    },
    merkmal: (name, wert) => Sentry.getIsolationScope().setTag(name, wert),
  };
  console.log(`[fehler-sammler] Sentry am Server aktiv (${umgebung()}, Release ${process.env.SENTRY_RELEASE?.slice(0, 7) || "unbekannt"}, Leistungsdaten ${raten().leistung} %)`);
}

/** Log-Eintrag säubern (siehe beforeSendLog oben); Einträge des Sammlers selbst und von Sentry fallen weg */
export function logSaeubern<T extends { message: unknown; attributes?: Record<string, unknown> }>(log: T): T | null {
  const text = typeof log.message === "string" ? log.message : String(log.message ?? "");
  if (/^\[?sentry\b|\[fehler-sammler\]/i.test(text)) return null;
  log.message = textSaeubern(text).slice(0, 2000);
  if (log.attributes) {
    for (const k of Object.keys(log.attributes)) {
      // nur die undurchsichtige Kennung, nie Name oder E-Mail
      if (k === "user.email" || k === "user.name") delete log.attributes[k];
      else if (k.startsWith("sentry.message.parameter.")) log.attributes[k] = objektSaeubern(log.attributes[k]);
      else if (typeof log.attributes[k] === "string") log.attributes[k] = textSaeubern(log.attributes[k] as string);
    }
  }
  return log;
}

/** Envelope-Kopf auf einen anderen DSN umschreiben (Admin hat ihn nach dem Start geändert) */
function kopfAnpassen(body: string | Uint8Array, neu: string): string | Uint8Array {
  const text = typeof body === "string" ? body : null;
  const b = text === null ? Buffer.from(body) : Buffer.from(text, "utf8");
  const nl = b.indexOf(0x0a);
  if (nl === -1) return body;
  try {
    const kopf = JSON.parse(b.subarray(0, nl).toString("utf8"));
    kopf.dsn = neu;
    const schluessel = dsnZerlegen(neu)?.schluessel;
    if (kopf.trace && schluessel) kopf.trace.public_key = schluessel;
    return Buffer.concat([Buffer.from(JSON.stringify(kopf)), b.subarray(nl)]);
  } catch {
    return body;
  }
}

/** Fehler aus instrumentation.ts → onRequestError, mit der Fehler-Nr. (digest), die die Person sieht */
export function anfrageFehler(fehler: unknown, anfrage: Parameters<typeof Sentry.captureRequestError>[1], kontext: Parameters<typeof Sentry.captureRequestError>[2], nummer: string) {
  Sentry.withScope((s) => {
    if (nummer !== "-") s.setTag("fehler_nr", nummer);
    // Kopfzeilen (Cookies, Login) gehen nicht mit – nur der Browser
    const ua = anfrage.headers["user-agent"];
    Sentry.captureRequestError(fehler, { ...anfrage, path: anfrage.path.split("?")[0], headers: ua ? { "user-agent": ua } : {} }, kontext);
  });
}
