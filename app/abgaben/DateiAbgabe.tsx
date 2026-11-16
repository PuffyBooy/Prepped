"use client";
import { useRef, useState, useTransition } from "react";
import { verkleinern } from "@/lib/browser/bild";
import { abgabeDateiEntfernen } from "./aktionen";

type Datei = { id: number; dateiname: string; groesse: number };

/** Fotos/PDFs der Ausarbeitung zu einem Aufgabenblatt hochladen (nur wenn die Lehrkraft es eingeschaltet hat). */
export default function DateiAbgabe({ blattId, start, gesperrt }: { blattId: number; start: Datei[]; gesperrt: boolean }) {
  const [dateien, setDateien] = useState(start);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const [, starten] = useTransition();
  const eingabe = useRef<HTMLInputElement>(null);

  async function hochladen(liste: FileList | null) {
    if (!liste?.length) return;
    setLaeuft(true);
    setMeldung(null);
    for (const roh of Array.from(liste)) {
      const datei = await verkleinern(roh);
      const daten = new FormData();
      daten.append("datei", datei);
      const r = await fetch(`/api/abgaben/${blattId}/datei`, { method: "POST", body: daten }).then((x) => x.json()).catch(() => ({ ok: false, text: "Keine Verbindung." }));
      setMeldung({ ok: r.ok, text: r.text });
      if (r.ok && r.id) setDateien((d) => [...d, { id: r.id, dateiname: datei.name, groesse: datei.size }]);
      if (!r.ok) break;
    }
    setLaeuft(false);
    if (eingabe.current) eingabe.current.value = "";
  }

  return (
    <section className="panel">
      <h2>Ausarbeitung hochladen</h2>
      <p className="leise klein">Fotos von deinem Heft oder ein PDF. Nur du und deine Lehrkraft sehen sie.</p>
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
                  Entfernen
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!gesperrt && (
        <div className="reihe">
          <input ref={eingabe} type="file" accept="image/*,.heic,application/pdf" multiple hidden onChange={(e) => hochladen(e.target.files)} />
          <button type="button" className="knopf" disabled={laeuft} onClick={() => eingabe.current?.click()}>
            {laeuft ? "Lädt hoch …" : "📷 Foto oder PDF hochladen"}
          </button>
        </div>
      )}
      {meldung && <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`}>{meldung.text}</p>}
    </section>
  );
}
