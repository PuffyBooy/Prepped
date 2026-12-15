"use client";

import "katex/dist/katex.min.css";
import katex from "katex";

/**
 * Kurzer Text mit $…$-Formeln (Fragen, Optionen, Sätze, Quellen im Raum). Nur Text und Formeln, kein Markdown: die Texte
 * stehen in Knöpfen, Überschriften und Absätzen – Blöcke (<p>, <div>) darin brächen das HTML. KaTeX setzt die Formel
 * (escaped selbst, throwOnError aus), sonst bleibt alles reiner Text.
 */
export default function MatheText({ text }: { text: string }) {
  const teile = text.split(/(\$\$[^$]+\$\$|\$[^$\n]+\$)/g);
  return (
    <>
      {teile.map((t, i) => {
        const block = t.startsWith("$$") && t.endsWith("$$") && t.length > 4;
        const inline = !block && t.startsWith("$") && t.endsWith("$") && t.length > 2;
        if (!block && !inline) return t;
        const html = katex.renderToString(t.slice(block ? 2 : 1, block ? -2 : -1), { throwOnError: false, strict: "ignore", displayMode: false, output: "html" });
        return <span key={i} className="gl-formel" dangerouslySetInnerHTML={{ __html: html }} />;
      })}
    </>
  );
}
