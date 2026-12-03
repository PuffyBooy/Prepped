"use client";
import { useState, useTransition } from "react";
import { BILD_FARBEN, BILD_FARBEN_LISTE } from "@/lib/konto-bereiche";
import { rahmenSetzen } from "./aktionen";

/** Etappe 9 · Rahmenfarbe wählen (ab Stufe 3) – dieselben Farben wie fürs Profilbild */
export default function RahmenWahl({ start }: { start: string | null }) {
  const [wahl, setWahl] = useState(start ?? "limette");
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  return (
    <div className="stapel" style={{ gap: 8 }} id="rahmen-wahl">
      <div className="reihe" role="radiogroup" aria-label="Farbe des Profilrahmens" style={{ gap: 8, flexWrap: "wrap", justifyContent: "flex-start" }}>
        {BILD_FARBEN_LISTE.map((f) => (
          <button
            key={f}
            type="button"
            role="radio"
            aria-checked={wahl === f}
            aria-label={BILD_FARBEN[f].name}
            title={BILD_FARBEN[f].name}
            data-farbe={f}
            disabled={laeuft}
            onClick={() => {
              setWahl(f);
              starten(async () => setMeldung(await rahmenSetzen(f)));
            }}
            style={{
              width: 34,
              height: 34,
              borderRadius: "50%",
              background: BILD_FARBEN[f].farbe,
              border: wahl === f ? "3px solid var(--rand)" : "2px solid var(--line)",
              cursor: "pointer",
            }}
          />
        ))}
      </div>
      {meldung && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status">
          {meldung.text}
        </p>
      )}
    </div>
  );
}
