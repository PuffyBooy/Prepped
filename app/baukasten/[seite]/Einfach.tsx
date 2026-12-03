"use client";

import "./einfach.css";
import { useState } from "react";
import { PlusMarke } from "@/components/PlusAbzeichen";
import type { BaukastenModus, KiZaehler } from "@/lib/baukasten-modus";
import type { Block } from "@/lib/bloecke";
import type { PlusPhase } from "@/lib/plus-funktionen";
import { baukastenKiZaehlerAktion, baukastenLernseiteAktion, baukastenModusAktion } from "./modus-aktionen";

/**
 * Etappe 15 (Schalter „baukasten_modi“): Teile des Baukastens für Einfach/Profi – Umschalter oben, der KI-Knopf
 * „Mach daraus eine Lernseite“ (Einfach) und der KI-Zähler „heute noch X von Y“. Der Baukasten (./Baukasten.tsx) blendet
 * im Einfach-Modus Feinheiten aus und zeigt in der Palette nur EINFACH_TYPEN.
 */

/** Was die Seite (page.tsx) dem Baukasten mitgibt; null = Schalter aus, alles wie bisher */
export type Modi = {
  modus: BaukastenModus;
  /** KI-Zähler (nur, wenn KI-Knöpfe ins Tageskontingent zählen: Schüler:innen auf Gruppen-Lernstoff), sonst null */
  zaehler: KiZaehler | null;
  phase: PlusPhase;
};

/** Die Bausteine im Einfach-Modus (Palette und „/“-Menü) */
export const EINFACH_TYPEN = ["ueberschrift", "text", "kasten", "bild", "quiz", "lernkarten"];

export function ModusSchalter({ modus, setModus }: { modus: BaukastenModus; setModus: (m: BaukastenModus) => void }) {
  const waehlen = (m: BaukastenModus) => {
    if (m === modus) return;
    setModus(m);
    void baukastenModusAktion(m).catch(() => {});
  };
  return (
    <div className="bkx-modus" role="radiogroup" aria-label="Baukasten-Modus" data-modus-schalter={modus}>
      {(
        [
          ["einfach", "Einfach"],
          ["profi", "Profi"],
        ] as const
      ).map(([id, name]) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={modus === id}
          className={modus === id ? "aktiv" : ""}
          data-modus={id}
          onClick={() => waehlen(id)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

/** „heute noch X von Y“ (dezent, an den KI-Knöpfen) */
export function KiZaehlerAnzeige({ zaehler }: { zaehler: KiZaehler | null }) {
  if (!zaehler) return null;
  return (
    <span className="ki-zaehler" data-ki-zaehler={zaehler.uebrig} title="KI-Fragen heute (Tutor und KI im Baukasten zusammen)">
      heute noch {zaehler.uebrig} von {zaehler.limit}
    </span>
  );
}

/** Der große KI-Knopf im Einfach-Modus */
export function EinfachKi({
  seiteId,
  ki,
  phase,
  zaehler,
  setZaehler,
  leer,
  vorher,
  einsetzen,
  setMeldung,
}: {
  seiteId: number;
  ki: { aktiv: boolean; grund: string };
  phase: PlusPhase;
  zaehler: KiZaehler | null;
  setZaehler: (z: KiZaehler) => void;
  /** Seite ohne Blöcke: dann braucht die KI ein Thema */
  leer: boolean;
  /** vor dem KI-Aufruf speichern (die KI liest die gespeicherte Seite) */
  vorher: () => Promise<void>;
  einsetzen: (bloecke: Block[]) => void;
  setMeldung: (t: string) => void;
}) {
  const [thema, setThema] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const aus = zaehler !== null && zaehler.uebrig <= 0;
  const los = async () => {
    if (!leer && !window.confirm("Die KI baut aus dieser Seite eine Lernseite und ersetzt dabei die Bausteine. Rückgängig (Strg+Z) geht danach. Weiter?")) return;
    setLaeuft(true);
    setMeldung("");
    await vorher();
    const r = await baukastenLernseiteAktion(seiteId, thema.trim()).catch(() => ({ ok: false as const, text: "Keine Verbindung zum Server." }));
    setLaeuft(false);
    if (!r.ok) {
      setMeldung(r.text);
      if (zaehler) setZaehler(await baukastenKiZaehlerAktion().catch(() => zaehler));
      return;
    }
    if (zaehler) setZaehler(r.zaehler);
    einsetzen(r.ergebnis.bloecke);
    setMeldung(
      `KI: Lernseite mit ${r.ergebnis.bloecke.length} Bausteinen gebaut – Strg+Z macht es rückgängig.${r.ergebnis.hinweis ? ` Hinweis: ${r.ergebnis.hinweis}` : ""}`,
    );
  };
  return (
    <section className="bkx-einfach-ki" aria-label="KI baut die Lernseite">
      <div className="bkx-einfach-ki-kopf">
        <PlusMarke funktion="baukasten_lernseite" phase={phase} />
        <KiZaehlerAnzeige zaehler={zaehler} />
      </div>
      {leer && (
        <label className="bkx-einfach-thema">
          <span>Worum geht es?</span>
          <input
            className="eingabe"
            name="thema"
            maxLength={300}
            value={thema}
            onChange={(e) => setThema(e.target.value)}
            placeholder="z. B. Photosynthese, 2. Klasse"
          />
        </label>
      )}
      <button
        type="button"
        className="knopf bkx-einfach-ki-knopf"
        data-ki-lernseite=""
        disabled={!ki.aktiv || laeuft || aus || (leer && thema.trim().length < 2)}
        onClick={() => void los()}
      >
        {laeuft ? "KI baut …" : "✨ Mach daraus eine Lernseite"}
      </button>
      {!ki.aktiv && <p className="leise klein">{ki.grund}</p>}
      {ki.aktiv && aus && <p className="leise klein">Für heute sind alle KI-Fragen verbraucht. Morgen geht es weiter!</p>}
    </section>
  );
}
