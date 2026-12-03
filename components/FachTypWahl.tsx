"use client";

import { useState, useTransition } from "react";
import Auswahl from "@/components/Auswahl";
import { fachTypAktion } from "@/app/unterricht/stoff/fach-typ-aktion";
import { FACH_TYP_NAME, FACH_TYPEN, type FachTyp } from "@/lib/fach-typ";

/**
 * Etappe 10: Fach-Typ wählen (Admin → Fach, Lehrkraft → Thema). „Automatisch“ = aus dem Fachnamen abgeleitet.
 * Der Typ bestimmt auf Lernseiten Akzentfarbe und Standard-Ansicht (Schalter lernseiten_ansichten).
 */
export default function FachTypWahl({ slug, wert, abgeleitet }: { slug: string; wert: FachTyp | null; abgeleitet: FachTyp }) {
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <span className="reihe fach-typ-wahl" style={{ gap: 8 }}>
      <label className="leise klein" htmlFor={`fach-typ-${slug}`}>
        Fach-Typ
      </label>
      <Auswahl
        id={`fach-typ-${slug}`}
        name="fach-typ"
        className="eingabe"
        defaultValue={wert ?? ""}
        disabled={laeuft}
        onChange={(e) => {
          const neu = e.target.value;
          starten(async () => setMeldung(await fachTypAktion(slug, neu)));
        }}
      >
        <option value="">Automatisch ({FACH_TYP_NAME[abgeleitet]})</option>
        {FACH_TYPEN.map((t) => (
          <option key={t} value={t}>
            {FACH_TYP_NAME[t]}
          </option>
        ))}
      </Auswahl>
      {meldung && <span className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`}>{meldung.text}</span>}
    </span>
  );
}
