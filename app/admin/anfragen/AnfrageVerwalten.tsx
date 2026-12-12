"use client";
import Auswahl from "@/components/Auswahl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { anfrageEntfernen, anfrageStatusAendern } from "../aktionen";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

const STATUS = ["neu", "in Kontakt", "erledigt"] as const;

export default function AnfrageVerwalten({ id, status }: { id: number; status: string }) {
  const router = useRouter();
  const t = TEXTE[useSprache()];
  const [laeuft, starten] = useTransition();
  return (
    <div className="reihe" style={{ gap: 6 }}>
      <label className="klein leise" htmlFor={`status-${id}`}>
        {t.statusLabel}
      </label>
      <Auswahl
        id={`status-${id}`}
        className="eingabe klein-eingabe"
        style={{ flex: "0 0 auto", width: "auto" }}
        value={status}
        disabled={laeuft}
        onChange={(e) =>
          starten(async () => {
            await anfrageStatusAendern(id, e.target.value as (typeof STATUS)[number]);
            router.refresh();
          })
        }
      >
        {STATUS.map((s) => (
          <option key={s} value={s}>
            {t.status[s]}
          </option>
        ))}
      </Auswahl>
      <button
        type="button"
        className="knopf warn klein"
        disabled={laeuft}
        onClick={() => {
          if (!window.confirm(t.loeschenFrage)) return;
          starten(async () => {
            await anfrageEntfernen(id);
            router.refresh();
          });
        }}
      >
        {t.loeschen}
      </button>
    </div>
  );
}
