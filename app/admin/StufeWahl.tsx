"use client";
import Auswahl from "@/components/Auswahl";
import { STUFEN } from "@/lib/stufen";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { klasseStufeAendern, stoffStufeSetzen } from "./aktionen";


/** Auswahl der Schulstufe – für eine Klasse oder für allgemeinen Stoff (ein Thema oder ein ganzes Fach) */
export default function StufeWahl({
  klasseId,
  themaIds,
  wert,
  label,
  leer = "–",
}: {
  klasseId?: number;
  themaIds?: string[];
  wert: number | null;
  label: string;
  leer?: string;
}) {
  const router = useRouter();
  const t = TEXTE[useSprache()];
  const stufeName = t.stufeName;
  const [laeuft, starten] = useTransition();
  return (
    <Auswahl
      className="eingabe stufe-wahl"
      value={wert ?? ""}
      disabled={laeuft}
      aria-label={label}
      onChange={(e) => {
        const neu = e.target.value ? Number(e.target.value) : null;
        if (themaIds && themaIds.length > 1 && !window.confirm(t.stufeWahl.alleSetzen(themaIds.length, neu ? stufeName(neu) : t.stufeWahl.keine))) return;
        starten(async () => {
          if (klasseId) await klasseStufeAendern(klasseId, neu);
          else if (themaIds) await stoffStufeSetzen(themaIds, neu);
          router.refresh();
        });
      }}
    >
      <option value="">{leer}</option>
      {STUFEN.map((s) => (
        <option key={s} value={s}>
          {stufeName(s)}
        </option>
      ))}
    </Auswahl>
  );
}
