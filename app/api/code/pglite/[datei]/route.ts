/**
 * SQL im Browser (SQL-Übung, ER-Diagramm; Schalter sql_uebung, er_diagramm): die Dateien von PGlite aus
 * node_modules/@electric-sql/pglite/dist – vom eigenen Server statt von einem CDN. Nur Dateien nach pgliteTyp().
 * Sonst wie app/api/code/pyodide/[datei]/route.ts (CORS „*“, CORP cross-origin, ohne Login; PGlite ist Apache-2.0).
 */
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pgliteTyp } from "@/lib/code/sandbox";

type Props = { params: Promise<{ datei: string }> };

const ORDNER = path.join(process.cwd(), "node_modules", "@electric-sql", "pglite", "dist");

async function antworten({ params }: Props, kopf: boolean): Promise<Response> {
  const { datei } = await params;
  const typ = pgliteTyp(datei);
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
