"use client";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";

/** Passt `href` (ohne #…) zur Seite? „/“ nur genau, sonst auch Unterseiten. */
export const passt = (pfad: string, href: string) => {
  const h = href.split("#")[0];
  return h === "/" ? pfad === "/" : pfad === h || pfad.startsWith(h + "/");
};

/**
 * Aufklapp-Menü der Kopfzeile (Lernen, Gruppen, Unterricht, Stoff, Konto).
 * Knopf mit aria-expanded; ↓/Enter/Leertaste öffnen und setzen den Fokus auf den ersten Eintrag, ↑/↓ wandern,
 * Esc schließt und gibt den Fokus an den Knopf zurück. Schließt auch bei Klick daneben, Tab hinaus, Seitenwechsel.
 * `hrefs`: die Ziele im Menü – liegt die Seite darunter, ist der Knopf markiert.
 */
export default function NavMenue({
  id,
  titel,
  label,
  hrefs = [],
  rechts,
  breit,
  children,
}: {
  id: string;
  titel: React.ReactNode;
  label?: string;
  hrefs?: string[];
  rechts?: boolean;
  breit?: boolean;
  children: React.ReactNode;
}) {
  const pfad = usePathname();
  const [offen, setOffen] = useState(false);
  const rahmen = useRef<HTMLDivElement>(null);
  const knopf = useRef<HTMLButtonElement>(null);
  const liste = useRef<HTMLDivElement>(null);
  const listeId = useId();
  const hier = hrefs.some((h) => passt(pfad, h));

  const eintraege = () => Array.from(liste.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? []);
  const zu = useCallback((fokusZurueck = false) => {
    setOffen(false);
    if (fokusZurueck) knopf.current?.focus();
  }, []);

  // beim Seitenwechsel schließen
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Menü soll nach dem Navigieren zu sein
  useEffect(() => setOffen(false), [pfad]);

  useEffect(() => {
    if (!offen) return;
    const klick = (e: MouseEvent) => {
      if (!rahmen.current?.contains(e.target as Node)) zu();
    };
    const taste = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        zu(true);
      }
    };
    // Klicks im Themen-iframe kommen hier nicht an – darum auch beim Verlassen des Fensters schließen
    const blur = () => zu();
    document.addEventListener("click", klick);
    document.addEventListener("keydown", taste);
    window.addEventListener("blur", blur);
    return () => {
      document.removeEventListener("click", klick);
      document.removeEventListener("keydown", taste);
      window.removeEventListener("blur", blur);
    };
  }, [offen, zu]);

  function knopfTaste(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOffen(true);
      // erst nach dem Aufklappen ist die Liste da
      requestAnimationFrame(() => {
        const alle = eintraege();
        (e.key === "ArrowUp" ? alle[alle.length - 1] : alle[0])?.focus();
      });
    }
  }

  function listeTaste(e: React.KeyboardEvent) {
    const alle = eintraege();
    const i = alle.indexOf(document.activeElement as HTMLElement);
    const ziel =
      e.key === "ArrowDown" ? alle[(i + 1) % alle.length] : e.key === "ArrowUp" ? alle[(i - 1 + alle.length) % alle.length] : e.key === "Home" ? alle[0] : e.key === "End" ? alle[alle.length - 1] : null;
    if (ziel) {
      e.preventDefault();
      ziel.focus();
    }
  }

  return (
    <div
      className={`nav-menue${breit ? " breit" : ""}`}
      ref={rahmen}
      data-menue={id}
      onBlur={(e) => {
        // Fokus hat das Menü verlassen (Tab weiter) → zu
        if (offen && e.relatedTarget && !rahmen.current?.contains(e.relatedTarget as Node)) zu();
      }}
    >
      <button
        type="button"
        ref={knopf}
        className={`nav-menue-knopf${hier ? " hier" : ""}`}
        aria-expanded={offen}
        aria-controls={listeId}
        aria-label={label}
        onClick={() => setOffen((o) => !o)}
        onKeyDown={knopfTaste}
      >
        {titel}
      </button>
      <div
        id={listeId}
        ref={liste}
        className={`menue-liste${rechts ? " rechts" : ""}${breit ? " breit" : ""}`}
        hidden={!offen}
        onKeyDown={listeTaste}
        onClick={(e) => {
          // Klick auf einen Eintrag schließt (auch wenn die Seite gleich bleibt, z. B. #Sprungmarke)
          if ((e.target as HTMLElement).closest("a")) zu();
        }}
      >
        {children}
      </div>
    </div>
  );
}
