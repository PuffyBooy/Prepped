"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { geraetVergessenAktion } from "@/app/login/geraet-aktionen";

/** Etappe 8: „Dieses Gerät merkt sich dich“ (Login „Willkommen zurück“, lib/geraet-merken.ts) – hier löschen */
export default function GeraetVergessen({ benutzername }: { benutzername: string }) {
  const router = useRouter();
  const [weg, setWeg] = useState(false);
  const [laeuft, starten] = useTransition();
  if (weg) return <p className="meldung ok klein">Dieses Gerät hat dich vergessen.</p>;
  return (
    <div className="konto-zeile" data-test="geraet-gemerkt">
      <div className="konto-zeile-text">
        <b>Dieses Gerät merkt sich dich</b>
        <span>Beim Anmelden steht „Willkommen zurück“ mit deinem Avatar und @{benutzername} ist schon eingetragen. Kein Passwort, nur der Name.</span>
      </div>
      <div className="konto-zeile-rechts">
        <button
          type="button"
          className="knopf geist klein"
          id="geraet-vergessen"
          disabled={laeuft}
          onClick={() =>
            starten(async () => {
              await geraetVergessenAktion();
              setWeg(true);
              router.refresh();
            })
          }
        >
          Vergessen
        </button>
      </div>
    </div>
  );
}
