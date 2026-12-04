import { addIntegration, replayIntegration } from "@sentry/nextjs";

/**
 * Session-Replay (eigener Teil, damit der Code nur geladen wird, wenn diese Sitzung aufgenommen wird – lib/sentry-browser.ts).
 * Datenschutz: alle Texte und Eingaben maskiert, Bilder/Videos/Canvas/iframes blockiert, keine Inhalte von Anfragen.
 * Der Tunnel (/api/fehler → lib/sentry-saeubern.ts) entfernt zusätzlich Abfrage-Teile, Namen in Pfaden und E-Mails.
 */
export function replayDazu() {
  addIntegration(
    replayIntegration({
      maskAllText: true,
      maskAllInputs: true,
      blockAllMedia: true,
      // auch Attribute, in denen Namen stehen können
      maskAttributes: ["title", "placeholder", "aria-label", "aria-description", "alt", "value", "data-name"],
      networkDetailAllowUrls: [],
      networkCaptureBodies: false,
      // Lernseiten (eigenes iframe), Videos, Zeichenflächen
      block: ["iframe", "video", "canvas"],
    }),
  );
}
