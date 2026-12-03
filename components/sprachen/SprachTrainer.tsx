"use client";
import { useMemo, useState, useTransition } from "react";
import Ikon from "@/components/Ikon";
import { listeLoeschenAktion, verbLoeschenAktion } from "@/app/sprachen/aktionen";
import { hatKonjugation, LEITNER_TAGE, RICHTUNGEN, zeitJetzt, type Richtung } from "@/lib/sprachen";
import Konjugation from "./Konjugation";
import { ListeBearbeiten, NeueListe, NeuesVerb } from "./SprachFormulare";
import VokabelAbfrage, { type Karte } from "./VokabelAbfrage";
import { standSchluessel, type ListeDaten, type SeitenDaten, type StandDaten } from "./typen";

type Wahl = "zurueck" | "hin" | "beide";
type Modus =
  | { art: "uebersicht" }
  | { art: "abfrage"; listeId: number; karten: Karte[]; nr: number }
  | { art: "bearbeiten"; listeId: number }
  | { art: "neueListe" }
  | { art: "verb"; id: number }
  | { art: "neuesVerb" };

/** Karten einer Liste (je Wort und Richtung), fällige zuerst; nurFaellig = nur, was heute dran ist */
function kartenFuer(l: ListeDaten, wahl: Wahl, stand: StandDaten, jetzt: number, nurFaellig: boolean): Karte[] {
  const richtungen: Richtung[] = wahl === "beide" ? RICHTUNGEN : [wahl];
  const alle = l.eintraege.flatMap((e) => richtungen.map((r) => ({ eintragId: e.id, richtung: r, s: stand[standSchluessel(l.id, e.id, r)] })));
  const auswahl = nurFaellig ? alle.filter((k) => !k.s || k.s.faellig <= jetzt) : alle;
  // niedriges Fach zuerst, sonst in Listen-Reihenfolge (neue Wörter nach den fälligen aus Fach 1)
  return auswahl
    .map((k, i) => ({ k, i, f: k.s?.fach ?? 1.5 }))
    .sort((a, b) => a.f - b.f || a.i - b.i)
    .map(({ k }) => ({ eintragId: k.eintragId, richtung: k.richtung }));
}

/** Lernstand einer Liste: wie viele Karten (Wort × Richtung) in welchem Fach liegen, wie viele neu und fällig sind */
function lernstand(l: ListeDaten, stand: StandDaten, jetzt: number) {
  const faecher = [0, 0, 0, 0, 0];
  let neu = 0;
  let faellig = 0;
  for (const e of l.eintraege)
    for (const r of RICHTUNGEN) {
      const s = stand[standSchluessel(l.id, e.id, r)];
      if (!s) {
        neu++;
        faellig++;
        continue;
      }
      faecher[Math.min(5, Math.max(1, s.fach)) - 1]++;
      if (s.faellig <= jetzt) faellig++;
    }
  return { faecher, neu, faellig };
}

/**
 * Etappe 11: Seite „Vokabeln & Verben“ eines Themas (Schalter sprachen_trainer): Übersicht der Vokabellisten mit
 * Leitner-Stand, Abfrage zum Tippen, Konjugationstabellen und die Formulare zum Anlegen.
 */
export default function SprachTrainer(d: SeitenDaten) {
  const [modus, setModus] = useState<Modus>({ art: "uebersicht" });
  const [wahl, setWahl] = useState<Wahl>("zurueck");
  // Lernstand aus dieser Sitzung (die Seite wird beim Üben nicht neu geladen)
  const [neu, setNeu] = useState<StandDaten>({});
  const [jetzt] = useState(d.jetzt);
  const stand = useMemo(() => ({ ...d.stand, ...neu }), [d.stand, neu]);
  const [laeuft, starte] = useTransition();
  const [meldung, setMeldung] = useState("");
  const sprachName = d.sprache?.name ?? d.fachName;
  const konjugation = hatKonjugation(d.sprache);
  const zurueck = () => setModus({ art: "uebersicht" });

  if (modus.art === "abfrage") {
    const l = d.listen.find((x) => x.id === modus.listeId);
    if (l)
      return (
        <VokabelAbfrage
          key={modus.nr}
          liste={l}
          karten={modus.karten}
          sprache={d.sprache}
          fachName={d.fachName}
          stand={stand}
          neuerStand={(k, fach, tage) => setNeu((s) => ({ ...s, [k]: { fach, faellig: zeitJetzt() + tage * 86_400_000 } }))}
          fertig={zurueck}
        />
      );
  }
  if (modus.art === "bearbeiten") {
    const l = d.listen.find((x) => x.id === modus.listeId && x.eigen);
    if (l) return <ListeBearbeiten themaId={d.themaId} liste={l} fertig={zurueck} />;
  }
  if (modus.art === "neueListe") return <NeueListe themaId={d.themaId} sprache={d.sprache} fachName={d.fachName} darfTeilen={d.darfTeilen} ki={d.ki} fertig={zurueck} />;
  if (modus.art === "neuesVerb" && d.sprache && konjugation) return <NeuesVerb themaId={d.themaId} sprache={d.sprache} darfTeilen={d.darfTeilen} ki={d.ki} fertig={(id) => setModus(id ? { art: "verb", id } : { art: "uebersicht" })} />;
  if (modus.art === "verb") {
    const v = d.verben.find((x) => x.id === modus.id);
    if (v) return <Konjugation key={v.id} verb={v} sprache={d.sprache} fertig={zurueck} />;
  }

  const abfragen = (l: ListeDaten, nurFaellig: boolean) => {
    const karten = kartenFuer(l, wahl, stand, nurFaellig ? zeitJetzt() : jetzt, nurFaellig);
    if (!karten.length) {
      setMeldung(`„${l.titel}“: heute ist nichts fällig. Mit „Alle üben“ geht es trotzdem.`);
      return;
    }
    setMeldung("");
    setModus({ art: "abfrage", listeId: l.id, karten, nr: zeitJetzt() });
  };

  return (
    <div className="sp-uebersicht">
      <section className="stapel" style={{ gap: 14 }} aria-labelledby="sp-vokabeln">
        <div className="sp-abschnitt-kopf">
          <h2 id="sp-vokabeln">Vokabeln</h2>
          {d.listen.length > 0 && (
            <label className="reihe sp-richtung">
              <span className="sp-klein">Abfrage</span>
              <select className="eingabe schmal" value={wahl} onChange={(e) => setWahl(e.target.value as Wahl)} aria-label="Richtung der Abfrage">
                <option value="zurueck">Deutsch → {sprachName}</option>
                <option value="hin">{sprachName} → Deutsch</option>
                <option value="beide">beide Richtungen</option>
              </select>
            </label>
          )}
        </div>
        {meldung && (
          <p className="meldung fehler" role="status">
            {meldung}
          </p>
        )}
        {d.listen.length === 0 ? (
          <p className="leise">Noch keine Vokabelliste zu diesem Thema. Leg eine an: eintippen, aus dem Heft einfügen{d.ki ? " oder von der KI aus den Lernseiten suchen lassen" : ""}.</p>
        ) : (
          <div className="sp-listen">
            {d.listen.map((l) => {
              const s = lernstand(l, stand, jetzt);
              return (
                <article key={l.id} className="sp-liste" data-liste={l.id}>
                  <header>
                    <h3>{l.titel}</h3>
                    <div className="reihe" style={{ gap: 6 }}>
                      <span className="abz leise">{l.eintraege.length} Wörter</span>
                      {l.geteilt && <span className="abz">{l.eigen ? "geteilt" : "von der Lehrkraft"}</span>}
                      {l.quelle === "ki" && <span className="abz leise">KI</span>}
                    </div>
                  </header>
                  <div className="sp-faecher" aria-label="Lernstand nach Fächern">
                    <span className="sp-fach neu" title="noch nicht geübt" data-fach="0">
                      <b>{s.neu}</b>
                      <small>neu</small>
                    </span>
                    {s.faecher.map((n, i) => (
                      <span key={i} className="sp-fach" title={`Fach ${i + 1}: wieder nach ${LEITNER_TAGE[i]} ${LEITNER_TAGE[i] === 1 ? "Tag" : "Tagen"}`} data-fach={i + 1}>
                        <b>{n}</b>
                        <small>Fach {i + 1}</small>
                      </span>
                    ))}
                  </div>
                  <p className="sp-klein" style={{ margin: 0 }} data-faellig={s.faellig}>
                    heute fällig: {s.faellig}
                  </p>
                  <div className="reihe" style={{ gap: 8 }}>
                    <button type="button" className="knopf klein" onClick={() => abfragen(l, true)}>
                      <Ikon name="start" groesse={15} /> Abfragen
                    </button>
                    <button type="button" className="knopf geist klein" onClick={() => abfragen(l, false)}>
                      Alle üben
                    </button>
                    {l.eigen && d.schreiben && (
                      <>
                        <button type="button" className="knopf geist klein" onClick={() => setModus({ art: "bearbeiten", listeId: l.id })}>
                          <Ikon name="stift" groesse={15} /> Bearbeiten
                        </button>
                        <button
                          type="button"
                          className="knopf warn klein"
                          disabled={laeuft}
                          onClick={() => {
                            if (window.confirm(`Liste „${l.titel}“ mit deinem Lernstand löschen?`)) starte(async () => void (await listeLoeschenAktion(d.themaId, l.id)));
                          }}
                        >
                          Löschen
                        </button>
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
        {d.schreiben && (
          <button type="button" className="knopf hell" style={{ justifySelf: "start" }} onClick={() => setModus({ art: "neueListe" })}>
            <Ikon name="plus" groesse={16} /> Neue Vokabelliste
          </button>
        )}
      </section>

      {konjugation && (
        <section className="stapel" style={{ gap: 14 }} aria-labelledby="sp-verben">
          <div className="sp-abschnitt-kopf">
            <h2 id="sp-verben">Verben konjugieren</h2>
          </div>
          {d.verben.length === 0 ? (
            <p className="leise">Noch keine Verben. {d.ki ? "Tipp ein Verb ein und die KI füllt die Tabelle – oder trag die Formen selbst ein." : "Trag ein Verb mit seinen Formen ein."}</p>
          ) : (
            <div className="sp-verben">
              {d.verben.map((v) => (
                <div key={v.id} className="sp-verb" data-verb-id={v.id}>
                  <button type="button" className="sp-verb-knopf" onClick={() => setModus({ art: "verb", id: v.id })}>
                    <b lang={d.sprache?.stimme ?? undefined}>{v.verb}</b>
                    <small>
                      {v.bedeutung ? `${v.bedeutung} · ` : ""}
                      {v.zeiten.map((z) => z.name).join(", ")}
                    </small>
                  </button>
                  {v.eigen && d.schreiben && (
                    <button
                      type="button"
                      className="rund sp-verb-weg"
                      aria-label={`${v.verb} löschen`}
                      disabled={laeuft}
                      onClick={() => {
                        if (window.confirm(`Verb „${v.verb}“ löschen?`)) starte(async () => void (await verbLoeschenAktion(d.themaId, v.id)));
                      }}
                    >
                      <Ikon name="schliessen" groesse={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
          {d.schreiben && (
            <button type="button" className="knopf hell" style={{ justifySelf: "start" }} onClick={() => setModus({ art: "neuesVerb" })}>
              <Ikon name="plus" groesse={16} /> Neues Verb
            </button>
          )}
        </section>
      )}
    </div>
  );
}
