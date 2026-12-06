/**
 * Tunnel des Fehler-Sammlers: Der Browser (lib/sentry-browser.ts, Option `tunnel`) schickt Sentry-Envelopes – Fehler,
 * Leistungsdaten, Replays – an diese eigene Adresse, der Server reicht sie an den eingetragenen DSN weiter.
 * Vorteile: kein fremder Server im Browser (CSP bleibt 'self'), Adblocker blockieren nicht, Sentry sieht keine IP der
 * Nutzer. Vorher säubert lib/sentry-saeubern.ts alles (keine Abfrage-Teile, Pfade als Route, keine E-Mails) und
 * lib/sentry-filter.ts wirft Lärm weg (In-App-Browser, Erweiterungen). Ziel ist immer der eingetragene DSN, nie einer
 * aus der Anfrage.
 *
 * Ältere Browser-Stände (Service Worker/PWA mit altem Code) schicken noch das alte Format {art, text, stack, pfad} –
 * das nimmt die Route weiter an. Ohne Login erreichbar (auch Fehler auf der Login-Seite zählen), pro IP gebremst,
 * Größen begrenzt. Ohne DSN: nichts. In proxy.ts ausgenommen.
 */
import { fehlerMelden, zielJetzt } from "@/lib/fehler-sammler";
import { istLaerm } from "@/lib/sentry-filter";
import { envelopeSaeubern } from "@/lib/sentry-saeubern";
import { ipAusHeadern, versuchErlaubt } from "@/lib/versuchsbremse";

export const dynamic = "force-dynamic";

const kurz = (w: unknown, n: number) => (typeof w === "string" ? w.slice(0, n) : undefined);
const leer = () => new Response(null, { status: 204 });

/** Replays sind gepackt, aber eine lange Aufnahme kann einige hundert kB haben */
const GROESSE = 2 * 1024 * 1024;

export async function POST(anfrage: Request) {
  // Schul-WLAN: viele teilen sich eine IP – großzügig, aber begrenzt
  if (!versuchErlaubt("browserfehler:" + ipAusHeadern(anfrage.headers), 300, 5)) return new Response(null, { status: 429 });
  const laenge = Number(anfrage.headers.get("content-length") ?? 0);
  if (laenge > GROESSE) return new Response(null, { status: 413 });
  const roh = Buffer.from(await anfrage.arrayBuffer().catch(() => new ArrayBuffer(0)));
  if (!roh.length || roh.length > GROESSE) return leer();
  const z = await zielJetzt();
  if (!z) return leer();

  // Sentry-Envelope: erste Zeile ist der Kopf (JSON), danach die Teile
  const ersteZeile = roh.subarray(0, Math.max(0, roh.indexOf(0x0a))).toString("utf8");
  if (ersteZeile) return weiterreichen(roh, z);

  // altes Format (ein JSON-Objekt)
  let j: Record<string, unknown>;
  try {
    j = JSON.parse(roh.toString("utf8"));
  } catch {
    return leer();
  }
  const text = kurz(j.text, 1000);
  if (!text) return leer();
  await fehlerMelden({
    quelle: "browser",
    art: kurz(j.art, 100) || "Error",
    text,
    stack: kurz(j.stack, 8000),
    pfad: kurz(j.pfad, 300),
    nummer: kurz(j.nummer, 40),
    browser: anfrage.headers.get("user-agent")?.slice(0, 300),
  });
  return leer();
}

async function weiterreichen(roh: Buffer, z: NonNullable<Awaited<ReturnType<typeof zielJetzt>>>) {
  const sauber = envelopeSaeubern(roh, z.dsn, (e) => !istLaerm(e as Parameters<typeof istLaerm>[0]));
  if (!sauber) return leer();
  try {
    const r = await fetch(z.url, {
      method: "POST",
      headers: { "content-type": "application/x-sentry-envelope", "x-sentry-auth": z.auth },
      body: new Uint8Array(sauber),
      signal: AbortSignal.timeout(10_000),
    });
    // Ratenbegrenzung von Sentry an den Browser weitergeben (das SDK wartet dann von selbst)
    const kopf = new Headers();
    for (const k of ["x-sentry-rate-limits", "retry-after"]) {
      const w = r.headers.get(k);
      if (w) kopf.set(k, w);
    }
    return new Response(null, { status: r.status === 429 ? 429 : r.ok ? 200 : 204, headers: kopf });
  } catch {
    return leer();
  }
}
