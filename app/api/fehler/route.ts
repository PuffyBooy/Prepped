/**
 * Fehler aus dem Browser (components/FehlerMelder.tsx) → Fehler-Sammler (lib/fehler-sammler.ts). Ohne Login
 * erreichbar (auch Fehler auf der Login-Seite zählen), pro IP gebremst, Größen begrenzt. Ohne DSN: nichts.
 * In proxy.ts ausgenommen.
 */
import { fehlerMelden } from "@/lib/fehler-sammler";
import { ipAusHeadern, versuchErlaubt } from "@/lib/versuchsbremse";

export const dynamic = "force-dynamic";

const kurz = (w: unknown, n: number) => (typeof w === "string" ? w.slice(0, n) : undefined);

export async function POST(anfrage: Request) {
  if (!versuchErlaubt("browserfehler:" + ipAusHeadern(anfrage.headers), 20, 10)) return new Response(null, { status: 204 });
  const roh = await anfrage.text().catch(() => "");
  if (!roh || roh.length > 20_000) return new Response(null, { status: 204 });
  let j: Record<string, unknown>;
  try {
    j = JSON.parse(roh);
  } catch {
    return new Response(null, { status: 204 });
  }
  const text = kurz(j.text, 1000);
  if (!text) return new Response(null, { status: 204 });
  await fehlerMelden({
    quelle: "browser",
    art: kurz(j.art, 100) || "Error",
    text,
    stack: kurz(j.stack, 8000),
    pfad: kurz(j.pfad, 300),
    nummer: kurz(j.nummer, 40),
    browser: anfrage.headers.get("user-agent")?.slice(0, 300),
  });
  return new Response(null, { status: 204 });
}
