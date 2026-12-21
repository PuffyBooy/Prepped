import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const produktion = process.env.NODE_ENV === "production";

// Content-Security-Policy: pro Anfrage mit Nonce in proxy.ts (lib/csp.ts); Lernseiten in ihrer Route.

const nextConfig: NextConfig = {
  // Wir verwenden das klassische Modell: jede Seite wird bei jedem Aufruf frisch
  // am Server erzeugt. Das ist einfacher und passt, weil fast alles vom Login abhängt.
  cacheComponents: false,
  // Native Bibliothek für Passwort-Hashing nicht in den Bundle packen
  // native Module nicht bündeln (argon2: Passwörter; transformers/onnxruntime: Bedeutungssuche, lib/bedeutung.ts)
  serverExternalPackages: ["@node-rs/argon2", "@huggingface/transformers", "onnxruntime-node", "sharp", "heic-decode", "libheif-js"],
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
  /** /fuer-firmen heißt seit Dezember 2026 /kooperationen (Anfrage-Thema bleibt über ?thema=firmen erreichbar) */
  async redirects() {
    return [{ source: "/fuer-firmen", destination: "/kooperationen", permanent: true }];
  },
  async rewrites() {
    return [{ source: "/@:benutzername", destination: "/profil/:benutzername" }];
  },
  async headers() {
    return [
      {
        // alles außer /api/code/ (Code-Feld, Schalter code_feld): der abgeschottete Rahmen und die Python-Dateien setzen ihre
        // Kopfzeilen selbst (lib/code/sandbox.ts) – die Python-Dateien muss der Rahmen ohne eigene Herkunft laden dürfen
        // (Cross-Origin-Resource-Policy), der Rahmen hat seine eigene CSP.
        source: "/:path((?!api/code/).*)",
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
        // Bilder für E-Mails (/mail/: System-Mails, /bilder/signatur/: E-Mail-Signatur) und Ratgeber-Bilder dürfen fremde
        // Seiten einbinden: Mail-Programme (Spark, Apple Mail, Outlook im Web …) zeigen die Mail in einer anderen Herkunft
        // an. Mit „same-origin“ von oben blockt der Browser das Bild, und der Empfänger sieht nur ein Fragezeichen.
        // Steht nach der Regel oben und überschreibt sie deshalb.
        source: "/:ordner(mail|bilder)/:pfad*",
        headers: [{ key: "Cross-Origin-Resource-Policy", value: "cross-origin" }],
      },
      {
        // Alles unter /api (auch Lernseiten und Dateien im Rahmen): selbst kein Mikrofon (überschreibt die Regel oben).
        // Achtung, das ist keine harte Grenze: Lernseiten laufen im iframe mit GLEICHER Herkunft und ohne sandbox – ein Skript
        // darin kann über window.parent die umgebende Prepped-Seite (microphone=self) benutzen. Der Browser fragt dann trotzdem
        // um Erlaubnis bzw. nutzt eine schon erteilte. Die Regel hält nur Inhalte ab, die sich nicht an die Elternseite wenden.
        source: "/api/:pfad((?!code/).*)",
        headers: [{ key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" }],
      },
      {
        // API-Antworten (JSON, Kalender, CSV …) sind keine Seiten: nichts laden, nirgends einbetten.
        // Ausgenommen: Routen, die Dateien oder Lernseiten zum Anzeigen ausliefern – die setzen ihre eigene Regel.
        source: "/api/:pfad((?!inhalt/|material/|abgaben/datei/|mitschriften/|formelsammlung|code/).*)",
        headers: [{ key: "Content-Security-Policy", value: "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'" }],
      },
    ];
  },
};

/**
 * Fehler-Sammler (Sentry, lib/sentry-server.ts / lib/sentry-browser.ts): Beim Bauen lädt @sentry/nextjs die Source Maps
 * hoch – damit Stacktraces in Sentry auf den echten Code zeigen – und legt das Release an (Git-Commit). Nur, wenn beim
 * Bauen SENTRY_AUTH_TOKEN, SENTRY_ORG und SENTRY_PROJECT gesetzt sind (.env.example → Fehler-Sammler); sonst wird ganz
 * normal ohne Source Maps gebaut. Hochgeladene Source Maps werden danach gelöscht – sie werden nie ausgeliefert.
 * Der Docker-Build hat kein .git: den Commit gibt scripts/deploy.sh als GIT_COMMIT mit (Dockerfile → SENTRY_RELEASE).
 */
const sentryToken = process.env.SENTRY_AUTH_TOKEN?.trim();
const sentryHochladen = Boolean(sentryToken && process.env.SENTRY_ORG && process.env.SENTRY_PROJECT);
const release = process.env.SENTRY_RELEASE?.trim() || process.env.GIT_COMMIT?.trim() || undefined;

export default withSentryConfig(nextConfig, {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: sentryHochladen ? sentryToken : undefined,
  // Sentry mit EU-Standort: https://de.sentry.io (Standard: sentry.io)
  sentryUrl: process.env.SENTRY_URL || undefined,
  silent: !sentryHochladen,
  telemetry: false,
  release: {
    name: release,
    create: sentryHochladen,
    finalize: sentryHochladen,
    // Commits verknüpfen („Suspect Commits“), nur mit SENTRY_REPO (z. B. alex/prepped) und GitHub-Integration in Sentry
    setCommits: sentryHochladen && release && process.env.SENTRY_REPO ? { repo: process.env.SENTRY_REPO, commit: release, ignoreMissing: true } : false,
  },
  sourcemaps: sentryHochladen ? { deleteSourcemapsAfterUpload: true } : { disable: true },
  // auch Code aus node_modules im Browser (Next.js, React) bekommt Source Maps
  widenClientFileUpload: true,
  // Seitennamen macht der Server (lib/sentry-saeubern.ts) aus den Routen – keine Routen-Liste im Browser-Code
  routeManifestInjection: false,
  // pg & Co. misst das SDK zur Laufzeit (instrumentation.ts startet es vor der Datenbank)
  buildTimeInstrumentation: false,
  bundleSizeOptimizations: { excludeDebugStatements: true, excludeReplayIframe: true, excludeReplayShadowDom: true },
});
