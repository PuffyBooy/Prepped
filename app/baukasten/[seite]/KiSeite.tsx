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

/**
 * „Ganze Seite mit KI verbessern“ (oben in der Leiste, in Einfach und Profi, ohne dass ein Baustein gewählt sein muss):
 * Wunsch eintippen oder einen Vorschlag antippen, optional erst mit der KI besprechen (derselbe Klär-Chat wie bei
 * „Eigener Wunsch …“), dann baut die KI die ganze Seite neu oder hängt am Ende etwas an. Eingesetzt wird wie bei
 * „KI für diesen Baustein“ (setData mit Verlauf) – Strg+Z macht es rückgängig.
 */

const usePuck = createUsePuck();

/** Schnell-Vorschläge: füllen das Wunsch-Feld (zum Anpassen), gebaut wird erst auf Knopfdruck */
const VORSCHLAEGE: [string, string][] = [
  ["Verbessern", "Verbessere die ganze Seite: klarer, fachlich richtig, gut gegliedert. Inhalt und Umfang bleiben gleich."],
  ["Einfacher", "Erkläre alles einfacher: kürzere Sätze, Alltagsbeispiele, Fachbegriffe kurz erklärt."],
  ["Mehr Beispiele", "Füge an den wichtigen Stellen passende Beispiele dazu (z. B. als Beispiel-Kasten)."],
  ["Übungen dazu", "Häng am Ende passende Übungen zum Inhalt der Seite an (Quiz, Lückentext oder Aufgaben). Der Rest bleibt, wie er ist."],
  ["Kürzer", "Mach die Seite kürzer: nur das Wichtigste, nichts doppelt."],
];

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
      setMeldung("Die Seite lässt sich gerade nicht lesen – bitte speichern und neu laden.");
      return null;
    }
  };

  const los = async (auftrag: string) => {
    const bloecke = jetzigeBloecke();
    if (!bloecke) return;
    setLaeuft(true);
    setMeldung("");
    const r = await baukastenSeiteKiAktion(seiteId, bloecke, auftrag).catch(() => ({ ok: false as const, text: "Keine Verbindung zum Server." }));
    setLaeuft(false);
    // KI-Zähler nachziehen (ein Fehlversuch zählt nicht)
    if (zaehler) void baukastenKiZaehlerAktion().then(setZaehler, () => {});
    if (!r.ok) return setMeldung(r.text);
    const { ergebnis } = r;
    const neu = zuPuck(ergebnis.bloecke).content.map((e) => ({ ...e, props: { ...e.props, id: `${e.type}-${neueId()}` } }));
    const daten = structuredClone(getPuck().appState.data) as PuckDaten;
    if (ergebnis.ersetzen) daten.content = neu;
    else daten.content.push(...neu);
    dispatch({ type: "setData", data: daten, recordHistory: true });
    setWunsch("");
    setOffen(false);
    const n = (z: number) => `${z} ${z === 1 ? "Baustein" : "Bausteine"}`;
    setMeldung(
      `KI: ${ergebnis.ersetzen ? `Seite überarbeitet – ${n(ergebnis.neu)} neu, ${ergebnis.behalten} unverändert` : `${n(ergebnis.neu)} am Ende eingefügt`} – Strg+Z macht es rückgängig.${ergebnis.hinweis ? ` Hinweis: ${ergebnis.hinweis}` : ""}`,
    );
  };

  return (
    <div className="bkx-ki-seite-wrap" data-ki-seite="">
      <button
        type="button"
        className="knopf klein lime"
        aria-expanded={offen}
        title={leer ? "Die Seite ist noch leer" : "Die KI überarbeitet die ganze Seite nach deinem Wunsch"}
        onClick={() => setOffen((o) => !o)}
      >
        {laeuft ? "KI arbeitet …" : "✨ Ganze Seite mit KI verbessern"}
      </button>
      {offen && (
        <section className="bkx-ki-seite panel" role="dialog" aria-label="Ganze Seite mit KI verbessern">
          <div className="bkx-ki-seite-kopf">
            <span className="tag">KI für die ganze Seite</span>
            {modi && (
              <span className="bkx-ki-plus">
                <PlusMarke funktion="baukasten_ki" phase={modi.phase} />
                <KiZaehlerAnzeige zaehler={zaehler} />
              </span>
            )}
            <button type="button" className="knopf geist klein" aria-label="Schließen" onClick={() => setOffen(false)}>
              ✕
            </button>
          </div>
          {!ki.aktiv && <p className="leise klein">{ki.grund}</p>}
          {ki.aktiv && aus && <p className="leise klein">Für heute sind alle KI-Fragen verbraucht. Morgen geht es weiter!</p>}
          {ki.aktiv && leer && <p className="leise klein">Die Seite ist noch leer – schreib zuerst etwas darauf oder bau sie mit KI aus Material.</p>}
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
              <div className="bkx-ki-seite-chips" role="group" aria-label="Vorschläge">
                {VORSCHLAEGE.map(([name, text]) => (
                  <button key={name} type="button" className="bkx-chip" aria-pressed={wunsch === text} disabled={gesperrt} onClick={() => setWunsch(text)}>
                    {name}
                  </button>
                ))}
              </div>
              <label htmlFor="bkx-ki-seite-wunsch" className="klein">
                Was soll die KI mit der ganzen Seite tun?
              </label>
              <textarea
                className="eingabe"
                id="bkx-ki-seite-wunsch"
                name="seitenwunsch"
                rows={3}
                maxLength={2000}
                value={wunsch}
                onChange={(e) => setWunsch(e.target.value)}
                placeholder="z. B. einfacher für die 2. Klasse, mehr Beispiele, am Ende 5 Übungen dazu"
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
                  💬 Mit der KI besprechen
                </button>
                <button type="button" className="knopf klein" disabled={gesperrt || wunsch.trim().length < 3} onClick={() => void los(wunsch.trim())}>
                  {laeuft ? "KI arbeitet …" : "Jetzt bauen"}
                </button>
              </div>
              <p className="leise klein">Bilder, Videos und Layouts bleiben erhalten. Bei sehr langen Seiten wähle einen Abschnitt und nutze die KI für diesen Baustein.</p>
            </>
          )}
        </section>
      )}
    </div>
  );
}
