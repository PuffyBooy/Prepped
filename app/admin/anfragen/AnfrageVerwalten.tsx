"use client";
import Auswahl from "@/components/Auswahl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { anfrageEntfernen, anfrageStatusAendern } from "../aktionen";

const STATUS = ["neu", "in Kontakt", "erledigt"] as const;

export default function AnfrageVerwalten({ id, status }: { id: number; status: string }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  return (
    <div className="reihe" style={{ gap: 6 }}>
      <label className="klein leise" htmlFor={`status-${id}`}>
        Status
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
          <option key={s}>{s}</option>
        ))}
      </Auswahl>
      <button
        type="button"
        className="knopf warn klein"
        disabled={laeuft}
        onClick={() => {
          if (!window.confirm("Diese Anfrage löschen?")) return;
          starten(async () => {
            await anfrageEntfernen(id);
            router.refresh();
          });
        }}
      >
        Löschen
      </button>
    </div>
  );
}
