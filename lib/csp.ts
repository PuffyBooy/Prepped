/**
 * Content-Security-Policy der App-Seiten (gesetzt in proxy.ts, pro Anfrage neu).
 *
 * Skripte: nur vom eigenen Server ('self') und eingebettete Skripte mit dem Nonce dieser Anfrage. Next.js versieht
 * seine eigenen eingebetteten Skripte automatisch damit (es liest den Nonce aus dem CSP-Header der Anfrage).
 * Ein eingeschleustes <script> oder onerror="…" hat den Nonce nicht und läuft darum nicht – auch wenn irgendwo
 * einmal HTML durchrutschen sollte.
 *
 * Styles bleiben 'unsafe-inline' (React setzt style-Attribute; CSS kann kein Skript ausführen).
 * Die Lernseiten aus dem Inhalte-Ordner (/api/inhalt/…) haben eine eigene Regel in ihrer Route.
 */
export function cspFuer(nonce: string, produktion = process.env.NODE_ENV === "production") {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'${produktion ? "" : " 'unsafe-eval'"}`,
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src 'self'${produktion ? "" : " ws: wss:"}`,
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    // YouTube/Vimeo nur in Lernseiten und erst nach einem Klick (siehe components/bloecke)
    "frame-src 'self' https://www.youtube-nocookie.com https://player.vimeo.com",
    "frame-ancestors 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    // Bezahlen (lib/zahlung-stripe.ts): Formular auf /eltern/plus leitet ohne JavaScript per 303 zur Stripe-Kasse bzw. zum Kundenportal
    "form-action 'self' https://checkout.stripe.com https://billing.stripe.com",
    // Nur wenn die Seite selbst über https läuft: Im Testlauf (http://localhost) würde WebKit sonst CSS und
    // Skripte auf https umschreiben und die Seite käme ungestylt und ohne JavaScript an (Chromium tut das bei localhost nicht).
    ...(produktion && !nurHttp() ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

/** Läuft die App ausdrücklich über einfaches http (Testlauf auf localhost)? */
function nurHttp() {
  return /^http:\/\//i.test(process.env.BETTER_AUTH_URL ?? "");
}

/** Zufälliger Nonce (128 Bit, Base64) – funktioniert in Node und im Edge-Laufzeitsystem. */
export function neuerNonce() {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return btoa(String.fromCharCode(...b));
}

/**
 * Lernseiten aus dem Inhalte-Ordner (/api/inhalt/…): Diese HTML-Dateien kommen aus dem Repository bzw. vom
 * Betreiber des Servers, nie von Nutzern (die App schreibt dort nichts hin). Sie brauchen eingebettete Skripte
 * für ihre Übungen, darum hier 'unsafe-inline' – sonst alles wie bei den App-Seiten.
 */
export function cspLernseite(produktion = process.env.NODE_ENV === "production") {
  return cspFuer("x", produktion).replace(/'nonce-x'/, "'unsafe-inline'").replace("script-src-attr 'none'", "script-src-attr 'unsafe-inline'");
}
