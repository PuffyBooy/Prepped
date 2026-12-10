import diagnosticsChannel from "node:diagnostics_channel";
import http from "node:http";
import { performance } from "node:perf_hooks";

/**
 * Überwachung (Admin → Überwachung): misst im Server-Prozess, wie lange Anfragen dauern – an die eigenen Seiten
 * (gruppiert, z. B. „/admin/…“, „/api/tutor“) und von hier an andere Dienste (KI, ElevenLabs …, nur die Adresse).
 * Gesammelt wird im Speicher; der Takt (instrumentation-node.ts) liefert es alle 15 Sekunden ab (lib/messung.ts).
 * Keine IPs, keine Personen, keine Inhalte.
 */

type Eintrag = { art: "anfrage" | "extern"; name: string; anzahl: number; fehler: number; summeMs: number; maxMs: number; werte: number[] };
const puffer = new Map<string, Eintrag>();

function erfassen(art: Eintrag["art"], name: string, ms: number, fehler: boolean) {
  const k = `${art}|${name}`;
  let e = puffer.get(k);
  if (!e) {
    if (puffer.size > 300) return; // Schutz gegen sehr viele verschiedene Namen
    e = { art, name, anzahl: 0, fehler: 0, summeMs: 0, maxMs: 0, werte: [] };
    puffer.set(k, e);
  }
  e.anzahl++;
  if (fehler) e.fehler++;
  e.summeMs += ms;
  if (ms > e.maxMs) e.maxMs = ms;
  if (e.werte.length < 500) e.werte.push(Math.round(ms));
}

/**
 * Für den Alarm „Seite langsam“: wie viele Anfragen langsamer als 0,5/1/2/3/5/10/20/30 s waren (art „langsam“,
 * name „>3000“ …, dazu „alle“). So kann der Alarm den echten Anteil langsamer Anfragen über 15 Minuten ausrechnen,
 * statt dass eine einzelne langsame Anfrage reicht. Hochladen zählt nicht mit: das dauert so lange wie die Leitung
 * des Nutzers, nicht wie Prepped.
 */
export const LANGSAM_STUFEN = [500, 1000, 2000, 3000, 5000, 10_000, 20_000, 30_000] as const;
const OHNE_LANGSAM = /^\/api\/(hochladen|fehler|abgaben\/…|mitschriften\/…|material\/…|tutor\/…)/;
const langsam = new Map<string, number>();

function langsamZaehlen(g: string, ms: number) {
  if (OHNE_LANGSAM.test(g)) return;
  langsam.set("alle", (langsam.get("alle") ?? 0) + 1);
  for (const st of LANGSAM_STUFEN) if (ms > st) langsam.set(`>${st}`, (langsam.get(`>${st}`) ?? 0) + 1);
}

/** Alles Gesammelte abholen (und leeren) */
export function sammlungAbholen(): (Omit<Eintrag, "art"> & { art: Eintrag["art"] | "langsam" })[] {
  const alles: (Omit<Eintrag, "art"> & { art: Eintrag["art"] | "langsam" })[] = [...puffer.values()].map((e) => ({ ...e, summeMs: Math.round(e.summeMs), maxMs: Math.round(e.maxMs) }));
  for (const [name, anzahl] of langsam) alles.push({ art: "langsam", name, anzahl, fehler: 0, summeMs: 0, maxMs: 0, werte: [] });
  puffer.clear();
  langsam.clear();
  return alles;
}

/** /unterricht/stoff/thema/mathe/x → /unterricht/stoff/…; Zahlen und lange Kennungen fallen weg */
export function gruppe(url: string): string | null {
  const pfad = url.split("?")[0];
  if (
    pfad.startsWith("/_next/") ||
    pfad === "/api/zeitplan" ||
    pfad === "/api/gesund" ||
    /\.(png|jpe?g|svg|ico|webp|css|js|map|woff2?|txt|webmanifest|xml|mp3|mp4)$/i.test(pfad)
  )
    return null;
  const teile = pfad.split("/").filter(Boolean);
  if (!teile.length) return "/";
  if (teile[0] === "api") return teile.length > 2 ? `/api/${teile[1]}/…` : `/api/${teile[1] ?? ""}`;
  // Kennungen, Dateinamen mit Nummern und Lange fallen weg – so landen keine IDs oder Tokens in den Messwerten
  const sauber = teile.slice(0, 2).map((t) => (/\d{3,}/.test(t) || /^\d+$/.test(t) || t.length > 24 || /[^a-z0-9\-_.]/i.test(t) ? ":id" : t));
  return "/" + sauber.join("/") + (teile.length > 2 ? "/…" : "");
}

const gemerkt = new WeakSet<http.Server>();

/** An den HTTP-Server von Next.js hängen (der wird erst kurz nach dem Start angelegt); mehrfach aufrufen ist harmlos */
export function anfragenMessen() {
  for (const ms of [200, 1000, 3000, 15_000, 60_000]) setTimeout(serverSuchen, ms).unref?.();
}

/** Auch der Takt ruft das auf (alle 15 Sekunden) – falls der Server beim Start noch nicht da war */
export function serverSuchen() {
  const griffe = (process as unknown as { _getActiveHandles?: () => unknown[] })._getActiveHandles?.() ?? [];
  for (const h of griffe) {
    if (!(h instanceof http.Server) || gemerkt.has(h)) continue;
    gemerkt.add(h);
    h.on("request", (req: http.IncomingMessage, res: http.ServerResponse) => {
      const g = gruppe(req.url ?? "/");
      if (!g) return;
      const start = performance.now();
      // Schnittstellen (/api/…) zählen bis zur ersten Antwort (Kopfzeilen), nicht bis zum Ende: Tutor-Antworten,
      // Podcasts und Dateien laufen als Strom oft viele Sekunden weiter – das ist kein „langsam“, das ist Inhalt.
      let kopfMs: number | null = null;
      if (g.startsWith("/api/")) {
        const kopf = res.writeHead;
        res.writeHead = function (this: http.ServerResponse, ...a: Parameters<typeof kopf>) {
          if (kopfMs === null) kopfMs = performance.now() - start;
          return kopf.apply(this, a);
        } as typeof kopf;
      }
      // nicht gefunden: alles unter einem Namen (sonst füllt jemand, der nach Lücken sucht, die Liste mit seinen Pfaden)
      res.once("finish", () => {
        const ms = kopfMs ?? performance.now() - start;
        erfassen("anfrage", res.statusCode === 404 ? "(nicht gefunden)" : g, ms, res.statusCode >= 500);
        langsamZaehlen(g, ms);
      });
    });
  }
}

/** Anfragen dieses Servers an andere Dienste (fetch/undici): Dauer bis zur Antwort, je Adresse */
export function externMessen(eigenerPort: string) {
  const start = new WeakMap<object, number>();
  diagnosticsChannel.subscribe("undici:request:create", (m) => {
    const { request } = m as { request: object };
    start.set(request, performance.now());
  });
  diagnosticsChannel.subscribe("undici:request:headers", (m) => {
    const { request, response } = m as { request: { origin?: string }; response: { statusCode: number } };
    const t = start.get(request);
    if (t === undefined || !request.origin) return;
    const name = request.origin.replace(/^https?:\/\//, "");
    if (name === `127.0.0.1:${eigenerPort}` || name === `localhost:${eigenerPort}`) return; // der eigene Takt
    erfassen("extern", name, performance.now() - t, response.statusCode >= 500 || response.statusCode === 429);
  });
  diagnosticsChannel.subscribe("undici:request:error", (m) => {
    const { request } = m as { request: { origin?: string } };
    const t = start.get(request);
    if (t === undefined || !request.origin) return;
    erfassen("extern", request.origin.replace(/^https?:\/\//, ""), performance.now() - t, true);
  });
}
