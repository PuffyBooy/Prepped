"use client";
import Auswahl from "@/components/Auswahl";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { maturaSetAktion } from "../aktionen";

type Fach = {
  id: string;
  name: string;
  kurz: string;
  teile: { id: string; name: string; minuten: number }[];
  bereiche: { id: string; name: string }[];
  niveaus: string[];
  thema: { label: string; platzhalter: string; pflicht?: boolean } | null;
};

/** Fach, Teil und (je nach Fach) Bereich, Niveau oder Thema wählen – dann baut die KI das Set */
export default function MaturaFormular({ faecher }: { faecher: Fach[] }) {
  const router = useRouter();
  const [fachId, setFachId] = useState(faecher[0].id);
  const fach = faecher.find((f) => f.id === fachId) ?? faecher[0];
  const [teil, setTeil] = useState(fach.teile[0].id);
  const [bereich, setBereich] = useState(fach.bereiche[0]?.id ?? "");
  const [niveau, setNiveau] = useState(fach.niveaus.includes("B1") ? "B1" : (fach.niveaus[0] ?? ""));
  const [thema, setThema] = useState("");
  const [meldung, setMeldung] = useState<string | null>(null);
  const [laeuft, starten] = useTransition();
  const wechseln = (id: string) => {
    const f = faecher.find((x) => x.id === id)!;
    setFachId(id);
    setTeil(f.teile[0].id);
    setBereich(f.bereiche[0]?.id ?? "");
    setNiveau(f.niveaus.includes("B1") ? "B1" : (f.niveaus[0] ?? ""));
    setThema("");
    setMeldung(null);
  };
  const minuten = fach.teile.find((t) => t.id === teil)?.minuten;
  return (
    <form
      className="panel stapel"
      onSubmit={(e) => {
        e.preventDefault();
        starten(async () => {
          setMeldung(null);
          const r = await maturaSetAktion(fach.id, teil, bereich, niveau, thema);
          if (r.ok && r.id) router.push(`/uebungen/${r.id}`);
          else setMeldung(r.text);
        });
      }}
    >
      <div className="matura-faecher" role="radiogroup" aria-label="Fach">
        {faecher.map((f) => (
          <button key={f.id} type="button" role="radio" aria-checked={f.id === fach.id} className={`matura-fach${f.id === fach.id ? " aktiv" : ""}`} onClick={() => wechseln(f.id)}>
            <b>{f.name}</b>
            <span className="leise klein">{f.kurz}</span>
          </button>
        ))}
      </div>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="m-teil">Teil</label>
          <Auswahl className="eingabe" id="m-teil" value={teil} onChange={(e) => setTeil(e.target.value)}>
            {fach.teile.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Auswahl>
        </div>
        {fach.bereiche.length > 0 && (
          <div className="feld">
            <label htmlFor="m-bereich">Inhaltsbereich</label>
            <Auswahl className="eingabe" id="m-bereich" value={bereich} onChange={(e) => setBereich(e.target.value)}>
              {fach.bereiche.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Auswahl>
          </div>
        )}
        {fach.niveaus.length > 0 && (
          <div className="feld">
            <label htmlFor="m-niveau">Niveau</label>
            <Auswahl className="eingabe" id="m-niveau" value={niveau} onChange={(e) => setNiveau(e.target.value)}>
              {fach.niveaus.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Auswahl>
          </div>
        )}
      </div>
      {fach.thema && (
        <div className="feld">
          <label htmlFor="m-thema">{fach.thema.label}</label>
          <input className="eingabe" id="m-thema" value={thema} maxLength={120} required={fach.thema.pflicht} onChange={(e) => setThema(e.target.value)} placeholder={fach.thema.platzhalter} />
        </div>
      )}
      {meldung && <p className="meldung fehler klein">{meldung}</p>}
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft || (Boolean(fach.thema?.pflicht) && !thema.trim())}>
          {laeuft ? "Wird angelegt …" : "Matura-Set bauen"}
        </button>
        {minuten && <span className="leise klein">Vorschlag für den Prüfungsmodus: {minuten} Minuten</span>}
      </div>
    </form>
  );
}
