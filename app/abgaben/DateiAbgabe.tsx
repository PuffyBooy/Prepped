"use client";
import { useRef, useState, useTransition } from "react";
import { verkleinern } from "@/lib/browser/bild";
import { hochladen as senden } from "@/lib/browser/hochladen";
import { umfrageAnfragen } from "@/components/umfrage/umfrage-client";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { abgabeDateiEntfernen } from "./aktionen";
import { TEXTE } from "./texte";

type Datei = { id: number; dateiname: string; groesse: number };

/**
 * Fotos/PDFs der Ausarbeitung zu einem Aufgabenblatt hochladen (nur wenn die Lehrkraft es eingeschaltet hat).
 * Roh und gestreamt (lib/browser/hochladen.ts), große PDFs in Teilen, mit Fortschritt in Prozent.
 */
export default function DateiAbgabe({ blattId, start, gesperrt, maxMb }: { blattId: number; start: Datei[]; gesperrt: boolean; maxMb: number }) {
  const t = TEXTE[useSprache()].datei;
  const m = useMeldung();
  const [dateien, setDateien] = useState(start);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, setLaeuft] = useState<number | null>(null);
  const [, starten] = useTransition();
  const eingabe = useRef<HTMLInputElement>(null);

  async function hochladen(liste: FileList | null) {
    if (!liste?.length) return;
    setLaeuft(0);
    setMeldung(null);
    let geklappt = false;
    for (const roh of Array.from(liste)) {
      const datei = await verkleinern(roh);
      if (datei.size > maxMb * 1024 * 1024) {
        setMeldung({ ok: false, text: t.zuGross(datei.name, maxMb) });
        break;
      }
      setLaeuft(0);
      const p = new URLSearchParams({ name: datei.name });
      const r = await senden(datei, { einzeln: `/api/hochladen/abgabe/${blattId}?${p}`, teile: `/api/hochladen/teile?zweck=abgabe&blatt=${blattId}&${p}`, maxMb }, setLaeuft);
      setMeldung({ ok: r.ok, text: r.text });
      const id = r.id;
      if (r.ok && id) {
        setDateien((d) => [...d, { id, dateiname: datei.name, groesse: datei.size }]);
        geklappt = true;
      }
      if (!r.ok) break;
    }
    setLaeuft(null);
    if (eingabe.current) eingabe.current.value = "";
    // Aktives Feedback (lib/umfragen.ts): nach erfolgreichem Hochladen vielleicht fragen, wie einfach das Abgeben war
    if (geklappt) umfrageAnfragen("abgabe", { bezug: String(blattId), verzoegerung: 1200 });
  }

  return (
    <section className="panel">
      <h2>{t.titel}</h2>
      <p className="leise klein">{t.text(maxMb)}</p>
      {dateien.length > 0 && (
        <ul className="stapel" style={{ gap: 6, listStyle: "none", margin: 0, padding: 0 }}>
          {dateien.map((d) => (
            <li key={d.id} className="reihe" style={{ gap: 8 }}>
              <a href={`/api/abgaben/datei/${d.id}`} target="_blank" rel="noopener" className="datei-link">
                📎 {d.dateiname}
              </a>
              <span className="leise klein">{Math.max(1, Math.round(d.groesse / 1024))} KB</span>
              {!gesperrt && (
                <button
                  type="button"
                  className="knopf geist klein"
                  onClick={() =>
                    starten(async () => {
                      const r = await abgabeDateiEntfernen(d.id);
                      setMeldung(r);
                      if (r.ok) setDateien((x) => x.filter((y) => y.id !== d.id));
                    })
                  }
                >
                  {t.entfernen}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!gesperrt && (
        <div className="reihe">
          <input ref={eingabe} type="file" accept="image/*,.heic,application/pdf" multiple hidden onChange={(e) => hochladen(e.target.files)} />
          <button type="button" className="knopf" disabled={laeuft !== null} onClick={() => eingabe.current?.click()}>
            {laeuft !== null ? t.laedt(laeuft) : t.hochladen}
          </button>
        </div>
      )}
      {meldung && <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`}>{m(meldung.text)}</p>}
    </section>
  );
}
