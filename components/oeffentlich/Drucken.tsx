"use client";

/** „Drucken oder als PDF sichern“ auf Impressum und Datenschutz */
export default function Drucken() {
  return (
    <button className="o-drucken" type="button" onClick={() => window.print()}>
      Drucken oder als PDF sichern
    </button>
  );
}
