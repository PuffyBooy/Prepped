"use client";
import { useState, useTransition } from "react";
import { BILD_FARBEN, BILD_FARBEN_LISTE } from "@/lib/konto-bereiche";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { rahmenSetzen } from "./aktionen";
import { TEXTE } from "./texte";

/** Etappe 9 · Rahmenfarbe wählen (ab Stufe 3) – dieselben Farben wie fürs Profilbild */
export default function RahmenWahl({ start }: { start: string | null }) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const [wahl, setWahl] = useState(start ?? "limette");
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  return (
    <div className="stapel" style={{ gap: 8 }} id="rahmen-wahl">
      <div className="reihe" role="radiogroup" aria-label={t.rahmenLabel} style={{ gap: 8, flexWrap: "wrap", justifyContent: "flex-start" }}>
        {BILD_FARBEN_LISTE.map((f) => (
          <button
            key={f}
            type="button"
            role="radio"
            aria-checked={wahl === f}
            aria-label={t.farben?.[f] ?? BILD_FARBEN[f].name}
            title={t.farben?.[f] ?? BILD_FARBEN[f].name}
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
          {m(meldung.text)}
        </p>
      )}
    </div>
  );
}
