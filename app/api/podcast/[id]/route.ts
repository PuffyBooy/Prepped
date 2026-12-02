/**
 * Podcast abspielen: GET /api/podcast/12 – nur für Angemeldete, die das Thema sehen dürfen.
 * Mit „Range“, damit man im Player springen kann (Kapitel, Zurückspulen).
 */
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { idAusText } from "@/lib/eingaben";
import { podcastNachId, podcastPfad, themaFuer } from "@/lib/podcast";
import { nutzerLesen } from "@/lib/session";
import { plusGrund } from "@/lib/plaene";
import { seiteLesen } from "@/lib/stoff";
import { funktionApiSperre } from "@/lib/funktion-pflicht";

export async function GET(anfrage: Request, { params }: { params: Promise<{ id: string }> }) {
  const ich = await nutzerLesen();
  if (!ich) return new Response("Bitte melde dich an.", { status: 401 });
  const sperre = await funktionApiSperre("podcast");
  if (sperre) return sperre;
  // Etappe 3: Podcasts und Hörfassungen anhören ist Plus (lib/plaene.ts)
  const plus = await plusGrund(ich, "podcast");
  if (plus) return new Response(plus, { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const id = idAusText((await params).id);
  const p = id ? await podcastNachId(id) : null;
  if (!p?.datei || !(await themaFuer(ich, p.themaId))) return new Response("Nicht gefunden.", { status: 404 });
  // Hörfassung einer Lernseite: Schüler:innen nur, wenn die Seite freigegeben ist
  if (p.seiteId > 0 && ich.rolle === "mitglied" && !(await seiteLesen(p.seiteId))?.sichtbar) return new Response("Nicht gefunden.", { status: 404 });
  const pfad = podcastPfad(p.datei);
  let groesse: number;
  try {
    groesse = (await stat(pfad)).size;
  } catch {
    return new Response("Datei fehlt.", { status: 404 });
  }
  const kopf: Record<string, string> = {
    "Content-Type": "audio/mpeg",
    "Content-Disposition": `inline; filename="podcast-${p.id}.mp3"`,
    "Cache-Control": "private, max-age=3600",
    "X-Content-Type-Options": "nosniff",
    "Accept-Ranges": "bytes",
    "Content-Security-Policy": "default-src 'none'; sandbox",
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
