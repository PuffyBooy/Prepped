"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Auswahl from "@/components/Auswahl";
import SchulWahl, { type SchulVorschlag } from "@/components/SchulWahl";
import { schalterSetzen, type Ergebnis } from "./aktionen";
import { useGrosseAktion } from "@/components/GrosseAktion";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

type Stufe = "aus" | "tester" | "schule" | "alle";

/** Stufe eines Feature-Schalters wählen; bei „Eine Schule“ zuerst die Schule suchen, dann speichern. */
export default function SchalterZeile({ schluessel, name, stufe, schuleId, schulName }: { schluessel: string; name: string; stufe: Stufe; schuleId: number | null; schulName: string | null }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  // Schalter umstellen = große Aktion: Pflicht-2FA (lib/grosse-aktion.ts)
  const bestaetigt = useGrosseAktion();
  const [wahl, setWahl] = useState<Stufe>(stufe);
  const [schule, setSchule] = useState<SchulVorschlag | null>(null);
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const tx = TEXTE[useSprache()];
  const m = useMeldung();

  function speichern(neu: Stufe, schulId: number | null) {
    starten(async () => {
      const e = await bestaetigt(() => schalterSetzen({ schluessel, stufe: neu, schuleId: schulId }));
      if (!e) return setWahl(stufe); // abgebrochen – wieder die gespeicherte Stufe zeigen
      setErgebnis(e);
      if (e.ok) router.refresh();
    });
  }

  return (
    <div className="stapel" style={{ gap: 6, minWidth: 240 }}>
      <Auswahl
        className="eingabe"
        aria-label={tx.werSiehtName(name)}
        name={`stufe-${schluessel}`}
        value={wahl}
        disabled={laeuft}
        onChange={(e) => {
          const neu = e.target.value as Stufe;
          setWahl(neu);
          setErgebnis(null);
          // „Eine Schule“ erst speichern, wenn die Schule gewählt ist
          if (neu !== "schule") speichern(neu, null);
        }}
      >
        {tx.stufen.map(([w, t]) => (
          <option key={w} value={w}>
            {t}
          </option>
        ))}
      </Auswahl>
      {wahl === "schule" && (
        <div className="stapel" style={{ gap: 6 }}>
          {stufe === "schule" && schulName && !schule && <span className="klein">
              {tx.jetzt} <b>{schulName}</b>
            </span>}
          <SchulWahl id={`schule-${schluessel}`} name={`schule-${schluessel}`} onWahl={setSchule} gesperrt={laeuft} />
          <button type="button" className="knopf klein" disabled={laeuft || !(schule ?? schuleId)} onClick={() => speichern("schule", schule?.id ?? schuleId)}>
            {tx.fuerSchule}
          </button>
        </div>
      )}
      {ergebnis && <span className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`}>{m(ergebnis.text)}</span>}
    </div>
  );
}
