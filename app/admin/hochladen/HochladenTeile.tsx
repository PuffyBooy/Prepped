"use client";
import Auswahl from "@/components/Auswahl";
import { STUFEN, stufeName } from "@/lib/stufen";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { verkleinern } from "@/lib/browser/bild";
import { hochladen } from "@/app/unterricht/stoff/MaterialHochladen";
import { stoffBauEntscheiden, stoffBauStartenAktion, type Ergebnis } from "../aktionen";

type Fach = { slug: string; name: string };
type Pruefung = { id: number; fach: string; text: string };
type Datei = { name: string; prozent: number; id?: number; fehler?: string };


/** Formular: Fach, Stufe, wofür (Prüfung oder freier Text), Dateien, Hinweis → „Mach daraus Stoff“ */
export function HochladenFormular({ faecher, pruefungen, accept, maxMb, aus, startFach }: { faecher: Fach[]; pruefungen: Pruefung[]; accept: string; maxMb: number; aus: boolean; startFach?: string }) {
  const router = useRouter();
  const eingabe = useRef<HTMLInputElement>(null);
  const [fach, setFach] = useState(faecher.some((f) => f.slug === startFach) ? startFach! : (faecher[0]?.slug ?? ""));
  const [stufe, setStufe] = useState("");
  const [pruefung, setPruefung] = useState("");
  const [wofuer, setWofuer] = useState("");
  const [hinweis, setHinweis] = useState("");
  const [erlaubt, setErlaubt] = useState(false);
  const [dateien, setDateien] = useState<Datei[]>([]);
  const [laedt, setLaedt] = useState(false);
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const [startet, starten] = useTransition();
  const passende = pruefungen.filter((p) => p.fach === fach);

  async function dazu(liste: FileList | null) {
    if (!liste?.length) return;
    setLaedt(true);
    let index = dateien.length - 1;
    for (const roh of [...liste]) {
      const datei = await verkleinern(roh);
      index++;
      const hier = index;
      setDateien((d) => [...d, { name: datei.name, prozent: 0 }]);
      const setzen = (x: Partial<Datei>) => setDateien((d) => d.map((y, j) => (j === hier ? { ...y, ...x } : y)));
      if (datei.size > maxMb * 1024 * 1024) {
        setzen({ fehler: `zu groß (höchstens ${maxMb} MB)` });
        continue;
      }
      const r = await hochladen(datei, `/api/material/hochladen?${new URLSearchParams({ name: datei.name, urheberrecht: "1" })}`, (prozent) => setzen({ prozent }));
      setzen({ prozent: 100, id: r.ok ? r.id : undefined, fehler: r.ok ? undefined : r.text });
    }
    setLaedt(false);
    if (eingabe.current) eingabe.current.value = "";
  }

  const ids = dateien.map((d) => d.id).filter((x): x is number => Boolean(x));

  return (
    <form
      className="panel stapel"
      onSubmit={(e) => {
        e.preventDefault();
        starten(async () => {
          const r = await stoffBauStartenAktion({
            fach,
            stufe: stufe ? Number(stufe) : null,
            pruefungId: pruefung ? Number(pruefung) : null,
            wofuer,
            hinweis,
            materialIds: ids,
          });
          setErgebnis(r);
          if (r.ok) {
            setDateien([]);
            setHinweis("");
            router.refresh();
          }
        });
      }}
    >
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="h-fach">Fach</label>
          <Auswahl id="h-fach" className="eingabe" value={fach} onChange={(e) => (setFach(e.target.value), setPruefung(""))} required>
            {faecher.map((f) => (
              <option key={f.slug} value={f.slug}>
                {f.name}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="h-stufe">Für welche Klasse?</label>
          <Auswahl id="h-stufe" className="eingabe" value={stufe} onChange={(e) => setStufe(e.target.value)}>
            <option value="">für alle Klassen</option>
            {STUFEN.map((s) => (
              <option key={s} value={s}>
                {stufeName(s)}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="h-pruefung">
            Wofür? <span className="leise">optional</span>
          </label>
          <Auswahl id="h-pruefung" className="eingabe" value={pruefung} onChange={(e) => setPruefung(e.target.value)}>
            <option value="">keine Prüfung</option>
            {passende.map((p) => (
              <option key={p.id} value={p.id}>
                für {p.text}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="h-wofuer">
            oder als Text <span className="leise">optional</span>
          </label>
          <input id="h-wofuer" className="eingabe" value={wofuer} maxLength={120} placeholder="z. B. 2. Schularbeit, Jänner" onChange={(e) => setWofuer(e.target.value)} />
        </div>
      </div>

      <label className="haken klein">
        <input type="checkbox" checked={erlaubt} onChange={(e) => setErlaubt(e.target.checked)} />
        <span>Ich darf dieses Material verwenden (selbst erstellt, frei lizenziert oder kleine Teile für den Unterricht, § 42g UrhG).</span>
      </label>
      <div className="feld">
        <label htmlFor="h-dateien">Fotos, PDFs, Word, PowerPoint</label>
        <input ref={eingabe} id="h-dateien" className="eingabe" type="file" multiple accept={accept} disabled={!erlaubt || laedt || aus} onChange={(e) => dazu(e.target.files)} />
      </div>
      {dateien.length > 0 && (
        <ul className="einfach-liste klein">
          {dateien.map((d, i) => (
            <li key={i}>
              {d.name} – {d.fehler ? <span className="fehler-text">{d.fehler}</span> : d.id ? "✓" : `${d.prozent} %`}
            </li>
          ))}
        </ul>
      )}
      <div className="feld">
        <label htmlFor="h-hinweis">
          Hinweis für die KI <span className="leise">optional</span>
        </label>
        <textarea id="h-hinweis" className="eingabe" rows={2} maxLength={1000} value={hinweis} placeholder="z. B. „Stunde vom 10.11., Schwerpunkt Flächen unter Kurven“" onChange={(e) => setHinweis(e.target.value)} />
      </div>
      {ergebnis && <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`}>{ergebnis.text}</p>}
      <div className="reihe">
        <button className="knopf" type="submit" disabled={aus || laedt || startet || ids.length === 0}>
          {startet ? "Startet …" : "Mach daraus Stoff"}
        </button>
        {ids.length > 0 && <span className="leise klein">{ids.length} {ids.length === 1 ? "Datei" : "Dateien"} bereit</span>}
      </div>
    </form>
  );
}

/** Solange etwas läuft: alle paar Sekunden neu laden, damit der Stand stimmt */
export function NeuLaden() {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}

export function BauEntscheiden({ id, fertig }: { id: number; fertig: boolean }) {
  const router = useRouter();
  const [e, setE] = useState<Ergebnis | null>(null);
  const [laeuft, starten] = useTransition();
  const los = (uebernehmen: boolean) =>
    starten(async () => {
      const r = await stoffBauEntscheiden(id, uebernehmen);
      setE(r);
      router.refresh();
    });
  return (
    <div className="stapel" style={{ gap: 6 }}>
      <div className="reihe">
        {fertig && (
          <button type="button" className="knopf" disabled={laeuft} onClick={() => los(true)}>
            Übernehmen
          </button>
        )}
        <button type="button" className="knopf geist" disabled={laeuft} onClick={() => window.confirm("Alles, was dabei gebaut wurde, wieder löschen?") && los(false)}>
          Verwerfen
        </button>
      </div>
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{e.text}</p>}
    </div>
  );
}
