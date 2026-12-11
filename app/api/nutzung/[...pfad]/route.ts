/**
 * Proxy der Nutzungsmessung (components/NutzungMessen.tsx → PostHog EU, lib/nutzung.ts): Der Browser spricht nur mit
 * der eigenen Adresse (CSP bleibt 'self', Adblocker stören nicht), der Server reicht weiter – OHNE IP-Adresse,
 * Cookies, Referer oder andere Kopfzeilen des Browsers. PostHog sieht nur unseren Server.
 * Ohne Schlüssel (oder auf Schul-/Test-Installationen) antwortet die Route mit 204 und tut nichts. In proxy.ts ausgenommen.
 */
import { nutzungSchluessel, posthogHost } from "@/lib/nutzung";
import { ipAusHeadern, versuchErlaubt } from "@/lib/versuchsbremse";

export const dynamic = "force-dynamic";

/** Aufzeichnungen kommen gepackt in Stücken; mehr als das ist kein normaler Browser */
const GROESSE = 5 * 1024 * 1024;
/** Nur diese Pfade von PostHog (Ereignisse, Aufzeichnungen, Konfiguration) – sonst nichts */
const ERLAUBT = /^(e|i\/v0\/e|batch|capture|track|engage|s|flags|decide|array\/[A-Za-z0-9_-]+\/config(\.js)?)$/;
const WEITER_KOPF = ["content-type", "content-encoding"];

async function weiterreichen(anfrage: Request, pfadTeile: string[]): Promise<Response> {
  if (!nutzungSchluessel()) return new Response(null, { status: 204 });
  const pfad = pfadTeile.join("/").replace(/\/+$/, "");
  if (!ERLAUBT.test(pfad)) return new Response(null, { status: 404 });
  // Schul-WLAN: viele teilen sich eine IP – großzügig, aber begrenzt
  if (!versuchErlaubt("nutzung:" + ipAusHeadern(anfrage.headers), 600, 5)) return new Response(null, { status: 429 });
  const laenge = Number(anfrage.headers.get("content-length") ?? 0);
  if (laenge > GROESSE) return new Response(null, { status: 413 });

  const quelle = new URL(anfrage.url);
  const ziel = new URL(`${posthogHost()}/${pfad}${pfad.startsWith("array/") ? "" : "/"}`);
  ziel.search = quelle.search;
  const kopf = new Headers();
  for (const k of WEITER_KOPF) {
    const w = anfrage.headers.get(k);
    if (w) kopf.set(k, w);
  }
  let body: ArrayBuffer | undefined;
  if (anfrage.method === "POST") {
    body = await anfrage.arrayBuffer().catch(() => new ArrayBuffer(0));
    if (body.byteLength > GROESSE) return new Response(null, { status: 413 });
  }
  try {
    const r = await fetch(ziel, { method: anfrage.method, headers: kopf, body, signal: AbortSignal.timeout(10_000), redirect: "manual" });
    const antwortKopf = new Headers({ "cache-control": "no-store" });
    const typ = r.headers.get("content-type");
    if (typ) antwortKopf.set("content-type", typ);
    return new Response(r.status === 204 ? null : await r.arrayBuffer(), { status: r.status >= 300 && r.status < 400 ? 502 : r.status, headers: antwortKopf });
  } catch {
    return new Response(null, { status: 204 });
  }
}

type Kontext = { params: Promise<{ pfad: string[] }> };

export async function POST(anfrage: Request, { params }: Kontext) {
  return weiterreichen(anfrage, (await params).pfad);
}

export async function GET(anfrage: Request, { params }: Kontext) {
  return weiterreichen(anfrage, (await params).pfad);
}
