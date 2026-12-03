"use client";

import "katex/dist/katex.min.css";
import dynamic from "next/dynamic";

/** Markdown und KaTeX erst laden, wenn wirklich etwas anzuzeigen ist (eigener Programmteil, components/bloecke/MdInhalt.tsx) */
const laden = () => import("./MdInhalt");
const MdInhalt = dynamic(laden);

/** Schon vorher laden, z. B. beim Öffnen des Tutors – dann erscheint die erste Antwort ohne Wartezeit */
export function mdVorladen() {
  void laden().catch(() => {});
}

/**
 * Markdown mit Formeln ($x^2$, $$\int …$$) und Tabellen. Rohes HTML wird nicht ausgeführt (sicher für Texte von
 * Lehrkräften und der KI). Links öffnen in einem neuen Tab.
 *
 * `kiAntwort`: Text, den die KI geschrieben hat (Tutor). Er gilt als nicht vertrauenswürdig – ein manipuliertes Dokument
 * könnte die KI dazu bringen, einen Phishing-Link auszugeben. Links werden darum nicht klickbar, sondern als Text mit
 * Ziel-Adresse gezeigt.
 */
export default function Md({ text, inline = false, kiAntwort = false }: { text: string; inline?: boolean; kiAntwort?: boolean }) {
  if (!text.trim()) return null;
  return <MdInhalt text={text} inline={inline} kiAntwort={kiAntwort} />;
}
