import type { MetadataRoute } from "next";

/** Prepped lässt sich am Handy „zum Startbildschirm hinzufügen“ und startet dann wie eine App (ohne Browser-Leiste). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Prepped",
    short_name: "Prepped",
    description: "Lernen für die nächste Prüfung: Stoff, Lernkarten, Übungen, Abgaben und ein KI-Tutor.",
    lang: "de-AT",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f2f2ec",
    theme_color: "#f2f2ec",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Abgaben", url: "/abgaben" },
      { name: "Prüfungen", url: "/pruefungen" },
      { name: "Meine Kurse", url: "/kurse" },
    ],
  };
}
