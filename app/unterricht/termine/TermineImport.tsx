"use client";
import Auswahl from "@/components/Auswahl";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { verkleinern } from "@/lib/browser/bild";
import { termineUebernehmen } from "./aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";
import { artName } from "../sprachtexte";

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
  const sprache = useSprache();
  const t = TEXTE[sprache];
  const m = useMeldung();

  async function auslesen() {
    setFehler(null);
    setMeldung(null);
    const d = new FormData();
    const f = datei.current?.files?.[0];
    if (f) d.append("datei", await verkleinern(f));
    if (text.trim()) d.append("text", text);
    if (!f && !text.trim()) return setFehler(t.bitteDatei);
    setLiest(true);
    try {
      const r = await fetch("/api/termine/auslesen", { method: "POST", body: d });
      const j = await r.json().catch(() => ({ ok: false, text: t.fehlerStatus(r.status) }));
      if (!j.ok) setFehler(m(j.text) ?? null);
      else {
        setZeilen((j.vorschlaege as Vorschlag[]).map((v) => ({ ...v, an: v.kursId !== null && !v.doppelt })));
        setHinweis(j.hinweis ?? "");
      }
    } catch {
      setFehler(t.keineVerbindung);
    }
    setLiest(false);
  }

  const setze = (i: number, neu: Partial<Zeile>) => setZeilen((z) => z!.map((x, j) => (j === i ? { ...x, ...neu } : x)));
  const gewaehlt = zeilen?.filter((z) => z.an) ?? [];

  if (!ki.aktiv) return <p className="meldung fehler klein">{m(ki.grund)}</p>;
  return (
    <div className="stapel">
      {!zeilen ? (
        <>
          <div className="feld">
            <label htmlFor="ti-datei">{t.dateiLabel}</label>
            <input ref={datei} id="ti-datei" className="eingabe" type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,.xlsx,.csv,.txt" />
            <span className="hilfe">{t.dateiHilfe}</span>
          </div>
          <div className="feld">
            <label htmlFor="ti-text">{t.textLabel}</label>
            <textarea id="ti-text" className="eingabe" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder={t.textPlatzhalter} />
          </div>
          {fehler && <p className="meldung fehler klein">{fehler}</p>}
          <button type="button" className="knopf" style={{ justifySelf: "start" }} disabled={liest} onClick={auslesen}>
            {liest ? t.liest : t.auslesen}
          </button>
        </>
      ) : (
        <>
          <p className="klein">{t.gefunden(zeilen.length)}</p>
          {hinweis && <p className="klein">💬 {hinweis}</p>}
          <div className="tabelle-wrap">
            <table className="termine-tabelle">
              <thead>
                <tr>
                  <th aria-label={t.uebernehmen} />
                  <th>{t.datum}</th>
                  <th>{t.lautPlan}</th>
                  <th>{t.kurs}</th>
                  <th>{t.art}</th>
                  <th>{t.titelSpalte}</th>
                  <th>{t.notiz}</th>
                </tr>
              </thead>
              <tbody>
                {zeilen.map((z, i) => (
                  <tr key={i} className={z.an ? "" : "leise"}>
                    <td>
                      <input type="checkbox" checked={z.an} aria-label={t.uebernehmen} onChange={(e) => setze(i, { an: e.target.checked })} />
                    </td>
                    <td>
                      <input className="eingabe klein-eingabe" type="date" value={z.datum} onChange={(e) => setze(i, { datum: e.target.value })} />
                    </td>
                    <td className="klein">
                      {z.klasse} · {z.fach}
                      {z.doppelt && <span className="abzeichen grau">{t.schonEingetragen}</span>}
                    </td>
                    <td>
                      <Auswahl className="eingabe klein-eingabe" value={z.kursId ?? ""} onChange={(e) => setze(i, { kursId: Number(e.target.value) || null, an: Boolean(e.target.value) })}>
                        <option value="">{t.keinKurs}</option>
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
                          // gespeichert wird der deutsche Name (value), angezeigt in der Sprache der Seite
                          <option key={a} value={sprache === "de" ? undefined : a}>
                            {artName(a, sprache)}
                          </option>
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
          {meldung && <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`}>{m(meldung.text)}</p>}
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
              {t.uebernehmenKnopf(gewaehlt.length)}
            </button>
            <button type="button" className="knopf geist" onClick={() => setZeilen(null)}>
              {t.abbrechen}
            </button>
          </div>
        </>
      )}
      {!zeilen && meldung && <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`}>{m(meldung.text)}</p>}
    </div>
  );
}
