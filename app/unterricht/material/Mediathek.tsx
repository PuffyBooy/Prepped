"use client";
import { useMemo, useState, useTransition } from "react";
import Auswahl from "@/components/Auswahl";
import MaterialListe, { groesse, type MaterialEintrag } from "../stoff/MaterialListe";
import { doppelteZusammenlegenAktion } from "../stoff/aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

type Art = "alle" | "video" | "bild" | "pdf" | "andere" | "link";
type Sortierung = "neu" | "gross" | "name";

function artVon(m: MaterialEintrag): Exclude<Art, "alle"> {
  if (m.art === "link") return "link";
  if (m.art === "video") return "video";
  if (m.typ.startsWith("image/")) return "bild";
  if (m.typ === "application/pdf") return "pdf";
  return "andere";
}

/** Alles Material mit Suche, Filtern und Sortierung (ohne Neuladen – die Liste ist schon da) */
export function MediathekListe({ liste, themen, faecher }: { liste: MaterialEintrag[]; themen: { id: string; name: string }[]; faecher: { id: string; name: string }[] }) {
  const [suche, setSuche] = useState("");
  const [art, setArt] = useState<Art>("alle");
  const [fach, setFach] = useState("");
  const [sortierung, setSortierung] = useState<Sortierung>("neu");
  const [ohneThema, setOhneThema] = useState(false);
  const [unbenutzt, setUnbenutzt] = useState(false);
  const t = TEXTE[useSprache()];
  const gefiltert = useMemo(() => {
    const q = suche.trim().toLowerCase();
    const l = liste.filter(
      (m) =>
        (!q || m.titel.toLowerCase().includes(q) || m.dateiname.toLowerCase().includes(q) || m.url.toLowerCase().includes(q)) &&
        (art === "alle" || artVon(m) === art) &&
        (!fach || (m.themaId ?? "").split("/")[0] === fach) &&
        (!ohneThema || !m.themaId) &&
        (!unbenutzt || m.verwendet === 0),
    );
    if (sortierung === "gross") l.sort((a, b) => b.groesse - a.groesse);
    else if (sortierung === "name") l.sort((a, b) => a.titel.localeCompare(b.titel, "de"));
    return l;
  }, [liste, suche, art, fach, sortierung, ohneThema, unbenutzt]);
  const filterAn = Boolean(suche.trim()) || art !== "alle" || Boolean(fach) || ohneThema || unbenutzt;
  return (
    <div className="stapel" style={{ gap: 12 }}>
      <div className="formular-raster mediathek-filter" style={{ alignItems: "end" }}>
        <div className="feld">
          <label htmlFor="mt-suche">{t.suchen}</label>
          <input id="mt-suche" className="eingabe" type="search" value={suche} onChange={(e) => setSuche(e.target.value)} placeholder={t.suchePlatzhalter} />
        </div>
        <div className="feld">
          <label htmlFor="mt-art">{t.art}</label>
          <Auswahl id="mt-art" className="eingabe" value={art} onChange={(e) => setArt(e.target.value as Art)}>
            <option value="alle">{t.alle}</option>
            <option value="video">{t.videos}</option>
            <option value="bild">{t.fotos}</option>
            <option value="pdf">{t.pdfs}</option>
            <option value="andere">{t.andere}</option>
            <option value="link">{t.links}</option>
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="mt-fach">{t.fach}</label>
          <Auswahl id="mt-fach" className="eingabe" value={fach} onChange={(e) => setFach(e.target.value)}>
            <option value="">{t.alleFaecher}</option>
            {faecher.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="mt-sort">{t.sortieren}</label>
          <Auswahl id="mt-sort" className="eingabe" value={sortierung} onChange={(e) => setSortierung(e.target.value as Sortierung)}>
            <option value="neu">{t.neueste}</option>
            <option value="gross">{t.groesste}</option>
            <option value="name">{t.nachName}</option>
          </Auswahl>
        </div>
      </div>
      <div className="reihe" style={{ gap: 16 }}>
        <label className="haken klein">
          <input type="checkbox" checked={ohneThema} onChange={(e) => setOhneThema(e.target.checked)} /> <span>{t.nurOhneThema}</span>
        </label>
        <label className="haken klein">
          <input type="checkbox" checked={unbenutzt} onChange={(e) => setUnbenutzt(e.target.checked)} /> <span>{t.nurUnbenutzt}</span>
        </label>
        <span className="leise klein" id="mt-anzahl" aria-live="polite">
          {filterAn ? t.vonGesamt(gefiltert.length, liste.length) : t.eintraege(liste.length)}
        </span>
      </div>
      {gefiltert.length === 0 && liste.length > 0 ? <p className="leise">{t.nichtsGefunden}</p> : <MaterialListe liste={gefiltert} themen={themen} />}
    </div>
  );
}

/** Platz-Übersicht: belegt, gespart, pro Fach bzw. Person als Balken */
export function PlatzBalken({ zeilen, gesamt }: { zeilen: { name: string; bytes: number; dateien: number }[]; gesamt: number }) {
  if (!zeilen.length) return null;
  const max = Math.max(1, ...zeilen.map((z) => z.bytes));
  return (
    <div className="stapel" style={{ gap: 6 }}>
      {zeilen.map((z) => (
        <div key={z.name} className="balken-zeile platz-zeile" style={{ gridTemplateColumns: "minmax(90px, 160px) 1fr 110px" }}>
          <span className="klein" title={z.name} style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {z.name}
          </span>
          <span className="balken" aria-hidden>
            <span style={{ width: `${Math.max(2, (z.bytes / max) * 100)}%`, background: "var(--lime)" }} />
          </span>
          <span className="klein" style={{ textAlign: "right" }}>
            {groesse(z.bytes) || "0 KB"}
            <span className="leise"> {gesamt ? `· ${Math.round((z.bytes / gesamt) * 100)} %` : ""}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

/** Gleiche Dateien, die noch mehrfach gespeichert sind – zusammenlegen */
export function Doppelte({ gruppen }: { gruppen: { sha256: string; sparen: number; titel: string[] }[] }) {
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <ul className="material-liste doppelt-liste">
        {gruppen.map((g) => (
          <li key={g.sha256}>
            <span className="material-symbol" aria-hidden>
              ⧉
            </span>
            <div className="material-text">
              <span>{g.titel.slice(0, 4).join(" · ")}{g.titel.length > 4 ? ` · +${g.titel.length - 4}` : ""}</span>
              <span className="leise klein">
                {t.doppelt(g.titel.length, groesse(g.sparen))}
              </span>
            </div>
            <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => starten(async () => setMeldung(await doppelteZusammenlegenAktion(g.sha256)))}>
              {t.zusammenlegen}
            </button>
          </li>
        ))}
      </ul>
      {meldung && <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`}>{m(meldung.text)}</p>}
    </div>
  );
}
