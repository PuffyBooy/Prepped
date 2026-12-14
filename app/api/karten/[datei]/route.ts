/**
 * Kartendateien für den Baustein „Karte mit Orten“ (Schalter karte, docs/karten.md) – vom eigenen Server, keine
 * fremden Kachelserver:
 *   /api/karten/<name>.pmtiles       PMTiles-Datei aus KARTEN_ORDNER (Standard: <UPLOAD_ORDNER>/karten) mit
 *                                    HTTP-Range-Anfragen (206 Partial Content) – so lädt maplibre-gl nur die Kacheln,
 *                                    die gerade zu sehen sind
 *   /api/karten/maplibre-gl-worker.mjs  der Web-Worker von maplibre-gl (aus node_modules, nicht von einem CDN)
 *
 * Läuft am Proxy vorbei (proxy.ts, matcher): eine Karte fragt viele kleine Bereiche an und würde sonst die Bremse für
 * alle API-Anfragen einer Schule (eine IP) aufbrauchen. Darum hier selbst: nur mit Login-Cookie (Kartendaten sind
 * öffentlich – OpenStreetMap –, es geht nur darum, den Server nicht für alle Welt als Kachelserver zu öffnen).
 */
import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { getSessionCookie } from "better-auth/cookies";
import { COOKIE_PRAEFIX } from "@/lib/login-cookie";
import { rangeLesen } from "@/lib/karte";

/** Ordner der Kartendateien (wie UPLOAD_ORDNER in lib/mitschriften.ts, Unterordner karten) */
const KARTEN_ORDNER = process.env.KARTEN_ORDNER || path.join(process.env.UPLOAD_ORDNER || path.join(process.cwd(), "uploads"), "karten");
const WORKER = "maplibre-gl-worker.mjs";

type Props = { params: Promise<{ datei: string }> };

async function antworten(anfrage: Request, { params }: Props, kopf: boolean): Promise<Response> {
  if (!getSessionCookie(anfrage, { cookiePrefix: COOKIE_PRAEFIX })) return new Response("Nicht eingeloggt", { status: 401 });
  const { datei } = await params;
  if (datei === WORKER) {
    try {
      const js = await readFile(path.join(process.cwd(), "node_modules", "maplibre-gl", "dist", WORKER));
      return new Response(kopf ? null : new Uint8Array(js), {
        headers: { "Content-Type": "text/javascript; charset=utf-8", "Content-Length": String(js.length), "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff" },
      });
    } catch {
      return new Response("Fehlt.", { status: 404 });
    }
  }
  if (!/^[a-z0-9][a-z0-9_-]{0,60}\.pmtiles$/i.test(datei)) return new Response("Unbekannt.", { status: 404 });
  const pfad = path.join(KARTEN_ORDNER, datei);
  let groesse: number;
  let geaendert: number;
  try {
    const s = await stat(pfad);
    if (!s.isFile()) throw new Error("kein Datei");
    groesse = s.size;
    geaendert = s.mtimeMs;
  } catch {
    return new Response("Keine Kartendatei.", { status: 404 });
  }
  const etag = `"${groesse.toString(16)}-${Math.floor(geaendert).toString(16)}"`;
  const basis = {
    "Content-Type": "application/octet-stream",
    "Accept-Ranges": "bytes",
    ETag: etag,
    "Cache-Control": "private, max-age=86400",
    "X-Content-Type-Options": "nosniff",
  };
  const r = rangeLesen(anfrage.headers.get("range"), groesse);
  // If-Range: hat sich die Datei geändert, gibt es die ganze Datei (PMTiles merkt das am ETag)
  const ifRange = anfrage.headers.get("if-range");
  const bereich = r && ifRange && ifRange !== etag ? null : r;
  if (bereich === "ungueltig") return new Response(null, { status: 416, headers: { ...basis, "Content-Range": `bytes */${groesse}` } });
  if (!bereich) {
    return new Response(kopf ? null : (Readable.toWeb(createReadStream(pfad)) as ReadableStream), { status: 200, headers: { ...basis, "Content-Length": String(groesse) } });
  }
  const laenge = bereich.ende - bereich.start + 1;
  return new Response(kopf ? null : (Readable.toWeb(createReadStream(pfad, { start: bereich.start, end: bereich.ende })) as ReadableStream), {
    status: 206,
    headers: { ...basis, "Content-Length": String(laenge), "Content-Range": `bytes ${bereich.start}-${bereich.ende}/${groesse}` },
  });
}

export function GET(anfrage: Request, ctx: Props) {
  return antworten(anfrage, ctx, false);
}

export function HEAD(anfrage: Request, ctx: Props) {
  return antworten(anfrage, ctx, true);
}
