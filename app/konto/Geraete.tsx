"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { andereAbmeldenAktion, geraetAbmeldenAktion } from "./geraete-aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

export type GeraetAnsicht = {
  id: string;
  geraet: string;
  browser: string;
  /** schon am Server formatiert (lib/geraete.ts zuletztText), z. B. „vor 2 Stunden“ */
  zuletztText: string;
  aktuell: boolean;
};

/** Konto → Sicherheit: angemeldete Geräte, einzeln oder alle anderen abmelden */
export default function Geraete({ geraete }: { geraete: GeraetAnsicht[] }) {
  const router = useRouter();
  const t = TEXTE[useSprache()].geraete;
  const m = useMeldung();
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  const andere = geraete.filter((g) => !g.aktuell).length;

  function ausfuehren(aktion: () => Promise<{ ok: boolean; text: string }>) {
    starten(async () => {
      const r = await aktion();
      setMeldung(r);
      if (r.ok) router.refresh();
    });
  }

  return (
    <div className="geraete">
      {andere > 0 && (
        <div className="reihe">
          <button
            className="knopf warn klein"
            type="button"
            disabled={laeuft}
            onClick={() => {
              if (window.confirm(t.frage)) ausfuehren(andereAbmeldenAktion);
            }}
          >
            {t.ueberall}
          </button>
        </div>
      )}
      {geraete.map((g) => (
        <div key={g.id} className="konto-zeile" data-geraet={g.id}>
          <div className="konto-zeile-text">
            <b>
              {g.geraet} · {g.browser}
            </b>
            <span>{g.zuletztText}</span>
          </div>
          <div className="konto-zeile-rechts">
            {g.aktuell ? (
              <span className="konto-tag lime">{t.diesesGeraet}</span>
            ) : (
              <button className="knopf geist klein" type="button" disabled={laeuft} onClick={() => ausfuehren(() => geraetAbmeldenAktion(g.id))}>
                {t.abmelden}
              </button>
            )}
          </div>
        </div>
      ))}
      {meldung && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status">
          {m(meldung.text)}
        </p>
      )}
    </div>
  );
}
