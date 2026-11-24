import "server-only";
import { MATERIAL_TYPEN, materialLesen } from "@/lib/material";
import { endung } from "@/lib/mitschriften";
import { auszugAusfuehren, pdfNachUpload } from "@/lib/pdf-auszug";
import { protokollieren } from "@/lib/protokoll";
import type { AktuellerNutzer } from "@/lib/session";
import { transkriptAusfuehren, transkriptBereit, transkriptVormerken } from "@/lib/transkript";
import { verkleinernEinreihen } from "@/lib/verkleinern";

/**
 * Nach einem fertigen Material-Upload (am Stück oder in Teilen): Protokoll, Videos und Fotos verkleinern (später, im
 * Hintergrund), Transkript für Videos, große PDFs aufbereiten. War dieselbe Datei schon da (lib/material.ts), ist das
 * meiste davon schon erledigt und wird nicht nochmal gemacht.
 */
export async function nachDemHochladen(id: number, name: string, themaId: string | null, ich: AktuellerNutzer): Promise<string> {
  await protokollieren("info", "stoff", `Material hochgeladen: „${name}“${themaId ? ` (${themaId})` : ""}`, { id: ich.id, name: ich.benutzername });
  const m = await materialLesen(id);
  if (m?.datei && m.verkleinernStatus === "") await verkleinernEinreihen(m.datei).catch((e) => console.warn("[verkleinern] nicht eingereiht:", e));
  if (m?.transkriptStatus === "fertig") return `„${name}“ ist hochgeladen. Dieses Video war schon da – das Transkript ist gleich fertig.`;
  if (m?.auszugStatus === "fertig") return `„${name}“ ist hochgeladen. Dieses PDF war schon da – es ist schon für die KI aufbereitet.`;
  // Videos: im Hintergrund transkribieren (Admin → Einstellungen → Material & Videos)
  if (MATERIAL_TYPEN[endung(name)]?.art === "video" && (await transkriptBereit())) {
    await transkriptVormerken(id);
    await transkriptAusfuehren(id);
    return `„${name}“ ist hochgeladen. Das Transkript wird im Hintergrund erstellt.`;
  }
  // große PDFs: einmal in Teilen für die KI aufbereiten (lib/pdf-auszug.ts)
  if (endung(name) === "pdf" && (await pdfNachUpload(id))) {
    await auszugAusfuehren(id);
    return `„${name}“ ist hochgeladen. Das PDF ist groß – die KI bereitet es im Hintergrund für den Seitenbau auf.`;
  }
  return `„${name}“ ist hochgeladen.`;
}
