/**
 * Die offizielle Formelsammlung (PDF) ausliefern – nur für angemeldete Personen. ?download=1 zum Herunterladen.
 * Gleiche Schutz-Header wie beim Material (app/api/material/[id]/route.ts).
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { FORMELSAMMLUNG } from "@/lib/formelsammlung";
import { nutzerLesen } from "@/lib/session";
import { funktionApiSperre } from "@/lib/funktion-pflicht";

export async function GET(anfrage: Request) {
  const sperre = await funktionApiSperre("formelsammlung");
  if (sperre) return sperre;
  if (!(await nutzerLesen())) return new Response("Bitte melde dich an.", { status: 401 });
  let daten: Buffer;
  try {
    daten = await readFile(path.join(process.cwd(), FORMELSAMMLUNG.datei));
  } catch {
    return new Response("Datei fehlt.", { status: 404 });
  }
  const download = new URL(anfrage.url).searchParams.has("download");
  return new Response(new Uint8Array(daten), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${FORMELSAMMLUNG.dateiname}"`,
      "Content-Length": String(daten.length),
      "Cache-Control": "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
