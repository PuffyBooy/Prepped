"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { benutzernameZuruecksetzenAktion, klarnameZuruecksetzenAktion, nameOkAktion, type Ergebnis } from "./aktionen";

/** Pro Fund: Benutzernamen zurücksetzen, Vor-/Nachnamen leeren (nur wenn dort ein Treffer ist) oder „passt“ markieren */
export default function NamenAktionen({ userId, benutzername, klarname }: { userId: string; benutzername: boolean; klarname: boolean }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);

  const los = (f: () => Promise<Ergebnis>) =>
    starten(async () => {
      const e = await f();
      setErgebnis(e);
      if (e.ok) router.refresh();
    });

  return (
    <div className="stapel" style={{ gap: 6 }}>
      <div className="reihe" style={{ gap: 6, flexWrap: "wrap" }}>
        <button
          type="button"
          className={`knopf ${benutzername ? "warn" : "geist"} klein`}
          disabled={laeuft}
          data-aktion="benutzername"
          title="Neutralen Namen vergeben – die Person kann sich sofort selbst einen neuen aussuchen"
          onClick={() => los(() => benutzernameZuruecksetzenAktion(userId))}
        >
          Benutzernamen zurücksetzen
        </button>
        {klarname && (
          <button
            type="button"
            className="knopf warn klein"
            disabled={laeuft}
            data-aktion="klarname"
            title="Unpassenden Vor-/Nachnamen löschen – wird beim nächsten Besuch neu abgefragt"
            onClick={() => los(() => klarnameZuruecksetzenAktion(userId))}
          >
            Namen leeren
          </button>
        )}
        <button type="button" className="knopf geist klein" disabled={laeuft} data-aktion="ok" onClick={() => los(() => nameOkAktion(userId))}>
          Passt (ist ok)
        </button>
      </div>
      {ergebnis && (
        <span className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`} role="status">
          {ergebnis.text}
        </span>
      )}
    </div>
  );
}
