"use client";
import Auswahl from "@/components/Auswahl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { stoffBesitzerSetzen, stoffFuerAlleSetzen } from "../aktionen";

type Lk = { id: string; name: string };

/** Besitzer-Auswahl für ein Thema oder (mit mehreren ids) für ein ganzes Fach */
export function BesitzerWahl({ themaIds, wert, lehrkraefte, label }: { themaIds: string[]; wert: string; lehrkraefte: Lk[]; label: string }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  return (
    <Auswahl
      className="eingabe"
      style={{ padding: "5px 8px", width: "auto", maxWidth: 220 }}
      value={wert}
      disabled={laeuft}
      aria-label={label}
      onChange={(e) => {
        const neu = e.target.value || null;
        if (themaIds.length > 1 && !window.confirm(`Alle ${themaIds.length} Themen dieses Fachs ${neu ? "dieser Lehrkraft geben" : "freigeben (niemandem zuordnen)"}?`)) return;
        starten(async () => {
          await stoffBesitzerSetzen(themaIds, neu);
          router.refresh();
        });
      }}
    >
      <option value="">{themaIds.length > 1 ? "– ganzes Fach zuordnen –" : "niemand (allgemein)"}</option>
      {lehrkraefte.map((l) => (
        <option key={l.id} value={l.id}>
          {l.name}
        </option>
      ))}
    </Auswahl>
  );
}

export function FuerAlle({ themaId, wert }: { themaId: string; wert: boolean }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  return (
    <label className="haken klein">
      <input
        type="checkbox"
        checked={wert}
        disabled={laeuft}
        onChange={(e) => {
          const v = e.target.checked;
          starten(async () => {
            await stoffFuerAlleSetzen(themaId, v);
            router.refresh();
          });
        }}
      />
      für alle
    </label>
  );
}
