"use client";
import { useState, useTransition } from "react";
import {
  listeAendernAktion,
  listeEinfuegenAktion,
  listeKiAktion,
  verbEingebenAktion,
  verbKiAktion,
} from "@/app/sprachen/aktionen";
import { vokabelnAlsText, vokabelnAusText, type SprachInfo } from "@/lib/sprachen";
import type { ListeDaten } from "./typen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";
import { KiZustimmenLink } from "@/components/KiZustimmen";

type Meldung = { ok: boolean; text: string } | null;

function MeldungZeile({ m }: { m: Meldung }) {
  const uebersetzen = useMeldung();
  return m ? (
    <p className={`meldung ${m.ok ? "ok" : "fehler"}`} role="status">
      {uebersetzen(m.text)}
      {!m.ok && <KiZustimmenLink text={m.text} />}
    </p>
  ) : null;
}

function Reiter<T extends string>({ wert, setze, optionen, name }: { wert: T; setze: (w: T) => void; optionen: [T, string][]; name: string }) {
  return (
    <div className="ansicht-umschalter sp-reiter" role="group" aria-label={name}>
      {optionen.map(([w, t]) => (
        <button key={w} type="button" className={wert === w ? "an" : undefined} aria-pressed={wert === w} data-reiter={w} onClick={() => setze(w)}>
          {t}
        </button>
      ))}
    </div>
  );
}

/** Neue Vokabelliste: einfügen („wort – übersetzung“ pro Zeile) oder von der KI aus den Lernseiten */
export function NeueListe({ themaId, sprache, fachName, darfTeilen, ki, fertig }: { themaId: string; sprache: SprachInfo | null; fachName: string; darfTeilen: boolean; ki: boolean; fertig: (id?: number) => void }) {
  const [art, setArt] = useState<"einfuegen" | "ki">("einfuegen");
  const [titel, setTitel] = useState("");
  const [text, setText] = useState("");
  const [wunsch, setWunsch] = useState("");
  const [artikelOptional, setArtikelOptional] = useState(true);
  const [teilen, setTeilen] = useState(darfTeilen);
  const [m, setM] = useState<Meldung>(null);
  const [laeuft, starte] = useTransition();
  const vorschau = vokabelnAusText(text);
  const sprachName = sprache?.name ?? fachName;
  const t = TEXTE[useSprache()];
  const beispiel = sprache?.code === "es" ? "la mochila – die Schultasche\nel lápiz – der Bleistift\nhablar – sprechen / reden" : sprache?.code === "fr" ? "le cartable – die Schultasche\nl'école – die Schule\nparler – sprechen" : t.wortAuf(sprachName);
  return (
    <section className="sp-formular panel stapel" aria-label={t.neueListe}>
      <h3>{t.neueListe}</h3>
      {ki && <Reiter name={t.art} wert={art} setze={setArt} optionen={[["einfuegen", t.eintippen], ["ki", t.ausLernseiten]]} />}
      {art === "einfuegen" ? (
        <>
          <div className="feld">
            <label htmlFor="sp-titel">{t.titelLabel}</label>
            <input id="sp-titel" className="eingabe" value={titel} onChange={(e) => setTitel(e.target.value)} placeholder={t.titelPlatzhalter} maxLength={120} />
          </div>
          <div className="feld">
            <label htmlFor="sp-text">{t.vokabelnZeile(sprachName)}</label>
            <textarea id="sp-text" className="eingabe sp-textfeld" rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={beispiel} spellCheck={false} />
            <span className="hilfe">
              {t.trenner}
              {text.trim() ? t.erkannt(vorschau.paare.length, vorschau.uebersprungen) : ""}
            </span>
          </div>
        </>
      ) : (
        <div className="feld">
          <label htmlFor="sp-wunsch">{t.wunsch}</label>
          <input id="sp-wunsch" className="eingabe" value={wunsch} onChange={(e) => setWunsch(e.target.value)} placeholder={t.wunschPlatzhalter} maxLength={200} />
          <span className="hilfe">{t.wunschHilfe}</span>
        </div>
      )}
      <label className="reihe sp-haken">
        <input type="checkbox" checked={artikelOptional} onChange={(e) => setArtikelOptional(e.target.checked)} /> {t.artikel}
      </label>
      {darfTeilen && (
        <label className="reihe sp-haken">
          <input type="checkbox" checked={teilen} onChange={(e) => setTeilen(e.target.checked)} /> {t.fuerAlle}
        </label>
      )}
      <MeldungZeile m={m} />
      <div className="reihe" style={{ gap: 8 }}>
        <button
          type="button"
          className="knopf"
          disabled={laeuft || (art === "einfuegen" && !vorschau.paare.length)}
          onClick={() =>
            starte(async () => {
              const r = art === "einfuegen" ? await listeEinfuegenAktion(themaId, titel, text, artikelOptional, teilen) : await listeKiAktion(themaId, wunsch, artikelOptional, teilen);
              setM(r);
              if (r.ok) fertig(r.id);
            })
          }
        >
          {laeuft ? (art === "ki" ? t.kiSucht : t.speichere) : art === "ki" ? t.suchenLassen : t.listeSpeichern}
        </button>
        <button type="button" className="knopf geist" onClick={() => fertig()} disabled={laeuft}>
          {t.abbrechen}
        </button>
      </div>
    </section>
  );
}

/** Eigene Liste bearbeiten (als Text, gleiche Wörter behalten ihren Lernstand) */
export function ListeBearbeiten({ themaId, liste, fertig }: { themaId: string; liste: ListeDaten; fertig: () => void }) {
  const [titel, setTitel] = useState(liste.titel);
  const [text, setText] = useState(() => vokabelnAlsText(liste.eintraege));
  const t = TEXTE[useSprache()];
  const [artikelOptional, setArtikelOptional] = useState(liste.artikelOptional);
  const [m, setM] = useState<Meldung>(null);
  const [laeuft, starte] = useTransition();
  return (
    <section className="sp-formular panel stapel" aria-label={t.listeBearbeiten}>
      <h3>{t.listeBearbeiten}</h3>
      <div className="feld">
        <label htmlFor="sp-b-titel">{t.titelLabel}</label>
        <input id="sp-b-titel" className="eingabe" value={titel} onChange={(e) => setTitel(e.target.value)} maxLength={120} />
      </div>
      <div className="feld">
        <label htmlFor="sp-b-text">{t.vokabelnProZeile}</label>
        <textarea id="sp-b-text" className="eingabe sp-textfeld" rows={10} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
      </div>
      <label className="reihe sp-haken">
        <input type="checkbox" checked={artikelOptional} onChange={(e) => setArtikelOptional(e.target.checked)} /> {t.artikel}
      </label>
      <MeldungZeile m={m} />
      <div className="reihe" style={{ gap: 8 }}>
        <button
          type="button"
          className="knopf"
          disabled={laeuft}
          onClick={() =>
            starte(async () => {
              const r = await listeAendernAktion(themaId, liste.id, titel, text, artikelOptional);
              setM(r);
              if (r.ok) fertig();
            })
          }
        >
          {t.speichern}
        </button>
        <button type="button" className="knopf geist" onClick={fertig} disabled={laeuft}>
          {t.abbrechen}
        </button>
      </div>
    </section>
  );
}

/** Neues Verb: die KI füllt die Tabelle in den gewählten Zeiten, oder man trägt die Formen selbst ein */
export function NeuesVerb({ themaId, sprache, darfTeilen, ki, fertig }: { themaId: string; sprache: SprachInfo; darfTeilen: boolean; ki: boolean; fertig: (id?: number) => void }) {
  const [art, setArt] = useState<"ki" | "eingeben">(ki ? "ki" : "eingeben");
  const [verb, setVerb] = useState("");
  const [bedeutung, setBedeutung] = useState("");
  const [zeiten, setZeiten] = useState<string[]>(sprache.zeiten.slice(0, 2));
  const [formen, setFormen] = useState<Record<string, string>>({});
  const t = TEXTE[useSprache()];
  const [teilen, setTeilen] = useState(darfTeilen);
  const [m, setM] = useState<Meldung>(null);
  const [laeuft, starte] = useTransition();
  const umschalten = (z: string) => setZeiten((a) => (a.includes(z) ? a.filter((x) => x !== z) : [...a, z].sort((x, y) => sprache.zeiten.indexOf(x) - sprache.zeiten.indexOf(y))));
  return (
    <section className="sp-formular panel stapel" aria-label={t.neuesVerb}>
      <h3>{t.neuesVerb}</h3>
      {ki && <Reiter name={t.art} wert={art} setze={setArt} optionen={[["ki", t.kiFuellt], ["eingeben", t.selbst]]} />}
      <div className="reihe" style={{ gap: 12, alignItems: "flex-start" }}>
        <div className="feld" style={{ flex: "1 1 160px" }}>
          <label htmlFor="sp-verb">{t.verbInfinitiv}</label>
          <input id="sp-verb" className="eingabe" value={verb} onChange={(e) => setVerb(e.target.value)} placeholder={sprache.code === "es" ? "tener" : sprache.code === "fr" ? "avoir" : sprache.code === "it" ? "avere" : "esse"} maxLength={60} lang={sprache.stimme ?? undefined} autoCapitalize="none" spellCheck={false} />
        </div>
        {art === "eingeben" && (
          <div className="feld" style={{ flex: "1 1 160px" }}>
            <label htmlFor="sp-bedeutung">{t.bedeutung}</label>
            <input id="sp-bedeutung" className="eingabe" value={bedeutung} onChange={(e) => setBedeutung(e.target.value)} placeholder="haben" maxLength={120} />
          </div>
        )}
      </div>
      <div className="feld">
        <span className="sp-feld-titel">{t.zeiten}</span>
        <div className="sp-chips" role="group" aria-label={t.zeitenWaehlen}>
          {sprache.zeiten.map((z) => (
            <button key={z} type="button" className={`sp-chip${zeiten.includes(z) ? " an" : ""}`} aria-pressed={zeiten.includes(z)} onClick={() => umschalten(z)}>
              {z}
            </button>
          ))}
        </div>
      </div>
      {art === "eingeben" && zeiten.length > 0 && (
        <div className="sp-tabelle-rahmen">
          <table className="sp-tabelle">
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">{t.person}</span>
                </th>
                {zeiten.map((z) => (
                  <th key={z} scope="col">
                    {z}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sprache.personen.map((person, p) => (
                <tr key={person}>
                  <th scope="row">{person}</th>
                  {zeiten.map((z) => (
                    <td key={z}>
                      <input className="sp-luecke" value={formen[`${z}:${p}`] ?? ""} onChange={(e) => setFormen((f) => ({ ...f, [`${z}:${p}`]: e.target.value }))} aria-label={t.form(person, z)} lang={sprache.stimme ?? undefined} autoCapitalize="none" spellCheck={false} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {darfTeilen && (
        <label className="reihe sp-haken">
          <input type="checkbox" checked={teilen} onChange={(e) => setTeilen(e.target.checked)} /> {t.fuerAlle}
        </label>
      )}
      <MeldungZeile m={m} />
      <div className="reihe" style={{ gap: 8 }}>
        <button
          type="button"
          className="knopf"
          disabled={laeuft || !verb.trim() || !zeiten.length}
          onClick={() =>
            starte(async () => {
              const r =
                art === "ki"
                  ? await verbKiAktion(themaId, verb, zeiten, teilen)
                  : await verbEingebenAktion(
                      themaId,
                      verb,
                      bedeutung,
                      zeiten.map((z) => ({ name: z, formen: sprache.personen.map((_, p) => formen[`${z}:${p}`] ?? "") })),
                      teilen,
                    );
              setM(r);
              if (r.ok) fertig(r.id);
            })
          }
        >
          {laeuft ? (art === "ki" ? t.kiKonjugiert : t.speichere) : art === "ki" ? t.tabelleErzeugen : t.verbSpeichern}
        </button>
        <button type="button" className="knopf geist" onClick={() => fertig()} disabled={laeuft}>
          {t.abbrechen}
        </button>
      </div>
    </section>
  );
}
