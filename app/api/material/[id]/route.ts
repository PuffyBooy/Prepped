/**
 * Material ausliefern: GET /api/material/12 (Bild/Video/PDF im Browser), ?download=1 zum Herunterladen.
 * Videos unterstützen „Range“, damit man vor- und zurückspulen kann. Die Datei kann im Hintergrund durch eine verkleinerte
 * ersetzt werden (lib/verkleinern.ts): darum wird sie einmal geöffnet und nur aus diesem Stand gelesen, und das ETag sagt
 * dem Browser, wenn sich die Datei geändert hat (dann gibt es bei „If-Range“ die ganze neue Datei statt eines Stücks).
 */
import { open } from "node:fs/promises";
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
  let datei: Awaited<ReturnType<typeof open>>;
  let groesse: number;
  let etag: string;
  try {
    datei = await open(pfad, "r");
    const info = await datei.stat();
    groesse = info.size;
    etag = `"${info.ino.toString(36)}-${groesse.toString(36)}-${Math.floor(info.mtimeMs).toString(36)}"`;
  } catch {
    return new Response("Datei fehlt.", { status: 404 });
  }
  if (anfrage.headers.get("if-none-match") === etag) {
    await datei.close();
    return new Response(null, { status: 304, headers: { ETag: etag, "Cache-Control": "private, max-age=300" } });
  }
  const download = new URL(anfrage.url).searchParams.has("download");
  // Nur Bilder, PDF, Videos und Audio im Browser anzeigen; alles andere immer herunterladen
  const anzeigbar = /^(image\/(jpeg|png|webp|gif)|application\/pdf|video\/|audio\/)/.test(m.typ);
  // Text- und Code-Dateien (.txt, .md, .py, .html …): immer text/plain zum Herunterladen – nie als HTML/Skript (nosniff)
  const text = !anzeigbar && /^text\/plain\b/.test(m.typ);
  const ascii = m.dateiname.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "");
  const kopf: Record<string, string> = {
    "Content-Type": anzeigbar ? m.typ : text ? "text/plain; charset=utf-8" : "application/octet-stream",
    "Content-Disposition": `${download || !anzeigbar ? "attachment" : "inline"}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(m.dateiname)}`,
    "Cache-Control": "private, max-age=300",
    "X-Content-Type-Options": "nosniff",
    "Accept-Ranges": "bytes",
    ETag: etag,
    // PDFs zeigt der eingebaute Betrachter des Browsers an (auch eingebettet auf Lernseiten) – mit „sandbox“ oder
    // „default-src 'none'“ verweigern Chrome und Firefox ihn. Skripte in PDFs laufen dort ohnehin abgeschottet vom Rest der Seite.
    "Content-Security-Policy":
      m.typ === "application/pdf" ? "frame-ancestors 'self'" : "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; sandbox",
  };
  const range = /^bytes=(\d*)-(\d*)$/.exec(anfrage.headers.get("range") ?? "");
  // „If-Range“: nur ein Stück, wenn die Datei noch dieselbe ist – sonst die ganze (neue) Datei
  const ifRange = anfrage.headers.get("if-range");
  const stueckOk = !ifRange || ifRange === etag;
  if (range && (range[1] || range[2]) && stueckOk) {
    let start = range[1] ? Number(range[1]) : Math.max(0, groesse - Number(range[2]));
    let ende = range[1] && range[2] ? Number(range[2]) : groesse - 1;
    ende = Math.min(ende, groesse - 1);
    start = Math.max(0, start);
    if (start > ende) {
      await datei.close();
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${groesse}` } });
    }
    return new Response(Readable.toWeb(datei.createReadStream({ start, end: ende })) as ReadableStream, {
      status: 206,
      headers: { ...kopf, "Content-Range": `bytes ${start}-${ende}/${groesse}`, "Content-Length": String(ende - start + 1) },
    });
  }
  return new Response(Readable.toWeb(datei.createReadStream()) as ReadableStream, { headers: { ...kopf, "Content-Length": String(groesse) } });
}
