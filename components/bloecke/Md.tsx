"use client";

import "katex/dist/katex.min.css";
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
export default function Md({ text, inline = false, kiAntwort = false }: { text: string; inline?: boolean; kiAntwort?: boolean }) {
  if (!text.trim()) return null;
  return (
    <div className={inline ? "md md-inline" : "md"}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: "ignore" }]]}
        components={{
          a: ({ href, children }) =>
            kiAntwort ? (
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
