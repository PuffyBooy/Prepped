"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { themaSichtbarSetzen } from "../aktionen";

export default function ThemaSchalter({ themaId, sichtbar, ueberschrieben }: { themaId: string; sichtbar: boolean; ueberschrieben: boolean }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const setzen = (wert: boolean | null) =>
    starten(async () => {
      await themaSichtbarSetzen(themaId, wert);
      router.refresh();
    });

  return (
    <div className="reihe" style={{ gap: 6, flexWrap: "nowrap" }}>
      <span className={`abzeichen ${sichtbar ? "" : "grau"}`}>{sichtbar ? "sichtbar" : "unsichtbar"}</span>
      <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => setzen(!sichtbar)}>
        {sichtbar ? "Verstecken" : "Anzeigen"}
      </button>
      {ueberschrieben && (
        <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => setzen(null)} title="Admin-Schalter entfernen">
          wie meta.json
        </button>
      )}
    </div>
  );
}
