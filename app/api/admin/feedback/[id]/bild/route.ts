/**
 * Bild zu einem Feedback (GET /api/admin/feedback/<id>/bild) – nur für den Admin (Etappe 3c, lib/feedback.ts).
 * Nur PNG, JPEG oder WebP (beim Hochladen geprüft), nie SVG; ausgeliefert ohne Zwischenspeichern.
 */
import fs from "node:fs/promises";
import { feedbackBildPfad, feedbackZuId } from "@/lib/feedback";
import { nutzerLesen } from "@/lib/session";

const nein = (status = 404) => new Response(status === 403 ? "Nicht erlaubt" : "Nicht gefunden", { status, headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" } });

export async function GET(_anfrage: Request, { params }: { params: Promise<{ id: string }> }) {
  const ich = await nutzerLesen();
  if (!ich || ich.rolle !== "admin" || ich.ansichtVon) return nein(403);
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) return nein();
  const f = await feedbackZuId(Number(id));
  const datei = f?.bild ? feedbackBildPfad(f.bild) : null;
  if (!datei) return nein();
  const inhalt = await fs.readFile(datei.pfad).catch(() => null);
  if (!inhalt) return nein();
  return new Response(new Uint8Array(inhalt), {
    headers: {
      "content-type": datei.typ,
      "content-length": String(inhalt.length),
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "content-disposition": "inline",
      "content-security-policy": "default-src 'none'; sandbox",
    },
  });
}
