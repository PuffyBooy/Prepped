"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useSprache } from "@/components/SprachKontext";
import { themaSichtbarSetzen } from "../aktionen";
import { TEXTE } from "./texte";

export default function ThemaSchalter({ themaId, sichtbar, ueberschrieben }: { themaId: string; sichtbar: boolean; ueberschrieben: boolean }) {
  const t = TEXTE[useSprache()];
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const setzen = (wert: boolean | null) =>
    starten(async () => {
      await themaSichtbarSetzen(themaId, wert);
      router.refresh();
    });

  return (
    <div className="reihe" style={{ gap: 6, flexWrap: "nowrap" }}>
      <span className={`abzeichen ${sichtbar ? "" : "grau"}`}>{sichtbar ? t.sichtbar : t.unsichtbar}</span>
      <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => setzen(!sichtbar)}>
        {sichtbar ? t.verstecken : t.anzeigen}
      </button>
      {ueberschrieben && (
        <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => setzen(null)} title={t.schalterEntfernen}>
          {t.wieDatei}
        </button>
      )}
    </div>
  );
}
