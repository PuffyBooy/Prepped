"use client";

import "./einfach.css";
import { useState } from "react";
import { PlusMarke } from "@/components/PlusAbzeichen";
import type { BaukastenModus, KiZaehler } from "@/lib/baukasten-modus";
import type { Block } from "@/lib/bloecke";
import type { PlusPhase } from "@/lib/plus-funktionen";
import { baukastenKiZaehlerAktion, baukastenLernseiteAktion, baukastenModusAktion } from "./modus-aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";
import { KiZustimmenLink } from "@/components/KiZustimmen";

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
  const t = TEXTE[useSprache()];
  const waehlen = (m: BaukastenModus) => {
    if (m === modus) return;
    setModus(m);
    void baukastenModusAktion(m).catch(() => {});
  };
  return (
    <div className="bkx-modus" role="radiogroup" aria-label={t.modus} data-modus-schalter={modus}>
      {(
        [
          ["einfach", t.einfachName],
          ["profi", t.profiName],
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
  const t = TEXTE[useSprache()];
  if (!zaehler) return null;
  return (
    <span className="ki-zaehler" data-ki-zaehler={zaehler.uebrig} title={t.zaehlerTitel}>
      {t.zaehler(zaehler.uebrig, zaehler.limit)}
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
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const [thema, setThema] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const aus = zaehler !== null && zaehler.uebrig <= 0;
  const los = async () => {
    if (!leer && !window.confirm(t.lernseiteFrage)) return;
    setLaeuft(true);
    setMeldung("");
    await vorher();
    const r = await baukastenLernseiteAktion(seiteId, thema.trim()).catch(() => ({ ok: false as const, text: t.keineVerbindung }));
    setLaeuft(false);
    if (!r.ok) {
      setMeldung(m(r.text) ?? r.text);
      if (zaehler) setZaehler(await baukastenKiZaehlerAktion().catch(() => zaehler));
      return;
    }
    if (zaehler) setZaehler(r.zaehler);
    einsetzen(r.ergebnis.bloecke);
    setMeldung(t.lernseiteFertig(r.ergebnis.bloecke.length, r.ergebnis.hinweis));
  };
  return (
    <section className="bkx-einfach-ki" aria-label={t.kiBautLernseite}>
      <div className="bkx-einfach-ki-kopf">
        <PlusMarke funktion="baukasten_lernseite" phase={phase} />
        <KiZaehlerAnzeige zaehler={zaehler} />
      </div>
      {leer && (
        <label className="bkx-einfach-thema">
          <span>{t.worum}</span>
          <input
            className="eingabe"
            name="thema"
            maxLength={300}
            value={thema}
            onChange={(e) => setThema(e.target.value)}
            placeholder={t.worumPlatzhalter}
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
        {laeuft ? t.kiBaut : t.machLernseite}
      </button>
      {!ki.aktiv && (
        <p className="leise klein">
          {m(ki.grund)}
          <KiZustimmenLink text={ki.grund} />
        </p>
      )}
      {ki.aktiv && aus && <p className="leise klein">{t.verbraucht}</p>}
    </section>
  );
}
