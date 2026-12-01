/**
 * Logo einer offiziellen Schule (GET /api/schulen/<id>/logo?v=…) – für die öffentliche Schulseite und die Kopfzeile.
 * Ohne Login erreichbar (proxy.ts). Nur PNG, JPEG oder WebP (beim Hochladen geprüft, lib/schul-verwaltung.ts), nie SVG.
 * Inoffizielle Schulen haben kein Logo: 404.
 */
import fs from "node:fs/promises";
import { logoDatei } from "@/lib/schul-verwaltung";
import { schuleZuId } from "@/lib/schulen";

const nein = () => new Response("Nicht gefunden", { status: 404, headers: { "cache-control": "no-store", "x-content-type-options": "nosniff" } });

export async function GET(anfrage: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) return nein();
  const s = await schuleZuId(Number(id));
  if (!s || !s.offiziell || !s.logo) return nein();
  const datei = await logoDatei(s.id);
  if (!datei) return nein();
  const inhalt = await fs.readFile(datei.pfad);
  // mit ?v=… (neues Logo = neue Adresse) darf der Browser lange zwischenspeichern
  const mitVersion = new URL(anfrage.url).searchParams.has("v");
  return new Response(new Uint8Array(inhalt), {
    headers: {
      "content-type": datei.typ,
      "content-length": String(inhalt.length),
      "cache-control": mitVersion ? "public, max-age=2592000, immutable" : "public, max-age=3600",
      "x-content-type-options": "nosniff",
      "content-disposition": "inline",
      "content-security-policy": "default-src 'none'; sandbox",
    },
  });
}
