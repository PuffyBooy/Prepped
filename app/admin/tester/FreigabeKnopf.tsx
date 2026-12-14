"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { schalterSetzen, type Ergebnis } from "./aktionen";
import { useGrosseAktion } from "@/components/GrosseAktion";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/**
 * Knopf mit Rückfrage direkt am Knopf (kein Browser-Fenster): 1. Klick fragt „Wirklich …?“, 2. Klick speichert.
 * Für „Dauerhaft freigeben“, „Zurück in den Test“, „Notfall: abschalten“ und „Wieder einschalten“.
 */
export default function FreigabeKnopf({
  schluessel,
  stufe,
  text,
  frage,
  art = "geist",
  aktion,
}: {
  schluessel: string;
  stufe: "aus" | "tester" | "fertig";
  text: string;
  frage: string;
  art?: "geist" | "warn" | "haupt";
  /** kurzer Name für Tests: data-aktion */
  aktion: string;
}) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  // Schalter umstellen (auch Notfall-Aus) = große Aktion: Pflicht-2FA (lib/grosse-aktion.ts)
  const bestaetigt = useGrosseAktion();
  const [fragen, setFragen] = useState(false);
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const klasse = `knopf klein${art === "haupt" ? "" : ` ${art}`}`;

  function speichern() {
    starten(async () => {
      const e = await bestaetigt(() => schalterSetzen({ schluessel, stufe, schuleId: null }));
      if (!e) return; // abgebrochen – die Rückfrage bleibt offen
      setErgebnis(e);
      setFragen(false);
      if (e.ok) router.refresh();
    });
  }

  return (
    <span className="freigabe-knopf" data-aktion={aktion}>
      {fragen ? (
        <>
          <button type="button" className={`knopf klein${art === "geist" ? "" : " warn"}`} data-bestaetigen="" disabled={laeuft} onClick={speichern}>
            {laeuft ? t.speichert : frage}
          </button>
          <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => setFragen(false)}>
            {t.abbrechen}
          </button>
        </>
      ) : (
        <button
          type="button"
          className={klasse}
          disabled={laeuft}
          onClick={() => {
            setErgebnis(null);
            setFragen(true);
          }}
        >
          {text}
        </button>
      )}
      {ergebnis && !ergebnis.ok && <span className="meldung fehler klein">{m(ergebnis.text)}</span>}
    </span>
  );
}
