"use client";
import { useEffect } from "react";
import { funktionGenutzt, nutzungEreignis, sucheGemeldet, type EinladeWeg, type NutzungEreignisse, type NutzungFunktion, type SuchBereich } from "@/lib/browser/nutzung";

/**
 * Kleine Messpunkte (lib/browser/nutzung.ts) für Server-Seiten – ohne Einwilligung passiert nichts.
 *   FunktionGenutzt – „funktion_genutzt“ beim Anzeigen (je Funktion und Seite einmal)
 *   SucheGemeldet   – Ergebnis einer Suche (nur Zahl der Wörter und Treffer, nie der Suchtext)
 *   TeilenLink      – Link, der beim Klick „einladung_geteilt“ meldet (z. B. WhatsApp)
 */
export function FunktionGenutzt({ funktion }: { funktion: NutzungFunktion }) {
  useEffect(() => funktionGenutzt(funktion), [funktion]);
  return null;
}

/** Mit key={Suchtext} einsetzen, damit jede neue Suche zählt */
export function SucheGemeldet({ bereich, woerter, treffer }: { bereich: SuchBereich; woerter: number; treffer: number }) {
  useEffect(() => sucheGemeldet(bereich, woerter, treffer), [bereich, woerter, treffer]);
  return null;
}

export function TeilenLink({ weg, ort, ...a }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { weg: EinladeWeg; ort: NutzungEreignisse["einladung_geteilt"]["ort"] }) {
  return <a {...a} onClick={() => nutzungEreignis("einladung_geteilt", { weg, ort })} />;
}
