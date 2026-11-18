/** Abgegebene Datei ansehen: nur die Person selbst und die Lehrkraft des Blatts (bzw. der Admin). */
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { abgabeDateiLesen, blattLesen, darfBlatt } from "@/lib/abgaben";
import { nutzerLesen } from "@/lib/session";
import { idAusText } from "@/lib/eingaben";

export async function GET(_anfrage: Request, { params }: { params: Promise<{ id: string }> }) {
  const ich = await nutzerLesen();
  if (!ich) return new Response("Bitte melde dich an.", { status: 401 });
  const id = idAusText((await params).id);
  const d = id ? await abgabeDateiLesen(id) : null;
  if (!d) return new Response("Nicht gefunden.", { status: 404 });
  const blatt = await blattLesen(d.blattId);
  const erlaubt = d.userId === ich.id || (blatt && (await darfBlatt(ich, blatt)));
  if (!erlaubt) return new Response("Nicht gefunden.", { status: 404 });
  try {
    await stat(d.pfad);
  } catch {
    return new Response("Datei fehlt.", { status: 404 });
  }
  const ascii = d.dateiname.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "");
  return new Response(Readable.toWeb(createReadStream(d.pfad)) as ReadableStream, {
    headers: {
      "Content-Type": d.typ,
      "Content-Disposition": `inline; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(d.dateiname)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
