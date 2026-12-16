"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { geteiltZurueckziehenAktion, type Ergebnis } from "./aktionen";

/**
 * Selbst mit der Klasse geteilter Stoff (Schalter klasse_teilen): „Zurückziehen“ – danach sieht ihn wieder nur die Person
 * selbst, und er steht oben in der Liste (dort Löschen). Schützt nur, deshalb ohne Pflicht-2FA.
 */
export default function GeteiltZurueckziehen({ themaId, titel }: { themaId: string; titel: string }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);

  return (
    <div className="reihe" style={{ gap: 8, flexWrap: "wrap" }}>
      <button
        type="button"
        className="knopf warn klein"
        disabled={laeuft}
        data-aktion="geteilt-zurueckziehen"
        onClick={() => {
          if (!window.confirm(`„${titel}“ zurückziehen? Die Klasse sieht die Lernseiten dann nicht mehr – nur noch die Person selbst.`)) return;
          starten(async () => {
            const e = await geteiltZurueckziehenAktion(themaId);
            setErgebnis(e);
            if (e.ok) router.refresh();
          });
        }}
      >
        Zurückziehen
      </button>
      {ergebnis && (
        <span className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`} role="status">
          {ergebnis.text}
        </span>
      )}
    </div>
  );
}
