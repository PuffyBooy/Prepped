/** Admin: die bereitgelegte Datenbank-Sicherung herunterladen (GET /api/admin/backup?name=…). Wird protokolliert. */
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { grosseAktionErlaubt } from "@/lib/grosse-aktion";
import { protokollieren } from "@/lib/protokoll";
import { nutzerLesen } from "@/lib/session";
import { backupDownloadPfad } from "@/lib/system";

export async function GET(anfrage: Request) {
  const ich = await nutzerLesen();
  if (!ich || ich.rolle !== "admin" || ich.ansichtVon) return new Response("Nicht erlaubt", { status: 403 });
  // die ganze Datenbank = große Aktion: Pflicht-2FA (lib/grosse-aktion.ts). Der Knopf fragt vorher.
  if (!(await grosseAktionErlaubt(ich))) return new Response("Bitte bestätige den Download zuerst mit deinem Zwei-Faktor-Code (Admin → System).", { status: 403 });
  const name = new URL(anfrage.url).searchParams.get("name") ?? "";
  const pfad = backupDownloadPfad(name);
  const info = pfad ? await stat(pfad).catch(() => null) : null;
  if (!pfad || !info) return new Response("Nicht gefunden", { status: 404 });
  await protokollieren("warnung", "system", `Datenbank-Sicherung ${name} heruntergeladen`, { id: ich.id, name: ich.benutzername });
  return new Response(Readable.toWeb(createReadStream(pfad)) as ReadableStream, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Length": String(info.size),
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
