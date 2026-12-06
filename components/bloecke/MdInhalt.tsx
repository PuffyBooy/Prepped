"use client";

// Eigentliche Darstellung zu components/bloecke/Md.tsx (wird von dort erst bei Bedarf geladen – Markdown und KaTeX
// sind über 130 KB, die viele Seiten gar nicht brauchen, z. B. Lernseiten im Rahmen mit geschlossenem Tutor).
import Link from "next/link";
import { memo } from "react";
import { sichererPfad } from "@/lib/weiter";
import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";

/**
 * Markdown mit Formeln ($x^2$, $$\int …$$) und Tabellen. Rohes HTML wird nicht ausgeführt (sicher für Texte von
 * Lehrkräften und der KI). Links öffnen in einem neuen Tab.
 */
/**
 * `kiAntwort`: Text, den die KI geschrieben hat (Tutor). Er gilt als nicht vertrauenswürdig – ein manipuliertes Dokument
 * könnte die KI dazu bringen, einen Phishing-Link auszugeben. Links werden darum nicht klickbar, sondern als Text mit
 * Ziel-Adresse gezeigt.
 */
function MdInhalt({ text, inline = false, kiAntwort = false }: { text: string; inline?: boolean; kiAntwort?: boolean }) {
  return (
    <div className={inline ? "md md-inline" : "md"}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: "ignore" }]]}
        components={{
          a: ({ href, children }) =>
            // KI-Antworten: nur Links auf eigene Seiten sind anklickbar (z. B. [Abgaben](/abgaben)), fremde bleiben Text
            kiAntwort && href && sichererPfad(href) ? (
              <Link href={href} className="md-link-intern">
                {children}
              </Link>
            ) : kiAntwort ? (
              <span className="md-link-text">
                {children}
                {href && href !== String(children) ? ` (${href})` : ""}
              </span>
            ) : (
              <a href={href} target="_blank" rel="noopener noreferrer nofollow">
                {children}
              </a>
            ),
          img: () => null,
          table: ({ children }) => (
            <div className="tabelle-wrap">
              <table>{children}</table>
            </div>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

/**
 * Gemerkt: Markdown parsen und Formeln setzen kostet am Handy spürbar. Ohne memo lief das bei jedem Tastendruck im Tutor
 * (für alle Antworten im Verlauf), bei jedem Stück einer gestreamten Antwort und bei jeder Uhr-Sekunde neu.
 */
export default memo(MdInhalt);
