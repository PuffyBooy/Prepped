"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { BILD_FARBEN, BILD_FARBEN_LISTE, type BildFarbe } from "@/lib/konto-bereiche";
import { bildFarbeSetzen } from "./konto-aktionen";
import Gespeichert, { useGespeichert } from "@/components/mitdenken/Gespeichert";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/** Farbe des Profilbilds wählen (Initialen auf Farbe, kein Foto) */
export default function BildFarbeWahl({ start, initialen, nurAnsehen }: { start: BildFarbe; initialen: string; nurAnsehen: boolean }) {
  const router = useRouter();
  const tt = TEXTE[useSprache()];
  const t = tt.bild;
  const m = useMeldung();
  const [farbe, setFarbe] = useState(start);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  // Schalter „mitdenken“: „Gespeichert ✓“ nach der Wahl (Fehler meldet die Karte schon selbst)
  const gespeichert = useGespeichert({ fehlerStill: true });
  return (
    <section className="konto-karte" id="bild">
      <div>
        <h2>{t.titel}</h2>
        <p className="leise klein">
          {t.text} <Gespeichert g={gespeichert} />
        </p>
      </div>
      <div className="konto-farben" role="radiogroup" aria-label={t.farbe}>
        {BILD_FARBEN_LISTE.map((k) => {
          const f = BILD_FARBEN[k];
          return (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={farbe === k}
              aria-label={tt.bildFarben[k]}
              title={tt.bildFarben[k]}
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
          {m(meldung.text)}
        </p>
      )}
    </section>
  );
}
