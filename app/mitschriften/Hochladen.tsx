"use client";
import Auswahl from "@/components/Auswahl";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { hochladen } from "@/lib/browser/hochladen";
import Ikon from "@/components/Ikon";

type Ziel = { wert: string; name: string; themen: { wert: string; name: string }[] };
type Zeile = { name: string; status: "wartet" | "laeuft" | "ok" | "fehler"; text?: string; prozent?: number };

/**
 * Mitschriften hochladen: mehrere Dateien auswählen, sie gehen nacheinander einzeln an den Server
 * (eine kaputte Datei stoppt nicht die anderen). Roh und gestreamt (lib/browser/hochladen.ts), ab 16 MB in Teilen –
 * nach einem Abbruch geht es an derselben Stelle weiter. Mit Fortschritt in Prozent.
 */
export default function Hochladen({
  ziele,
  kurse,
  accept,
  maxMb,
  erlaubtText,
  gruppe,
}: {
  /** in dieser Gruppe/Klasse teilen (deren Mitglieder sehen die Datei) */
  gruppe?: number;
  ziele: Ziel[];
  kurse: { id: number; name: string }[];
  accept: string;
  maxMb: number;
  erlaubtText: string;
}) {
  const router = useRouter();
  const dateiRef = useRef<HTMLInputElement>(null);
  const [fuer, setFuer] = useState("");
  const [kurs, setKurs] = useState(kurse.length === 1 ? String(kurse[0].id) : "");
  const [notiz, setNotiz] = useState("");
  const [zeilen, setZeilen] = useState<Zeile[]>([]);
  const [laeuft, setLaeuft] = useState(false);
  const [gewaehlt, setGewaehlt] = useState<string[]>([]);
  const [drueber, setDrueber] = useState(false);
  const merken = () => setGewaehlt([...(dateiRef.current?.files ?? [])].map((d) => d.name));

  async function los(e: React.FormEvent) {
    e.preventDefault();
    const dateien = [...(dateiRef.current?.files ?? [])];
    if (!dateien.length || laeuft) return;
    setLaeuft(true);
    const liste: Zeile[] = dateien.map((d) => ({ name: d.name, status: "wartet" }));
    setZeilen([...liste]);
    for (let i = 0; i < dateien.length; i++) {
      const d = dateien[i];
      liste[i] = { ...liste[i], status: "laeuft" };
      setZeilen([...liste]);
      if (d.size > maxMb * 1024 * 1024) {
        liste[i] = { name: d.name, status: "fehler", text: `zu groß (höchstens ${maxMb} MB)` };
        setZeilen([...liste]);
        continue;
      }
      if (d.size === 0) {
        liste[i] = { name: d.name, status: "fehler", text: "Die Datei ist leer." };
        setZeilen([...liste]);
        continue;
      }
      const p = new URLSearchParams({ name: d.name, fuer, kurs, notiz, ...(gruppe ? { gruppe: String(gruppe) } : {}) });
      const r = await hochladen(d, { einzeln: `/api/hochladen/mitschrift?${p}`, teile: `/api/hochladen/teile?zweck=mitschrift&${p}`, maxMb }, (prozent) => {
        liste[i] = { ...liste[i], prozent };
        setZeilen([...liste]);
      });
      liste[i] = { name: d.name, status: r.ok ? "ok" : "fehler", text: r.ok ? "angekommen" : r.text };
      setZeilen([...liste]);
    }
    setLaeuft(false);
    if (dateiRef.current) dateiRef.current.value = "";
    setGewaehlt([]);
    router.refresh();
  }

  return (
    <form onSubmit={los} className="stapel" style={{ gap: 16 }}>
      <div className="feld">
        <label
          htmlFor="ms-datei"
          className={`ablage${drueber ? " drueber" : ""}${gewaehlt.length ? " gewaehlt" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDrueber(true);
          }}
          onDragLeave={() => setDrueber(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrueber(false);
            if (dateiRef.current && e.dataTransfer.files.length) {
              dateiRef.current.files = e.dataTransfer.files;
              merken();
            }
          }}
        >
          <span className="ablage-ikonen" aria-hidden>
            <span className="ikon-kachel">
              <Ikon name="kamera" />
            </span>
            <span className="ikon-kachel">
              <Ikon name="datei" />
            </span>
          </span>
          <b>{gewaehlt.length ? (gewaehlt.length === 1 ? gewaehlt[0] : `${gewaehlt.length} Dateien gewählt`) : "Dateien hierher ziehen oder auswählen"}</b>
          <span className="ablage-text">{gewaehlt.length ? "Andere wählen? Einfach nochmal tippen." : "Foto vom Heft, PDF oder Arbeitsblatt. Mehrere auf einmal gehen auch."}</span>
          <span className="knopf hell klein" aria-hidden>
            Dateien wählen
          </span>
        </label>
        <input ref={dateiRef} className="sr-only" id="ms-datei" type="file" multiple accept={accept} required onChange={merken} />
        <span className="hilfe">
          {erlaubtText}, höchstens {maxMb} MB pro Datei. Bei GoodNotes am besten „Exportieren → PDF“, die .goodnotes-Datei geht aber auch.
        </span>
      </div>
      <div className="formular-raster">
        {kurse.length > 0 && (
          <div className="feld">
            <label htmlFor="ms-kurs">An wen?</label>
            <Auswahl className="eingabe" id="ms-kurs" value={kurs} onChange={(e) => setKurs(e.target.value)}>
              {kurse.map((k) => (
                <option key={k.id} value={k.id}>
                  Lehrkraft von {k.name}
                </option>
              ))}
              <option value="">Admin (allgemein)</option>
            </Auswahl>
          </div>
        )}
        <div className="feld">
          <label htmlFor="ms-fuer">Fach / Thema</label>
          <Auswahl className="eingabe" id="ms-fuer" value={fuer} onChange={(e) => setFuer(e.target.value)}>
            <option value="">Allgemein / neues Thema</option>
            {ziele.map((f) => (
              <optgroup key={f.wert} label={f.name}>
                <option value={f.wert}>{f.name} allgemein</option>
                {f.themen.map((t) => (
                  <option key={t.wert} value={t.wert}>
                    {t.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="ms-notiz">Notiz (optional)</label>
          <input className="eingabe" id="ms-notiz" value={notiz} onChange={(e) => setNotiz(e.target.value.slice(0, 500))} placeholder="z. B. Mitschrift vom 12.11., Seite 2 fehlt" />
        </div>
      </div>
      {zeilen.length > 0 && (
        <ul className="upload-liste" aria-live="polite">
          {zeilen.map((z, i) => (
            <li key={i} className={z.status}>
              <span className="mono">{z.name}</span>
              <span>{z.status === "wartet" ? "wartet …" : z.status === "laeuft" ? `wird hochgeladen … ${z.prozent ?? 0} %` : `${z.status === "ok" ? "✓" : "✗"} ${z.text}`}</span>
            </li>
          ))}
        </ul>
      )}
      <button className="knopf lime gross" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
        <Ikon name="hochladen" />
        {laeuft ? "Lädt hoch …" : "Hochladen"}
      </button>
    </form>
  );
}
