"use client";

import { useId, useState, type ReactNode } from "react";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/**
 * Layout-Blöcke (Abschnitt, Spalten, Karten-Raster, Tabs, Aufklappen) – gemeinsam für die Lernseite
 * (BloeckeAnzeige) und den Baukasten (lib/baukasten/puck-config.tsx). Die Inhalte kommen fertig verpackt herein:
 * auf der Lernseite als <div className="bk-stapel">, im Baukasten als Puck-Slot mit derselben Klasse.
 * Spalten stapeln sich auf schmalen Seiten (Container-Abfrage auf .bk-seite, siehe globals.css) – so auch in der
 * Handy-Vorschau des Baukastens.
 */

export function LayoutAbschnitt({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <section className="bk-abschnitt">
      {titel ? <h2 className="bk-ueberschrift">{titel}</h2> : null}
      {children}
    </section>
  );
}

export function LayoutSpalten({ spalten }: { spalten: ReactNode[] }) {
  return <div className={`bk-spalten bk-spalten-${spalten.length}`}>{spalten}</div>;
}

export function LayoutRaster({ karten }: { karten: { titel: string; inhalt: ReactNode }[] }) {
  return (
    <div className="bk-raster">
      {karten.map((k, i) => (
        <article key={i} className="bk-raster-karte">
          {k.titel ? <h3>{k.titel}</h3> : null}
          {k.inhalt}
        </article>
      ))}
    </div>
  );
}

/** Tabs; `alleZeigen` im Baukasten: alle Reiter untereinander, damit man in jeden etwas ziehen kann */
export function LayoutTabs({ tabs, alleZeigen = false }: { tabs: { titel: string; inhalt: ReactNode }[]; alleZeigen?: boolean }) {
  const [aktiv, setAktiv] = useState(0);
  const basis = useId();
  const t = TEXTE[useSprache()].layout;
  if (alleZeigen)
    return (
      <div className="bk-tabs bk-tabs-alle">
        {tabs.map((tab, i) => (
          <div key={i} className="bk-tabs-teil">
            <span className="bk-tabs-reiter" aria-hidden>
              {tab.titel || t.tab(i + 1)}
            </span>
            {tab.inhalt}
          </div>
        ))}
      </div>
    );
  const aktuell = Math.min(aktiv, Math.max(0, tabs.length - 1));
  return (
    <div className="bk-tabs">
      <div role="tablist" className="bk-tabs-leiste">
        {tabs.map((tab, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            id={`${basis}-t${i}`}
            aria-selected={i === aktuell}
            aria-controls={`${basis}-p${i}`}
            tabIndex={i === aktuell ? 0 : -1}
            onClick={() => setAktiv(i)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
              const n = (aktuell + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length;
              setAktiv(n);
              document.getElementById(`${basis}-t${n}`)?.focus();
            }}
          >
            {tab.titel || t.tab(i + 1)}
          </button>
        ))}
      </div>
      {tabs.map((tab, i) => (
        <div key={i} role="tabpanel" id={`${basis}-p${i}`} aria-labelledby={`${basis}-t${i}`} hidden={i !== aktuell} className="bk-tabs-inhalt">
          {tab.inhalt}
        </div>
      ))}
    </div>
  );
}

/** Aufklappen; `immerOffen` im Baukasten, damit man den Inhalt bearbeiten kann */
export function LayoutAufklappen({ titel, offen, immerOffen = false, children }: { titel: string; offen: boolean; immerOffen?: boolean; children: ReactNode }) {
  const t = TEXTE[useSprache()].layout;
  return (
    <details className="bk-aufklappen" open={immerOffen || offen}>
      <summary>{titel || t.mehr}</summary>
      <div className="bk-aufklappen-inhalt">{children}</div>
    </details>
  );
}
