import type { NextConfig } from "next";

const produktion = process.env.NODE_ENV === "production";

// Content-Security-Policy: pro Anfrage mit Nonce in proxy.ts (lib/csp.ts); Lernseiten in ihrer Route.

const nextConfig: NextConfig = {
  // Wir verwenden das klassische Modell: jede Seite wird bei jedem Aufruf frisch
  // am Server erzeugt. Das ist einfacher und passt, weil fast alles vom Login abhängt.
  cacheComponents: false,
  // Native Bibliothek für Passwort-Hashing nicht in den Bundle packen
  // native Module nicht bündeln (argon2: Passwörter; transformers/onnxruntime: Bedeutungssuche, lib/bedeutung.ts)
  serverExternalPackages: ["@node-rs/argon2", "@huggingface/transformers", "onnxruntime-node", "sharp"],
  poweredByHeader: false,
  experimental: {
    // proxy.ts liest bei jeder Anfrage mit und würde größere Formulare sonst stillschweigend abschneiden (Standard: 10 MB).
    // Datei-Uploads (Material, Mitschriften, Abgaben) laufen nicht mehr über den Proxy (dort ausgenommen, gestreamt);
    // übrig sind z. B. Schularbeitsplan auslesen und Fotos in Server-Funktionen.
    proxyClientMaxBodySize: "30mb",
  },
  /**
   * Sicherheits-Header für jede Antwort (README → „Sicherheits-Header“). Die Content-Security-Policy der Seiten kommt
   * pro Anfrage mit Nonce aus proxy.ts (lib/csp.ts); Dateien und Lernseiten setzen ihre eigene in der Route.
   */
  /** Etappe 8: /@lena.maier ist das Mini-Profil (app/profil/[benutzername]; „@“ geht als Ordnername nicht, das sind Slots) */
  async rewrites() {
    return [{ source: "/@:benutzername", destination: "/profil/:benutzername" }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Browser darf den Dateityp nicht erraten (sonst könnte eine „Textdatei“ als HTML/Skript laufen)
          { key: "X-Content-Type-Options", value: "nosniff" },
          // fremde Seiten erfahren nicht, von welcher Prepped-Seite jemand kommt
          { key: "Referrer-Policy", value: "same-origin" },
          // nur auf der eigenen Seite in einem Rahmen anzeigen (Schutz vor Clickjacking; Lernseiten laufen im eigenen iframe)
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // Kamera, Standort usw. braucht die Seite nicht. Mikrofon nur für die eigene Herkunft (Spracheingabe im Tutor) –
          // fremde eingebettete Inhalte dürfen es nicht anfragen.
          { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=(), payment=(), usb=(), browsing-topics=()" },
          // fremde Fenster bekommen keinen Zugriff auf dieses Fenster (window.opener)
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          // Dateien (Bilder, PDFs, Material) dürfen nur von der eigenen Seite eingebunden werden
          { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
          // keine Cross-Domain-Richtlinien für alte Plugins (Flash, PDF-Reader)
          { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
          // Browser merkt sich ein Jahr lang: diese Domain nur über HTTPS (nur in Produktion, lokal gibt es kein HTTPS)
          ...(produktion ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }] : []),
        ],
      },
      {
        // Alles unter /api (auch Lernseiten und Dateien im Rahmen): selbst kein Mikrofon (überschreibt die Regel oben).
        // Achtung, das ist keine harte Grenze: Lernseiten laufen im iframe mit GLEICHER Herkunft und ohne sandbox – ein Skript
        // darin kann über window.parent die umgebende Prepped-Seite (microphone=self) benutzen. Der Browser fragt dann trotzdem
        // um Erlaubnis bzw. nutzt eine schon erteilte. Die Regel hält nur Inhalte ab, die sich nicht an die Elternseite wenden.
        source: "/api/:pfad*",
        headers: [{ key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" }],
      },
      {
        // API-Antworten (JSON, Kalender, CSV …) sind keine Seiten: nichts laden, nirgends einbetten.
        // Ausgenommen: Routen, die Dateien oder Lernseiten zum Anzeigen ausliefern – die setzen ihre eigene Regel.
        source: "/api/:pfad((?!inhalt/|material/|abgaben/datei/|mitschriften/|formelsammlung).*)",
        headers: [{ key: "Content-Security-Policy", value: "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'" }],
      },
    ];
  },
};

export default nextConfig;
