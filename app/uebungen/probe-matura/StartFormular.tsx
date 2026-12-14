"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Auswahl from "@/components/Auswahl";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { noteText, zahl } from "../texte";
import { pmNeuAktion } from "./aktionen";
import { TEXTE } from "./texte";

export type PmFachInfo = {
  id: string;
  name: string;
  kurz: string;
  dauer: number;
  kurzMinuten: number;
  aufgabenGanz: number;
  aufgabenKurz: number;
  teile: { id: string; name: string; punkte: number }[];
  bereiche: { id: string; name: string }[];
  niveaus: string[];
  thema: { label: string; platzhalter: string } | null;
  grenzen: number[];
  max: number;
  offiziell: boolean;
  quelle: string;
  stand: string;
  regeln: string[];
};

/** Start: Matura-Fach, ganze Matura oder kurze Probe, optional Bereich/Niveau/Thema; dazu der Beurteilungsschlüssel */
export default function StartFormular({ faecher, start }: { faecher: PmFachInfo[]; start: string }) {
  const sprache = useSprache();
  const t = TEXTE[sprache];
  const m = useMeldung();
  const router = useRouter();
  const [fachId, setFachId] = useState(start);
  const [umfang, setUmfang] = useState<"ganz" | "kurz">("kurz");
  const [bereich, setBereich] = useState("gemischt");
  const [niveau, setNiveau] = useState("");
  const [thema, setThema] = useState("");
  const [meldung, setMeldung] = useState<string | null>(null);
  const [laeuft, starten] = useTransition();
  const f = faecher.find((x) => x.id === fachId) ?? faecher[0];
  const pz = (x: number) => (Number.isInteger(x) ? String(x) : zahl(x, sprache, 1));
  const niveauWert = f.niveaus.includes(niveau) ? niveau : (f.niveaus[f.niveaus.length - 1] ?? "");

  return (
    <form
      className="app-kachel stapel app-formular"
      data-test="pm-start"
      onSubmit={(e) => {
        e.preventDefault();
        setMeldung(null);
        starten(async () => {
          const r = await pmNeuAktion(f.id, umfang, f.bereiche.length ? bereich : "", niveauWert, f.thema ? thema : "");
          if (r.ok && r.id) router.push(`/uebungen/probe-matura/${r.id}`);
          else setMeldung(r.text);
        });
      }}
    >
      <div className="feld">
        <label htmlFor="pm-fach">{t.fach}</label>
        <Auswahl className="eingabe" id="pm-fach" value={f.id} onChange={(e) => setFachId(e.target.value)}>
          {faecher.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </Auswahl>
        <small className="leise">{f.kurz}</small>
      </div>

      <fieldset className="stapel" style={{ border: 0, padding: 0, margin: 0, gap: 8 }}>
        <legend className="klein" style={{ fontWeight: 700, marginBottom: 6 }}>
          {t.umfang}
        </legend>
        <div className="ps-wahl">
          <button type="button" className="ps-option" aria-pressed={umfang === "ganz"} onClick={() => setUmfang("ganz")} data-umfang="ganz">
            <b>{t.ganz}</b>
            <small>{t.ganzText(f.dauer, f.aufgabenGanz)}</small>
          </button>
          <button type="button" className="ps-option" aria-pressed={umfang === "kurz"} onClick={() => setUmfang("kurz")} data-umfang="kurz">
            <b>{t.kurz}</b>
            <small>{t.kurzText(f.kurzMinuten, f.aufgabenKurz)}</small>
          </button>
        </div>
      </fieldset>

      {f.bereiche.length > 0 && (
        <div className="feld">
          <label htmlFor="pm-bereich">{t.bereich}</label>
          <Auswahl className="eingabe" id="pm-bereich" value={bereich} onChange={(e) => setBereich(e.target.value)}>
            {f.bereiche.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Auswahl>
        </div>
      )}
      {f.niveaus.length > 0 && (
        <div className="feld">
          <label htmlFor="pm-niveau">{t.niveau}</label>
          <Auswahl className="eingabe" id="pm-niveau" value={niveauWert} onChange={(e) => setNiveau(e.target.value)}>
            {f.niveaus.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </Auswahl>
        </div>
      )}
      {f.thema && (
        <div className="feld">
          <label htmlFor="pm-thema">{f.thema.label}</label>
          <input id="pm-thema" className="eingabe" value={thema} maxLength={120} placeholder={f.thema.platzhalter} onChange={(e) => setThema(e.target.value)} />
        </div>
      )}

      <details className="stapel" data-test="pm-schluessel">
        <summary>
          <b>{t.schluessel}</b> <span className={`abzeichen${f.offiziell ? "" : " warn"}`}>{f.offiziell ? t.offiziell : t.schaetzung}</span>
        </summary>
        <p className="klein" style={{ margin: 0 }}>
          {f.teile.map((x) => t.teilPunkte(x.name, pz(x.punkte))).join(" · ")}
        </p>
        <table className="ps-schluessel">
          <tbody>
            {[1, 2, 3, 4, 5].map((note) => (
              <tr key={note}>
                <td>{note}</td>
                <td>{noteText(note, sprache)}</td>
                <td className="leise klein">{note < 5 ? t.abPunkte(pz(f.grenzen[note - 1]), pz(note === 1 ? f.max : f.grenzen[note - 2] - 0.5)) : t.unter(pz(f.grenzen[3]))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="klein" style={{ margin: 0, paddingLeft: 20 }}>
          {f.regeln.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <p className="ps-hinweis" style={{ margin: 0 }}>
          {t.quelle(f.quelle, f.stand)}
        </p>
      </details>

      {meldung && (
        <p className="meldung fehler klein" role="status">
          {m(meldung)}
        </p>
      )}
      <button className="knopf lime gross" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
        {laeuft ? t.startet : t.erstellen}
      </button>
      <p className="leise klein" style={{ margin: 0 }}>
        {t.startHinweis}
      </p>
    </form>
  );
}
