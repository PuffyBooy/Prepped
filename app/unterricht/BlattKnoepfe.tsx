"use client";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { blattLoeschenAktion, frageBeantwortetAktion } from "./aktionen";

/** Haken „beantwortet“ bei einer Schülerfrage */
export function FrageBeantwortet(props: { blattId: number; userId: string; beispiel: string; beantwortet: boolean }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  // sofort umschalten, der Server bestätigt im Hintergrund
  const [angezeigt, setAngezeigt] = useOptimistic(props.beantwortet);
  return (
    <label className="haken klein">
      <input
        type="checkbox"
        checked={angezeigt}
        disabled={laeuft}
        onChange={(e) => {
          const wert = e.target.checked;
          starten(async () => {
            setAngezeigt(wert);
            await frageBeantwortetAktion(props.blattId, props.userId, props.beispiel, wert);
            router.refresh();
          });
        }}
      />
      beantwortet
    </label>
  );
}

export function BlattLoeschen({ blattId, titel }: { blattId: number; titel: string }) {
  const [laeuft, starten] = useTransition();
  return (
    <button
      type="button"
      className="knopf warn klein"
      disabled={laeuft}
      onClick={() => {
        if (!window.confirm(`Blatt „${titel}“ wirklich löschen? Alle Häkchen und Fragen dazu sind dann weg.`)) return;
        starten(async () => {
          await blattLoeschenAktion(blattId);
        });
      }}
    >
      Blatt löschen
    </button>
  );
}
