/**
 * Abgeschotteter Rahmen für das Code-Feld (Schalter code_feld): Die Lernseite bettet ihn mit sandbox="allow-scripts"
 * ein und schickt ihm Code per postMessage. Aufbau und Sicherheitsregeln: lib/code/sandbox.ts.
 * Ohne Login und ohne Cookies (der Rahmen hat keine eigene Herkunft) – darum am Proxy vorbei (proxy.ts, matcher).
 */
import { herkunftAus, sandboxCsp, sandboxHtml } from "@/lib/code/sandbox";

export const dynamic = "force-dynamic";

export function GET(anfrage: Request) {
  const basis = `${herkunftAus(anfrage)}/api/code/pyodide/`;
  return new Response(sandboxHtml(basis), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": sandboxCsp(basis),
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
    },
  });
}
