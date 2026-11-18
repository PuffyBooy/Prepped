/**
 * Liefert die Dateien eines Bereichs aus (vor allem index.html).
 * Nur für eingeloggte Nutzer! Ohne Login gibt es "401 Nicht eingeloggt".
 *
 * Adresse: /api/inhalt/<fach>/<thema>/<bereich>/index.html
 * (Bilder o. Ä. im selben Ordner funktionieren mit relativen Pfaden, z. B. <img src="bild.png">)
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { db } from "@/lib/db";
import { seitenaufruf } from "@/lib/db/schema";
import { bereichDateiPfad, bereichLesen } from "@/lib/inhalte";
import { nutzerLesen } from "@/lib/session";
import { inhaltOptionen } from "@/lib/zugang";
import { cspLernseite } from "@/lib/csp";

const DATEITYPEN: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".woff2": "font/woff2",
};

export async function GET(
  _anfrage: Request,
  { params }: { params: Promise<{ fach: string; thema: string; bereich: string; datei: string[] }> },
) {
  const nutzer = await nutzerLesen();
  if (!nutzer) return new Response("Nicht eingeloggt", { status: 401 });

  const { fach, thema, bereich, datei } = await params;
  const gefunden = await bereichLesen(fach, thema, bereich, await inhaltOptionen(nutzer));
  if (!gefunden) return new Response("Nicht gefunden", { status: 404 });

  const pfad = bereichDateiPfad(fach, thema, bereich, datei);
  const typ = pfad ? DATEITYPEN[path.extname(pfad).toLowerCase()] : undefined;
  if (!pfad || !typ) return new Response("Nicht gefunden", { status: 404 });

  let inhalt: Buffer;
  try {
    inhalt = await fs.readFile(pfad);
  } catch {
    return new Response("Nicht gefunden", { status: 404 });
  }

  // Ein Seitenaufruf zählt, wenn die Haupt-Datei des Bereichs geladen wird.
  if (datei.length === 1 && datei[0] === "index.html" && !nutzer.ansichtVon) {
    await db.insert(seitenaufruf).values({ userId: nutzer.id, themaId: gefunden.bereich.id });
  }

  // HTML-Seiten bekommen das gemeinsame Farbschema (public/prepped-inhalt.css) angehängt,
  // damit alle Inhaltsseiten wie die restliche Seite aussehen, ohne dass man sie einzeln ändert.
  const koerper = typ.startsWith("text/html") ? farbschemaEinbauen(inhalt.toString("utf8")) : new Uint8Array(inhalt);

  return new Response(koerper, {
    headers: {
      "Content-Type": typ,
      // nicht im Browser zwischenspeichern: sonst wird ein Aufruf nicht gezählt
      // und nach dem Abmelden wäre die Seite noch im Speicher
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      // darf nur innerhalb unserer eigenen Seite angezeigt werden
      "X-Frame-Options": "SAMEORIGIN",
      "Content-Security-Policy": cspLernseite(),
    },
  });
}

const FARBSCHEMA = '<link rel="stylesheet" href="/prepped-inhalt.css">';

/** Hängt das Farbschema als letztes Stylesheet in den <head> (oder an den Anfang, falls es keinen gibt). */
function farbschemaEinbauen(html: string): string {
  const ende = html.search(/<\/head\s*>/i);
  return ende >= 0 ? html.slice(0, ende) + FARBSCHEMA + html.slice(ende) : FARBSCHEMA + html;
}
