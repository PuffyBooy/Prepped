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

type Meldung = { ok: boolean; text: string } | null;

function MeldungZeile({ m }: { m: Meldung }) {
  return m ? (
    <p className={`meldung ${m.ok ? "ok" : "fehler"}`} role="status">
      {m.text}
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
  const beispiel = sprache?.code === "es" ? "la mochila – die Schultasche\nel lápiz – der Bleistift\nhablar – sprechen / reden" : sprache?.code === "fr" ? "le cartable – die Schultasche\nl'école – die Schule\nparler – sprechen" : `Wort auf ${sprachName} – Übersetzung`;
  return (
    <section className="sp-formular panel stapel" aria-label="Neue Vokabelliste">
      <h3>Neue Vokabelliste</h3>
      {ki && <Reiter name="Art" wert={art} setze={setArt} optionen={[["einfuegen", "Eintippen oder einfügen"], ["ki", "Aus den Lernseiten (KI)"]]} />}
      {art === "einfuegen" ? (
        <>
          <div className="feld">
            <label htmlFor="sp-titel">Titel</label>
            <input id="sp-titel" className="eingabe" value={titel} onChange={(e) => setTitel(e.target.value)} placeholder="z. B. Lektion 4: Schule" maxLength={120} />
          </div>
          <div className="feld">
            <label htmlFor="sp-text">Vokabeln – eine pro Zeile: {sprachName} – Deutsch</label>
            <textarea id="sp-text" className="eingabe sp-textfeld" rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={beispiel} spellCheck={false} />
            <span className="hilfe">
              Trenner: Gedankenstrich, „=“ oder Tabulator (aus Word/Excel). Mehrere richtige Antworten mit „/“ oder „;“, Optionales in Klammern.
              {text.trim() ? ` Erkannt: ${vorschau.paare.length} Vokabeln${vorschau.uebersprungen ? `, ${vorschau.uebersprungen} Zeilen ohne Trenner` : ""}.` : ""}
            </span>
          </div>
        </>
      ) : (
        <div className="feld">
          <label htmlFor="sp-wunsch">Wunsch an die KI (optional)</label>
          <input id="sp-wunsch" className="eingabe" value={wunsch} onChange={(e) => setWunsch(e.target.value)} placeholder="z. B. nur die Verben, nur Abschnitt 2" maxLength={200} />
          <span className="hilfe">Die KI sucht bis zu 40 Wörter aus den Lernseiten dieses Themas. Prüf die Liste danach kurz – du kannst sie bearbeiten.</span>
        </div>
      )}
      <label className="reihe sp-haken">
        <input type="checkbox" checked={artikelOptional} onChange={(e) => setArtikelOptional(e.target.checked)} /> Artikel beim Abfragen nicht verlangen
      </label>
      {darfTeilen && (
        <label className="reihe sp-haken">
          <input type="checkbox" checked={teilen} onChange={(e) => setTeilen(e.target.checked)} /> Für alle, die das Thema sehen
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
          {laeuft ? (art === "ki" ? "Die KI sucht …" : "Speichere …") : art === "ki" ? "Vokabeln suchen lassen" : "Liste speichern"}
        </button>
        <button type="button" className="knopf geist" onClick={() => fertig()} disabled={laeuft}>
          Abbrechen
        </button>
      </div>
    </section>
  );
}

/** Eigene Liste bearbeiten (als Text, gleiche Wörter behalten ihren Lernstand) */
export function ListeBearbeiten({ themaId, liste, fertig }: { themaId: string; liste: ListeDaten; fertig: () => void }) {
  const [titel, setTitel] = useState(liste.titel);
  const [text, setText] = useState(() => vokabelnAlsText(liste.eintraege));
  const [artikelOptional, setArtikelOptional] = useState(liste.artikelOptional);
  const [m, setM] = useState<Meldung>(null);
  const [laeuft, starte] = useTransition();
  return (
    <section className="sp-formular panel stapel" aria-label="Liste bearbeiten">
      <h3>Liste bearbeiten</h3>
      <div className="feld">
        <label htmlFor="sp-b-titel">Titel</label>
        <input id="sp-b-titel" className="eingabe" value={titel} onChange={(e) => setTitel(e.target.value)} maxLength={120} />
      </div>
      <div className="feld">
        <label htmlFor="sp-b-text">Vokabeln (eine pro Zeile)</label>
        <textarea id="sp-b-text" className="eingabe sp-textfeld" rows={10} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} />
      </div>
      <label className="reihe sp-haken">
        <input type="checkbox" checked={artikelOptional} onChange={(e) => setArtikelOptional(e.target.checked)} /> Artikel beim Abfragen nicht verlangen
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
          Speichern
        </button>
        <button type="button" className="knopf geist" onClick={fertig} disabled={laeuft}>
          Abbrechen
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
  const [teilen, setTeilen] = useState(darfTeilen);
  const [m, setM] = useState<Meldung>(null);
  const [laeuft, starte] = useTransition();
  const umschalten = (z: string) => setZeiten((a) => (a.includes(z) ? a.filter((x) => x !== z) : [...a, z].sort((x, y) => sprache.zeiten.indexOf(x) - sprache.zeiten.indexOf(y))));
  return (
    <section className="sp-formular panel stapel" aria-label="Neues Verb">
      <h3>Neues Verb</h3>
      {ki && <Reiter name="Art" wert={art} setze={setArt} optionen={[["ki", "KI füllt die Tabelle"], ["eingeben", "Selbst eintragen"]]} />}
      <div className="reihe" style={{ gap: 12, alignItems: "flex-start" }}>
        <div className="feld" style={{ flex: "1 1 160px" }}>
          <label htmlFor="sp-verb">Verb (Infinitiv)</label>
          <input id="sp-verb" className="eingabe" value={verb} onChange={(e) => setVerb(e.target.value)} placeholder={sprache.code === "es" ? "tener" : sprache.code === "fr" ? "avoir" : sprache.code === "it" ? "avere" : "esse"} maxLength={60} lang={sprache.stimme ?? undefined} autoCapitalize="none" spellCheck={false} />
        </div>
        {art === "eingeben" && (
          <div className="feld" style={{ flex: "1 1 160px" }}>
            <label htmlFor="sp-bedeutung">Bedeutung</label>
            <input id="sp-bedeutung" className="eingabe" value={bedeutung} onChange={(e) => setBedeutung(e.target.value)} placeholder="haben" maxLength={120} />
          </div>
        )}
      </div>
      <div className="feld">
        <span className="sp-feld-titel">Zeiten</span>
        <div className="sp-chips" role="group" aria-label="Zeiten wählen">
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
                  <span className="sr-only">Person</span>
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
                      <input className="sp-luecke" value={formen[`${z}:${p}`] ?? ""} onChange={(e) => setFormen((f) => ({ ...f, [`${z}:${p}`]: e.target.value }))} aria-label={`Form: ${person}, ${z}`} lang={sprache.stimme ?? undefined} autoCapitalize="none" spellCheck={false} />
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
          <input type="checkbox" checked={teilen} onChange={(e) => setTeilen(e.target.checked)} /> Für alle, die das Thema sehen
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
          {laeuft ? (art === "ki" ? "Die KI konjugiert …" : "Speichere …") : art === "ki" ? "Tabelle erzeugen" : "Verb speichern"}
        </button>
        <button type="button" className="knopf geist" onClick={() => fertig()} disabled={laeuft}>
          Abbrechen
        </button>
      </div>
    </section>
  );
}
