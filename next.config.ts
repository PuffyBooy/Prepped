import type { NextConfig } from "next";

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
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
