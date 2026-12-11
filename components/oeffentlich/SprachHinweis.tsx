"use client";
import { useEffect, useState } from "react";
import { bevorzugteSprache, type Sprache } from "@/lib/sprache";
import { RAHMEN } from "@/lib/texte/rahmen";
import { gemerkteSprache, spracheMerken } from "./sprach-cookie";

/**
 * Sprach-Hinweis (lib/sprache.ts): Spricht der Browser eine andere Sprache, in der es diese Seite auch gibt, schlägt eine
 * schmale Leiste oben die passende Fassung vor – in der vorgeschlagenen Sprache. Keine automatische Umleitung beim
 * ersten Besuch (Google soll beide Fassungen sehen); erst nach einer Wahl merkt sich Prepped die Sprache (Cookie),
 * und proxy.ts schickt dann gleich zur richtigen Fassung.
 */
export default function SprachHinweis({ sprache, fassungen }: { sprache: Sprache; fassungen: Partial<Record<Sprache, string>> }) {
  const [vorschlag, setVorschlag] = useState<Sprache | null>(null);

  useEffect(() => {
    if (gemerkteSprache()) return;
    const b = bevorzugteSprache(navigator.languages?.length ? navigator.languages : [navigator.language]);
    // nach dem Laden einblenden (der Server kennt die Browser-Sprache nicht sicher – Google bekommt nie eine Leiste)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Browser-Sprache und Cookie sind erst im Browser bekannt
    if (b && b !== sprache && fassungen[b]) setVorschlag(b);
  }, [sprache, fassungen]);

  if (!vorschlag) return null;
  const t = RAHMEN[vorschlag].hinweis;
  const ziel = fassungen[vorschlag]!;
  return (
    <div className="o-sprach-hinweis" role="region" aria-label={t.text} lang={vorschlag}>
      <div className="o-innen">
        <span>{t.text}</span>
        <a
          className="o-knopf o-klein"
          href={ziel}
          hrefLang={vorschlag}
          onClick={() => spracheMerken(vorschlag)}
        >
          {t.wechseln}
        </a>
        <button
          type="button"
          className="link-knopf"
          onClick={() => {
            spracheMerken(sprache);
            setVorschlag(null);
          }}
        >
          {t.bleiben}
        </button>
      </div>
    </div>
  );
}
