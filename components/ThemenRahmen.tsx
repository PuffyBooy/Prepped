"use client";
import { useEffect, useRef } from "react";
import { aktuellerFarbmodus, farbmodusAnwenden } from "@/components/FarbmodusKnopf";
import { umfrageAnfragen } from "@/components/umfrage/umfrage-client";
import { funktionGenutzt, nutzungEreignis } from "@/lib/browser/nutzung";

/**
 * Zeigt die HTML-Datei des Themas in einem <iframe> an.
 * Vorteil: Styles und Skripte der Themen-Seite können die restliche Seite
 * nicht stören, und die Seite funktioniert genau wie als einzelne Datei.
 * Hell/Dunkel wird an die Themen-Seite weitergegeben (data-theme).
 * umfrage: Aktives Feedback (lib/umfragen.ts) – bei Lernkarten-Seiten nach „Runde geschafft!“ vielleicht kurz fragen.
 */
export default function ThemenRahmen({ src, titel, umfrage }: { src: string; titel: string; umfrage?: { bezug: string; fach?: string } }) {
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

  // Aktives Feedback: Lernkarten-Seite (#karte, #faecher) – wird „#ende“ sichtbar, ist eine Runde geschafft
  const umfrageBezug = umfrage?.bezug;
  const umfrageFach = umfrage?.fach;
  useEffect(() => {
    const rahmen = ref.current;
    if (!rahmen || !umfrageBezug) return;
    let beobachter: MutationObserver | null = null;
    function beobachten() {
      beobachter?.disconnect();
      beobachter = null;
      const doc = rahmen?.contentDocument;
      const ende = doc?.getElementById("ende");
      if (!doc || !ende || !doc.getElementById("karte") || !doc.getElementById("faecher")) return;
      // Nutzungsmessung: Lernkarten-Seite geöffnet; „#ende“ sichtbar = Runde geschafft (Lern-Erfolg)
      funktionGenutzt("karteikarten");
      let warVersteckt = ende.hidden;
      beobachter = new MutationObserver(() => {
        if (warVersteckt && !ende.hidden) {
          umfrageAnfragen("lernkarten", { bezug: umfrageBezug, fach: umfrageFach, verzoegerung: 1200 });
          nutzungEreignis("lern_erfolg", { art: "karteikarten", fach: umfrageFach });
        }
        warVersteckt = ende.hidden;
      });
      beobachter.observe(ende, { attributes: true, attributeFilter: ["hidden"] });
    }
    rahmen.addEventListener("load", beobachten);
    beobachten();
    return () => {
      rahmen.removeEventListener("load", beobachten);
      beobachter?.disconnect();
    };
  }, [umfrageBezug, umfrageFach]);

  return <iframe ref={ref} src={src} title={titel} className="thema-rahmen" />;
}
