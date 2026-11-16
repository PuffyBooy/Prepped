import type { NextConfig } from "next";

const produktion = process.env.NODE_ENV === "production";

/**
 * Content-Security-Policy: Die Seite lädt nur Dateien vom eigenen Server (Schriften, KaTeX, Bilder).
 * Nichts von Google, keine fremden Skripte. 'unsafe-inline' ist nötig, weil Next.js und die Lernseiten
 * eingebettete Skripte/Styles verwenden. Im Entwicklungsmodus braucht Next.js zusätzlich eval und WebSocket.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${produktion ? "" : " 'unsafe-eval'"}`,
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
  "form-action 'self'",
  ...(produktion ? ["upgrade-insecure-requests"] : []),
].join("; ");

const nextConfig: NextConfig = {
  // Wir verwenden das klassische Modell: jede Seite wird bei jedem Aufruf frisch
  // am Server erzeugt. Das ist einfacher und passt, weil fast alles vom Login abhängt.
  cacheComponents: false,
  // Native Bibliothek für Passwort-Hashing nicht in den Bundle packen
  serverExternalPackages: ["@node-rs/argon2"],
  poweredByHeader: false,
  experimental: {
    // Mitschriften dürfen bis 25 MB groß sein. proxy.ts liest bei jeder Anfrage mit und
    // würde größere Uploads sonst stillschweigend abschneiden (Standard: 10 MB).
    proxyClientMaxBodySize: "30mb",
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
          { key: "Content-Security-Policy", value: csp },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          ...(produktion ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }] : []),
        ],
      },
    ];
  },
};

export default nextConfig;
