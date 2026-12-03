"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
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
export default function MaturaFormular({ faecher, rand }: { faecher: Fach[]; rand?: ReactNode }) {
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
  const teilName = fach.teile.find((t) => t.id === teil)?.name ?? "";
  return (
    <form
      className="matura-raster app-formular"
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
      <div className="matura-einstellungen">
        <div className="einstellung">
          <span id="m-fach-titel">1 · Fach wählen</span>
          <div className="matura-faecher" role="radiogroup" aria-labelledby="m-fach-titel">
            {faecher.map((f) => (
              <button key={f.id} type="button" role="radio" aria-checked={f.id === fach.id} className={`matura-fach${f.id === fach.id ? " aktiv" : ""}`} onClick={() => wechseln(f.id)}>
                <span className={`haken-box${f.id === fach.id ? " an" : " leer"}`} aria-hidden />
                <b>{f.name}</b>
                <span className="leise klein">{f.kurz}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="formular-raster">
          <Segment id="m-teil" titel="2 · Teil" name="teil" wert={teil} setzen={setTeil} optionen={fach.teile.map((t) => ({ id: t.id, name: kurzName(t.name), lang: t.name }))} />
          {fach.bereiche.length > 0 && (
            <Segment
              id="m-bereich"
              titel="3 · Inhaltsbereich"
              name="bereich"
              wert={bereich}
              setzen={setBereich}
              optionen={fach.bereiche.map((b) => ({ id: b.id, name: b.id === "gemischt" ? "Gemischt" : b.id, lang: b.name }))}
            />
          )}
          {fach.niveaus.length > 0 && (
            <Segment id="m-niveau" titel="3 · Niveau" name="niveau" wert={niveau} setzen={setNiveau} optionen={fach.niveaus.map((n) => ({ id: n, name: n, lang: n }))} />
          )}
        </div>
        {fach.thema && (
          <div className="feld">
            <label htmlFor="m-thema">{fach.thema.label}</label>
            <input className="eingabe" id="m-thema" value={thema} maxLength={120} required={fach.thema.pflicht} onChange={(e) => setThema(e.target.value)} placeholder={fach.thema.platzhalter} />
          </div>
        )}
      </div>
      <aside className="rand">
        <div className="rand-karte matura-set">
          <h4>Dein Set</h4>
          <div className="plan-zeile">
            <span>Fach</span>
            <b>{fach.name}</b>
          </div>
          <div className="plan-zeile">
            <span>Teil</span>
            <b>{kurzName(teilName)}</b>
          </div>
          {minuten && (
            <div className="plan-zeile">
              <span>Zeit im Prüfungsmodus</span>
              <b>{minuten} Min.</b>
            </div>
          )}
          <div className="plan-zeile">
            <span>Format</span>
            <b>wie Zentralmatura</b>
          </div>
          {meldung && <p className="meldung fehler klein">{meldung}</p>}
          <button className="knopf lime haupt-aktion" type="submit" disabled={laeuft || (Boolean(fach.thema?.pflicht) && !thema.trim())}>
            {laeuft ? "Wird angelegt …" : "Matura-Set bauen →"}
          </button>
          {minuten && <span className="leise klein">Vorschlag für den Prüfungsmodus: {minuten} Minuten</span>}
        </div>
        {rand}
      </aside>
    </form>
  );
}

/** „Teil 1 (Grundkompetenzen)“ → „Teil 1“ */
function kurzName(name: string) {
  return name.replace(/\s*\(.*\)\s*$/, "");
}

/** Einfacher Umschalter statt Auswahlliste: echte Radio-Knöpfe, aussehend wie ein Segment */
function Segment({
  id,
  titel,
  name,
  wert,
  setzen,
  optionen,
}: {
  id: string;
  titel: string;
  name: string;
  wert: string;
  setzen: (w: string) => void;
  optionen: { id: string; name: string; lang: string }[];
}) {
  return (
    <div className="einstellung">
      <span id={`${id}-titel`}>{titel}</span>
      <div className="segment" role="radiogroup" id={id} aria-labelledby={`${id}-titel`}>
        {optionen.map((o) => (
          <label key={o.id} title={o.lang !== o.name ? o.lang : undefined} className={o.id === wert ? "an" : undefined}>
            <input type="radio" name={name} value={o.id} checked={o.id === wert} onChange={() => setzen(o.id)} aria-label={o.lang} />
            {o.name}
          </label>
        ))}
      </div>
    </div>
  );
}
