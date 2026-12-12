"use client";

import { useState, useTransition } from "react";
import Auswahl from "@/components/Auswahl";
import { fachTypAktion } from "@/app/unterricht/stoff/fach-typ-aktion";
import { FACH_TYPEN, type FachTyp } from "@/lib/fach-typ";
import { LEHRKRAFT_TEXTE } from "@/components/lehrkraft-texte";
import { useMeldung, useSprache } from "@/components/SprachKontext";

/**
 * Etappe 10: Fach-Typ wählen (Admin → Fach, Lehrkraft → Thema). „Automatisch“ = aus dem Fachnamen abgeleitet.
 * Der Typ bestimmt auf Lernseiten Akzentfarbe und Standard-Ansicht (Schalter lernseiten_ansichten).
 */
export default function FachTypWahl({ slug, wert, abgeleitet }: { slug: string; wert: FachTyp | null; abgeleitet: FachTyp }) {
  const t = LEHRKRAFT_TEXTE[useSprache()].fachTyp;
  const m = useMeldung();
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <span className="reihe fach-typ-wahl" style={{ gap: 8 }}>
      <label className="leise klein" htmlFor={`fach-typ-${slug}`}>
        {t.label}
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
        <option value="">{t.automatisch(t.namen[abgeleitet])}</option>
        {FACH_TYPEN.map((typ) => (
          <option key={typ} value={typ}>
            {t.namen[typ]}
          </option>
        ))}
      </Auswahl>
      {meldung && <span className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`}>{m(meldung.text)}</span>}
    </span>
  );
}
