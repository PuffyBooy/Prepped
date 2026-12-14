/**
 * Python im Browser (Code-Feld, Schalter code_feld): die Dateien von Pyodide aus node_modules/pyodide – vom eigenen
 * Server statt von einem fremden CDN (sonst ginge die IP der Schüler an Dritte). Nur die Dateien aus PYODIDE_DATEIEN.
 *
 * Geladen werden sie aus dem abgeschotteten Rahmen (lib/code/sandbox.ts), der keine eigene Herkunft hat – darum
 * CORS „*“ und Cross-Origin-Resource-Policy „cross-origin“ (sonst blockt der Browser), ohne Login (Pyodide ist frei,
 * MPL-2.0). Lange im Cache: Die Version steckt in package.json, ein Update ändert die ETag.
 */
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { PYODIDE_DATEIEN } from "@/lib/code/sandbox";

type Props = { params: Promise<{ datei: string }> };

const ORDNER = path.join(process.cwd(), "node_modules", "pyodide");

async function antworten({ params }: Props, kopf: boolean): Promise<Response> {
  const { datei } = await params;
  const typ = Object.hasOwn(PYODIDE_DATEIEN, datei) ? PYODIDE_DATEIEN[datei] : null;
  if (!typ) return new Response("Unbekannt.", { status: 404 });
  const pfad = path.join(ORDNER, datei);
  let groesse: number;
  let geaendert: number;
  try {
    const s = await stat(pfad);
    groesse = s.size;
    geaendert = s.mtimeMs;
  } catch {
    return new Response("Fehlt.", { status: 404 });
  }
  const kopfzeilen = {
    "Content-Type": typ,
    "Content-Length": String(groesse),
    "Cache-Control": "public, max-age=604800",
    ETag: `"${groesse.toString(16)}-${Math.floor(geaendert).toString(16)}"`,
    "Access-Control-Allow-Origin": "*",
    "Cross-Origin-Resource-Policy": "cross-origin",
    "X-Content-Type-Options": "nosniff",
  };
  if (kopf) return new Response(null, { headers: kopfzeilen });
  const strom = Readable.toWeb(createReadStream(pfad)) as ReadableStream<Uint8Array>;
  return new Response(strom, { headers: kopfzeilen });
}

export function GET(_anfrage: Request, props: Props) {
  return antworten(props, false);
}

export function HEAD(_anfrage: Request, props: Props) {
  return antworten(props, true);
}
