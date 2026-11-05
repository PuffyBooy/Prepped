"use client";
import { useEffect, useRef } from "react";
import { aktuellerFarbmodus, farbmodusAnwenden } from "@/components/FarbmodusKnopf";

/**
 * Zeigt die HTML-Datei des Themas in einem <iframe> an.
 * Vorteil: Styles und Skripte der Themen-Seite können die restliche Seite
 * nicht stören, und die Seite funktioniert genau wie als einzelne Datei.
 * Hell/Dunkel wird an die Themen-Seite weitergegeben (data-theme).
 */
export default function ThemenRahmen({ src, titel }: { src: string; titel: string }) {
  const ref = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const rahmen = ref.current;
    if (!rahmen) return;
    function anwenden() {
      const doc = rahmen?.contentDocument;
      if (doc?.documentElement) farbmodusAnwenden(doc, aktuellerFarbmodus());
    }
    rahmen.addEventListener("load", anwenden);
    window.addEventListener("farbmodus", anwenden);
    anwenden();
    return () => {
      rahmen.removeEventListener("load", anwenden);
      window.removeEventListener("farbmodus", anwenden);
    };
  }, []);

  return <iframe ref={ref} src={src} title={titel} className="thema-rahmen" />;
}
