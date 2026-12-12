"use client";

/** „Drucken oder als PDF sichern“ auf Impressum und Datenschutz (Text aus components/oeffentlich/texte-rechtliches.ts) */
export default function Drucken({ text }: { text: string }) {
  return (
    <button className="o-drucken" type="button" onClick={() => window.print()}>
      {text}
    </button>
  );
}
