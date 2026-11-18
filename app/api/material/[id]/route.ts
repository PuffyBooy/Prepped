/**
 * Material ausliefern: GET /api/material/12 (Bild/Video/PDF im Browser), ?download=1 zum Herunterladen.
 * Videos unterstützen „Range“, damit man vor- und zurückspulen kann.
 */
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { darfMaterialSehen, materialLesen, materialPfad } from "@/lib/material";
import { nutzerLesen } from "@/lib/session";
import { idAusText } from "@/lib/eingaben";

export async function GET(anfrage: Request, { params }: { params: Promise<{ id: string }> }) {
  const ich = await nutzerLesen();
  if (!ich) return new Response("Bitte melde dich an.", { status: 401 });
  const id = idAusText((await params).id);
  const m = id ? await materialLesen(id) : null;
  if (!m || !m.datei || !(await darfMaterialSehen(ich, m))) return new Response("Nicht gefunden.", { status: 404 });
  const pfad = materialPfad(m);
  let groesse: number;
  try {
    groesse = (await stat(pfad)).size;
  } catch {
    return new Response("Datei fehlt.", { status: 404 });
  }
  const download = new URL(anfrage.url).searchParams.has("download");
  // Nur Bilder, PDF, Videos und Audio im Browser anzeigen; alles andere immer herunterladen
  const anzeigbar = /^(image\/(jpeg|png|webp|gif)|application\/pdf|video\/|audio\/)/.test(m.typ);
  const ascii = m.dateiname.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "");
  const kopf: Record<string, string> = {
    "Content-Type": anzeigbar ? m.typ : "application/octet-stream",
    "Content-Disposition": `${download || !anzeigbar ? "attachment" : "inline"}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(m.dateiname)}`,
    "Cache-Control": "private, max-age=300",
    "X-Content-Type-Options": "nosniff",
    "Accept-Ranges": "bytes",
    "Content-Security-Policy": "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; sandbox",
  };
  const range = /^bytes=(\d*)-(\d*)$/.exec(anfrage.headers.get("range") ?? "");
  if (range && (range[1] || range[2])) {
    let start = range[1] ? Number(range[1]) : Math.max(0, groesse - Number(range[2]));
    let ende = range[1] && range[2] ? Number(range[2]) : groesse - 1;
    ende = Math.min(ende, groesse - 1);
    start = Math.max(0, start);
    if (start > ende) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${groesse}` } });
    return new Response(Readable.toWeb(createReadStream(pfad, { start, end: ende })) as ReadableStream, {
      status: 206,
      headers: { ...kopf, "Content-Range": `bytes ${start}-${ende}/${groesse}`, "Content-Length": String(ende - start + 1) },
    });
  }
  return new Response(Readable.toWeb(createReadStream(pfad)) as ReadableStream, { headers: { ...kopf, "Content-Length": String(groesse) } });
}
