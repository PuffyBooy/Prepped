"use client";
import Auswahl from "@/components/Auswahl";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { verkleinern } from "@/lib/browser/bild";
import { termineUebernehmen } from "./aktionen";

type Vorschlag = { datum: string; klasse: string; fach: string; art: string; titel: string; notiz: string; kursId: number | null; doppelt: boolean };
type Zeile = Vorschlag & { an: boolean };

/** Schularbeitsplan hochladen (Foto, PDF, Excel) oder einfügen → Vorschau → als Prüfungen übernehmen */
export default function TermineImport({ kurse, arten, ki }: { kurse: { id: number; name: string }[]; arten: readonly string[]; ki: { aktiv: boolean; grund: string } }) {
  const router = useRouter();
  const datei = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [liest, setLiest] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);
  const [hinweis, setHinweis] = useState("");
  const [zeilen, setZeilen] = useState<Zeile[] | null>(null);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [speichert, starten] = useTransition();

  async function auslesen() {
    setFehler(null);
    setMeldung(null);
    const d = new FormData();
    const f = datei.current?.files?.[0];
    if (f) d.append("datei", await verkleinern(f));
    if (text.trim()) d.append("text", text);
    if (!f && !text.trim()) return setFehler("Bitte eine Datei wählen oder den Plan einfügen.");
    setLiest(true);
    try {
      const r = await fetch("/api/termine/auslesen", { method: "POST", body: d });
      const j = await r.json().catch(() => ({ ok: false, text: `Fehler (${r.status})` }));
      if (!j.ok) setFehler(j.text);
      else {
        setZeilen((j.vorschlaege as Vorschlag[]).map((v) => ({ ...v, an: v.kursId !== null && !v.doppelt })));
        setHinweis(j.hinweis ?? "");
      }
    } catch {
      setFehler("Keine Verbindung.");
    }
    setLiest(false);
  }

  const setze = (i: number, neu: Partial<Zeile>) => setZeilen((z) => z!.map((x, j) => (j === i ? { ...x, ...neu } : x)));
  const gewaehlt = zeilen?.filter((z) => z.an) ?? [];

  if (!ki.aktiv) return <p className="meldung fehler klein">{ki.grund}</p>;
  return (
    <div className="stapel">
      {!zeilen ? (
        <>
          <div className="feld">
            <label htmlFor="ti-datei">Schularbeitsplan als Foto, PDF oder Excel</label>
            <input ref={datei} id="ti-datei" className="eingabe" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,.xlsx,.csv,.txt" />
            <span className="hilfe">z. B. ein Foto vom Aushang, der PDF-Export aus WebUntis oder die Excel-Liste der Administration.</span>
          </div>
          <div className="feld">
            <label htmlFor="ti-text">… oder als Text einfügen</label>
            <textarea id="ti-text" className="eingabe" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder={"z. B.\n8a  M  1. SA  Di 12.11.\n8a  E  Test  18.11."} />
          </div>
          {fehler && <p className="meldung fehler klein">{fehler}</p>}
          <button type="button" className="knopf" style={{ justifySelf: "start" }} disabled={liest} onClick={auslesen}>
            {liest ? "Die KI liest den Plan …" : "✨ Termine auslesen"}
          </button>
        </>
      ) : (
        <>
          <p className="klein">
            {zeilen.length} Termine gefunden. Prüfe Kurs, Datum und Titel – übernommen werden nur die angehakten. Termine ohne passenden Kurs (z. B. andere
            Klassen) sind nicht angehakt.
          </p>
          {hinweis && <p className="klein">💬 {hinweis}</p>}
          <div className="tabelle-wrap">
            <table className="termine-tabelle">
              <thead>
                <tr>
                  <th aria-label="übernehmen" />
                  <th>Datum</th>
                  <th>Laut Plan</th>
                  <th>Kurs</th>
                  <th>Art</th>
                  <th>Titel</th>
                  <th>Notiz</th>
                </tr>
              </thead>
              <tbody>
                {zeilen.map((z, i) => (
                  <tr key={i} className={z.an ? "" : "leise"}>
                    <td>
                      <input type="checkbox" checked={z.an} aria-label="übernehmen" onChange={(e) => setze(i, { an: e.target.checked })} />
                    </td>
                    <td>
                      <input className="eingabe klein-eingabe" type="date" value={z.datum} onChange={(e) => setze(i, { datum: e.target.value })} />
                    </td>
                    <td className="klein">
                      {z.klasse} · {z.fach}
                      {z.doppelt && <span className="abzeichen grau">schon eingetragen</span>}
                    </td>
                    <td>
                      <Auswahl className="eingabe klein-eingabe" value={z.kursId ?? ""} onChange={(e) => setze(i, { kursId: Number(e.target.value) || null, an: Boolean(e.target.value) })}>
                        <option value="">– kein Kurs –</option>
                        {kurse.map((k) => (
                          <option key={k.id} value={k.id}>
                            {k.name}
                          </option>
                        ))}
                      </Auswahl>
                    </td>
                    <td>
                      <Auswahl className="eingabe klein-eingabe" value={z.art} onChange={(e) => setze(i, { art: e.target.value })}>
                        {arten.map((a) => (
                          <option key={a}>{a}</option>
                        ))}
                      </Auswahl>
                    </td>
                    <td>
                      <input className="eingabe klein-eingabe" value={z.titel} maxLength={80} onChange={(e) => setze(i, { titel: e.target.value })} />
                    </td>
                    <td>
                      <input className="eingabe klein-eingabe" value={z.notiz} maxLength={300} onChange={(e) => setze(i, { notiz: e.target.value })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {meldung && <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`}>{meldung.text}</p>}
          <div className="reihe">
            <button
              type="button"
              className="knopf"
              disabled={speichert || gewaehlt.length === 0 || gewaehlt.some((z) => !z.kursId)}
              onClick={() =>
                starten(async () => {
                  const r = await termineUebernehmen(gewaehlt.map((z) => ({ kursId: z.kursId, art: z.art, titel: z.titel, datum: z.datum, notiz: z.notiz, klasse: z.klasse })));
                  setMeldung(r);
                  if (r.ok) {
                    setZeilen(null);
                    setText("");
                    if (datei.current) datei.current.value = "";
                    router.refresh();
                  }
                })
              }
            >
              {gewaehlt.length} {gewaehlt.length === 1 ? "Termin" : "Termine"} übernehmen
            </button>
            <button type="button" className="knopf geist" onClick={() => setZeilen(null)}>
              Abbrechen
            </button>
          </div>
        </>
      )}
      {!zeilen && meldung && <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`}>{meldung.text}</p>}
    </div>
  );
}
