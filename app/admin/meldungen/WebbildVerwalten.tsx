"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { webbildEntfernenAktion, webbildErsetzenAktion, type Ergebnis } from "./aktionen";
import { TEXTE } from "./texte";

/** Gemeldetes Bild aus dem Internet (Schalter freie_bilder): ansehen, entfernen oder durch ein anderes ersetzen */
export default function WebbildVerwalten({ materialId }: { materialId: number }) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const los = (f: () => Promise<Ergebnis>) =>
    starten(async () => {
      const e = await f();
      setErgebnis(e);
      if (e.ok) router.refresh();
    });
  return (
    <div className="reihe" style={{ gap: 6, flexWrap: "wrap" }} data-feld="webbild">
      <b className="klein">{t.webbild(materialId)}</b>
      <a href={`/api/material/${materialId}`} target="_blank" rel="noopener noreferrer" className="knopf geist klein">
        {t.webbildAnsehen}
      </a>
      <button type="button" className="knopf warn klein" disabled={laeuft} title={t.webbildEntfernenTitel} data-aktion="webbild-entfernen" onClick={() => los(() => webbildEntfernenAktion(materialId))}>
        {t.webbildEntfernen}
      </button>
      <button type="button" className="knopf geist klein" disabled={laeuft} title={t.webbildErsetzenTitel} data-aktion="webbild-ersetzen" onClick={() => los(() => webbildErsetzenAktion(materialId))}>
        {laeuft ? t.arbeitet : t.webbildErsetzen}
      </button>
      {ergebnis && <span className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`}>{m(ergebnis.text)}</span>}
    </div>
  );
}
