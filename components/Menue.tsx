"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Aufklapp-Menü auf Basis von <details>. Schließt sich automatisch,
 * wenn man woanders hinklickt oder eine neue Seite öffnet.
 */
export default function Menue({ titel, label, klein, children }: { titel: React.ReactNode; label?: string; klein?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const pfad = usePathname();

  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [pfad]);

  useEffect(() => {
    function klick(e: MouseEvent) {
      if (ref.current?.open && !ref.current.contains(e.target as Node)) ref.current.open = false;
    }
    function taste(e: KeyboardEvent) {
      if (e.key === "Escape" && ref.current?.open) ref.current.open = false;
    }
    // Klicks im Themen-iframe kommen hier nicht an – darum auch beim Verlassen des Fensters schließen
    function blur() {
      if (ref.current?.open) ref.current.open = false;
    }
    document.addEventListener("click", klick);
    document.addEventListener("keydown", taste);
    window.addEventListener("blur", blur);
    return () => {
      document.removeEventListener("click", klick);
      document.removeEventListener("keydown", taste);
      window.removeEventListener("blur", blur);
    };
  }, []);

  return (
    <details className={klein ? "menue menue-klein" : "menue"} ref={ref}>
      <summary aria-label={label}>{titel}</summary>
      {children}
    </details>
  );
}
