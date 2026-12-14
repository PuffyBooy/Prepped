"use client";
import Auswahl from "@/components/Auswahl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useSprache } from "@/components/SprachKontext";
import { stoffBesitzerSetzen, stoffFuerAlleSetzen } from "../aktionen";
import { useGrosseAktion } from "@/components/GrosseAktion";
import { TEXTE } from "./texte";

type Lk = { id: string; name: string };

/** Besitzer-Auswahl für ein Thema oder (mit mehreren ids) für ein ganzes Fach */
export function BesitzerWahl({ themaIds, wert, lehrkraefte, label }: { themaIds: string[]; wert: string; lehrkraefte: Lk[]; label: string }) {
  const t = TEXTE[useSprache()];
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
        if (themaIds.length > 1 && !window.confirm(t.fachFrage(themaIds.length, Boolean(neu)))) return;
        starten(async () => {
          await stoffBesitzerSetzen(themaIds, neu);
          router.refresh();
        });
      }}
    >
      <option value="">{themaIds.length > 1 ? t.fachZuordnenLeer : t.niemand}</option>
      {lehrkraefte.map((l) => (
        <option key={l.id} value={l.id}>
          {l.name}
        </option>
      ))}
    </Auswahl>
  );
}

export function FuerAlle({ themaId, wert }: { themaId: string; wert: boolean }) {
  const t = TEXTE[useSprache()];
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  // für alle freigeben (oder zurücknehmen) = große Aktion: Pflicht-2FA (lib/grosse-aktion.ts)
  const bestaetigt = useGrosseAktion();
  return (
    <label className="haken klein">
      <input
        type="checkbox"
        checked={wert}
        disabled={laeuft}
        onChange={(e) => {
          const v = e.target.checked;
          starten(async () => {
            if (!(await bestaetigt(() => stoffFuerAlleSetzen(themaId, v)))) return; // abgebrochen – bleibt wie es war
            router.refresh();
          });
        }}
      />
      {t.fuerAlle}
    </label>
  );
}
