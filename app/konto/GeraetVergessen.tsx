"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { geraetVergessenAktion } from "@/app/login/geraet-aktionen";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/** Etappe 8: „Dieses Gerät merkt sich dich“ (Login „Willkommen zurück“, lib/geraet-merken.ts) – hier löschen */
export default function GeraetVergessen({ benutzername }: { benutzername: string }) {
  const router = useRouter();
  const t = TEXTE[useSprache()].geraete;
  const [weg, setWeg] = useState(false);
  const [laeuft, starten] = useTransition();
  if (weg) return <p className="meldung ok klein">{t.vergessenOk}</p>;
  return (
    <div className="konto-zeile" data-test="geraet-gemerkt">
      <div className="konto-zeile-text">
        <b>{t.merkt}</b>
        <span>{t.merktText(benutzername)}</span>
      </div>
      <div className="konto-zeile-rechts">
        <button
          type="button"
          className="knopf geist klein"
          id="geraet-vergessen"
          disabled={laeuft}
          onClick={() =>
            starten(async () => {
              await geraetVergessenAktion();
              setWeg(true);
              router.refresh();
            })
          }
        >
          {t.vergessen}
        </button>
      </div>
    </div>
  );
}
