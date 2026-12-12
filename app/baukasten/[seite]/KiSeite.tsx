"use client";

import { createUsePuck, useGetPuck } from "@puckeditor/core";
import { useState } from "react";
import KiKlaeren from "@/app/unterricht/stoff/KiKlaeren";
import { PlusMarke } from "@/components/PlusAbzeichen";
import { ausPuck, zuPuck, type PuckDaten } from "@/lib/baukasten/umwandler";
import { neueId, type SeitenBlock } from "@/lib/bloecke";
import type { KiZaehler } from "@/lib/baukasten-modus";
import { KiZaehlerAnzeige, type Modi } from "./Einfach";
import { baukastenSeiteKiAktion, baukastenSeiteKlaerenAktion } from "./aktionen";
import { baukastenKiZaehlerAktion } from "./modus-aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/**
 * „Ganze Seite mit KI verbessern“ (oben in der Leiste, in Einfach und Profi, ohne dass ein Baustein gewählt sein muss):
 * Wunsch eintippen oder einen Vorschlag antippen, optional erst mit der KI besprechen (derselbe Klär-Chat wie bei
 * „Eigener Wunsch …“), dann baut die KI die ganze Seite neu oder hängt am Ende etwas an. Eingesetzt wird wie bei
 * „KI für diesen Baustein“ (setData mit Verlauf) – Strg+Z macht es rückgängig.
 */

const usePuck = createUsePuck();

/** Schnell-Vorschläge (TEXTE.vorschlaege): füllen das Wunsch-Feld (zum Anpassen), gebaut wird erst auf Knopfdruck */

export default function KiSeite({
  seiteId,
  ki,
  modi,
  zaehler,
  setZaehler,
  setMeldung,
}: {
  seiteId: number;
  ki: { aktiv: boolean; grund: string };
  modi: Modi | null;
  zaehler: KiZaehler | null;
  setZaehler: (z: KiZaehler) => void;
  setMeldung: (t: string) => void;
}) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const dispatch = usePuck((s) => s.dispatch);
  const leer = usePuck((s) => s.appState.data.content.length === 0);
  const getPuck = useGetPuck();
  const [offen, setOffen] = useState(false);
  const [wunsch, setWunsch] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  // Klär-Chat: Wunsch und Seite zum Zeitpunkt des Besprechens
  const [klaeren, setKlaeren] = useState<{ wunsch: string; bloecke: SeitenBlock[] } | null>(null);
  const aus = zaehler !== null && zaehler.uebrig <= 0;
  const gesperrt = !ki.aktiv || laeuft || aus || leer;

  /** Die Seite so, wie sie gerade im Editor steht (auch ungespeichert) */
  const jetzigeBloecke = (): SeitenBlock[] | null => {
    try {
      return ausPuck(getPuck().appState.data as PuckDaten);
    } catch {
      setMeldung(t.seiteUnlesbar);
      return null;
    }
  };

  const los = async (auftrag: string) => {
    const bloecke = jetzigeBloecke();
    if (!bloecke) return;
    setLaeuft(true);
    setMeldung("");
    const r = await baukastenSeiteKiAktion(seiteId, bloecke, auftrag).catch(() => ({ ok: false as const, text: t.keineVerbindung }));
    setLaeuft(false);
    // KI-Zähler nachziehen (ein Fehlversuch zählt nicht)
    if (zaehler) void baukastenKiZaehlerAktion().then(setZaehler, () => {});
    if (!r.ok) return setMeldung(m(r.text) ?? r.text);
    const { ergebnis } = r;
    const neu = zuPuck(ergebnis.bloecke).content.map((e) => ({ ...e, props: { ...e.props, id: `${e.type}-${neueId()}` } }));
    const daten = structuredClone(getPuck().appState.data) as PuckDaten;
    if (ergebnis.ersetzen) daten.content = neu;
    else daten.content.push(...neu);
    dispatch({ type: "setData", data: daten, recordHistory: true });
    setWunsch("");
    setOffen(false);
    setMeldung(t.kiSeiteFertig(ergebnis.ersetzen, ergebnis.neu, ergebnis.behalten, ergebnis.hinweis));
  };

  return (
    <div className="bkx-ki-seite-wrap" data-ki-seite="">
      <button
        type="button"
        className="knopf klein lime"
        aria-expanded={offen}
        title={leer ? t.seiteLeerTitel : t.seiteKiTitel}
        onClick={() => setOffen((o) => !o)}
      >
        {laeuft ? t.kiArbeitet : t.ganzeSeite}
      </button>
      {offen && (
        <section className="bkx-ki-seite panel" role="dialog" aria-label={t.ganzeSeiteDialog}>
          <div className="bkx-ki-seite-kopf">
            <span className="tag">{t.kiGanzeSeite}</span>
            {modi && (
              <span className="bkx-ki-plus">
                <PlusMarke funktion="baukasten_ki" phase={modi.phase} />
                <KiZaehlerAnzeige zaehler={zaehler} />
              </span>
            )}
            <button type="button" className="knopf geist klein" aria-label={t.schliessen} onClick={() => setOffen(false)}>
              ✕
            </button>
          </div>
          {!ki.aktiv && <p className="leise klein">{m(ki.grund)}</p>}
          {ki.aktiv && aus && <p className="leise klein">{t.verbraucht}</p>}
          {ki.aktiv && leer && <p className="leise klein">{t.seiteLeer}</p>}
          {klaeren ? (
            <KiKlaeren
              fragen={(verlauf) => baukastenSeiteKlaerenAktion(seiteId, klaeren.bloecke, klaeren.wunsch, verlauf)}
              onBauen={(auftrag) => {
                setKlaeren(null);
                void los(auftrag);
              }}
              onAbbrechen={() => setKlaeren(null)}
            />
          ) : (
            <>
              <div className="bkx-ki-seite-chips" role="group" aria-label={t.vorschlaegeLabel}>
                {t.vorschlaege.map(([name, text]) => (
                  <button key={name} type="button" className="bkx-chip" aria-pressed={wunsch === text} disabled={gesperrt} onClick={() => setWunsch(text)}>
                    {name}
                  </button>
                ))}
              </div>
              <label htmlFor="bkx-ki-seite-wunsch" className="klein">
                {t.seitenWunschFrage}
              </label>
              <textarea
                className="eingabe"
                id="bkx-ki-seite-wunsch"
                name="seitenwunsch"
                rows={3}
                maxLength={2000}
                value={wunsch}
                onChange={(e) => setWunsch(e.target.value)}
                placeholder={t.seitenWunschPlatzhalter}
              />
              <div className="bkx-ki-seite-knoepfe">
                <button
                  type="button"
                  className="knopf geist klein"
                  disabled={gesperrt || wunsch.trim().length < 3}
                  onClick={() => {
                    const bloecke = jetzigeBloecke();
                    if (bloecke) setKlaeren({ wunsch: wunsch.trim(), bloecke });
                  }}
                >
                  {t.besprechen}
                </button>
                <button type="button" className="knopf klein" disabled={gesperrt || wunsch.trim().length < 3} onClick={() => void los(wunsch.trim())}>
                  {laeuft ? t.kiArbeitet : t.jetztBauen}
                </button>
              </div>
              <p className="leise klein">{t.seiteHinweis}</p>
            </>
          )}
        </section>
      )}
    </div>
  );
}
