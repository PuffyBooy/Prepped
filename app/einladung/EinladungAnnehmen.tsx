"use client";
import { useState, useTransition } from "react";
import { einladungAnnehmen } from "./aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

export default function EinladungAnnehmen({ token }: { token: string }) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const [laeuft, starten] = useTransition();
  const [fehler, setFehler] = useState<string | null>(null);
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <button
        type="button"
        className="knopf"
        disabled={laeuft}
        onClick={() =>
          starten(async () => {
            const r = await einladungAnnehmen(token);
            if (r?.fehler) setFehler(r.fehler);
          })
        }
      >
        {laeuft ? t.moment : t.annehmen}
      </button>
      {fehler && (
        <p className="meldung fehler" role="alert">
          {m(fehler)}
        </p>
      )}
    </div>
  );
}
