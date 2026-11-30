/**
 * Mitschrift herunterladen: GET /api/mitschriften/<id> – für den Admin, die Lehrkräfte des Kurses und (wenn sie in einer
 * Gruppe/Klasse geteilt wurde) deren Mitglieder (lib/gruppen.ts).
 * Wird immer als Download ausgeliefert (nie im Browser geöffnet), damit eine
 * hochgeladene Datei keinen Code auf unserer Seite ausführen kann.
 */
import { createReadStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { darfEinreichung } from "@/lib/einreichungen";
import { gruppeMitRechten } from "@/lib/gruppen";
import { mitschriftLesen, UPLOAD_ORDNER } from "@/lib/mitschriften";
import { nutzerLesen } from "@/lib/session";
import { idAusText } from "@/lib/eingaben";

type Kontext = { params: Promise<{ id: string }> };

export async function GET(_anfrage: Request, { params }: Kontext) {
  const ich = await nutzerLesen();
  if (!ich) return new Response("Nicht erlaubt", { status: 403 });
  const id = idAusText((await params).id);
  const m = id ? await mitschriftLesen(id) : null;
  const darf =
    m && ((ich.rolle !== "mitglied" && (await darfEinreichung(ich, m))) || (m.klasseId !== null && Boolean(await gruppeMitRechten(ich, m.klasseId))));
  // Schüler: wie früher „nicht erlaubt“, außer die Datei ist in einer ihrer Gruppen geteilt
  if (!m || !darf) return ich.rolle === "mitglied" ? new Response("Nicht erlaubt", { status: 403 }) : new Response("Nicht gefunden", { status: 404 });

  const pfad = path.join(UPLOAD_ORDNER, path.basename(m.datei));
  const info = await fs.stat(pfad).catch(() => null);
  if (!info) return new Response("Datei fehlt am Server", { status: 404 });

  const ascii = m.dateiname.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return new Response(Readable.toWeb(createReadStream(pfad)) as ReadableStream, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Length": String(info.size),
      "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(m.dateiname)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
