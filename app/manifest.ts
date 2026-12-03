import type { MetadataRoute } from "next";

/**
 * Prepped lässt sich am Handy „zum Startbildschirm hinzufügen“ und startet dann wie eine App (ohne Browser-Leiste).
 * Etappe 17: Offline-Seite und gespeicherte Lernseiten über public/sw.js (lib/app-dienst.ts), Hinweis components/AppHinweis.tsx.
 * Sacré Coeur läuft als eigene Installation (Zweig sacre-coeur, eigene Adresse) – dieses Manifest gilt dort nicht.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Prepped",
    short_name: "Prepped",
    description: "Lernen für die nächste Prüfung: Stoff, Lernkarten, Übungen, Abgaben und ein KI-Tutor.",
    lang: "de-AT",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    categories: ["education"],
    background_color: "#f2f2ec",
    theme_color: "#f2f2ec",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
    shortcuts: [
      { name: "Abgaben", url: "/abgaben" },
      { name: "Prüfungen", url: "/pruefungen" },
      { name: "Meine Kurse", url: "/kurse" },
    ],
  };
}
