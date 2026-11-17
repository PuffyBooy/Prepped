/** Besucherstatistik (POST /api/besuch) – nur, wenn „Statistik“ im Cookie-Banner erlaubt ist. */
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { besuch } from "@/lib/db/schema";
import { BESUCHER_COOKIE, COOKIE_WAHL, wahlLesen } from "@/lib/cookie-wahl";
import { nutzerLesen } from "@/lib/session";
import { heuteInWien } from "@/lib/zeit";
import { bremse, ipAusHeadern, zuVieleAnfragen } from "@/lib/versuchsbremse";

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse/i;

function geraet(ua: string) {
  if (/ipad|tablet/i.test(ua)) return "Tablet";
  if (/mobi|android|iphone/i.test(ua)) return "Handy";
  return "Computer";
}

export async function POST(anfrage: Request) {
  // ohne Login erreichbar und schreibt in die Datenbank: pro IP begrenzen
  const warten = bremse("besuch", ipAusHeadern(anfrage.headers));
  if (warten) return zuVieleAnfragen(warten, false);
  const glas = await cookies();
  if (!wahlLesen(glas.get(COOKIE_WAHL)?.value)?.statistik) return new Response(null, { status: 204 });
  const ua = anfrage.headers.get("user-agent") ?? "";
  if (BOT.test(ua)) return new Response(null, { status: 204 });
  let daten: { pfad?: unknown; quelle?: unknown };
  try {
    daten = JSON.parse(await anfrage.text());
  } catch {
    return new Response(null, { status: 400 });
  }
  const pfad = typeof daten.pfad === "string" ? daten.pfad.slice(0, 200) : "";
  if (!pfad.startsWith("/") || pfad.startsWith("/admin") || pfad.startsWith("/api")) return new Response(null, { status: 204 });
  // Quelle: nur der Name der Seite, von der jemand kam (ohne Pfad), und nicht die eigene
  let quelle = "";
  try {
    const q = typeof daten.quelle === "string" && daten.quelle ? new URL(daten.quelle) : null;
    if (q && q.host !== new URL(anfrage.url).host && q.host !== anfrage.headers.get("host")) quelle = q.hostname.replace(/^www\./, "").slice(0, 100);
  } catch {}

  let besucher = glas.get(BESUCHER_COOKIE)?.value ?? "";
  const neu = !/^[a-f0-9]{24}$/.test(besucher);
  if (neu) besucher = randomBytes(12).toString("hex");
  const ich = await nutzerLesen().catch(() => null);
  await db.insert(besuch).values({ tag: heuteInWien(), pfad: pfad.split("?")[0], besucher, neu, quelle, geraet: geraet(ua), angemeldet: Boolean(ich) });
  if (neu) {
    glas.set(BESUCHER_COOKIE, besucher, { maxAge: 60 * 60 * 24 * 365, sameSite: "lax", httpOnly: true, secure: new URL(anfrage.url).protocol === "https:", path: "/" });
  }
  return new Response(null, { status: 204 });
}

/** Einwilligung zurückgezogen: Besucher-Cookie löschen */
export async function DELETE() {
  (await cookies()).delete(BESUCHER_COOKIE);
  return new Response(null, { status: 204 });
}
