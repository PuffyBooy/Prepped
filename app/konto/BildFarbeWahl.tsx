"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { BILD_FARBEN, BILD_FARBEN_LISTE, type BildFarbe } from "@/lib/konto-bereiche";
import { bildFarbeSetzen } from "./konto-aktionen";
import Gespeichert, { useGespeichert } from "@/components/mitdenken/Gespeichert";

/** Farbe des Profilbilds wählen (Initialen auf Farbe, kein Foto) */
export default function BildFarbeWahl({ start, initialen, nurAnsehen }: { start: BildFarbe; initialen: string; nurAnsehen: boolean }) {
  const router = useRouter();
  const [farbe, setFarbe] = useState(start);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  // Schalter „mitdenken“: „Gespeichert ✓“ nach der Wahl (Fehler meldet die Karte schon selbst)
  const gespeichert = useGespeichert({ fehlerStill: true });
  return (
    <section className="konto-karte" id="bild">
      <div>
        <h2>Profilbild</h2>
        <p className="leise klein">Deine Initialen auf einer Farbe. Fotos gibt es bewusst nicht, das ist sicherer. <Gespeichert g={gespeichert} /></p>
      </div>
      <div className="konto-farben" role="radiogroup" aria-label="Farbe des Profilbilds">
        {BILD_FARBEN_LISTE.map((k) => {
          const f = BILD_FARBEN[k];
          return (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={farbe === k}
              aria-label={f.name}
              title={f.name}
              data-farbe={k}
              className={`konto-bild mittel${farbe === k ? " gewaehlt" : ""}`}
              style={{ background: f.farbe, color: f.text }}
              disabled={laeuft || nurAnsehen}
              onClick={() => {
                const vorher = farbe;
                setFarbe(k);
                starten(async () => {
                  const r = await gespeichert.merken(() => bildFarbeSetzen(k));
                  setMeldung(r.ok ? null : r);
                  if (r.ok) router.refresh();
                  else setFarbe(vorher);
                });
              }}
            >
              {initialen}
            </button>
          );
        })}
      </div>
      {meldung && (
        <p className="meldung fehler klein" role="status">
          {meldung.text}
        </p>
      )}
    </section>
  );
}
