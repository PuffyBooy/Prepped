"use client";
import { useState } from "react";
import { teamAktion } from "../aktionen";
import { useRaum } from "./Raum";
import MatheText from "./MatheText";

type Sicht =
  | { phase: "bereit"; anzahl: number }
  | { phase: "fertig"; anzahl: number; geloest: number }
  | {
      phase: "aufgabe";
      nr: number;
      anzahl: number;
      frage: string;
      einleitung: string;
      art: "kette" | "zuordnung" | "zahl";
      einheit: string;
      karten: { id: number; text: string; gelegt: boolean }[];
      kette: { id: number; text: string }[];
      kettenLaenge: number;
      links: { id: number; text: string; rechts: number | null }[];
      rechts: { id: number; text: string }[];
      zahl: string;
      meineQuellen: { i: number; titel: string; herkunft: string; text: string; kernsatz: string; geteilt: boolean }[];
      andere: { i: number; titel: string; vorname: string }[];
      verlauf: { art: "teilen" | "vorschlag" | "hinweis" | "pruefen"; von: string; text: string }[];
      hinweiseUebrig: number;
      pruefung: { richtig: boolean; stimmen: number; von: number } | null;
      geloest: boolean;
      erklaerung: string;
      letzte: boolean;
    };

/** Teamaufgabe: verteilte Quellen, Austausch nur über feste Bausteine (lib/lernraum-spiel.ts) */
export default function Teamaufgabe() {
  const { sicht, t, tun, laeuft } = useRaum();
  const s = sicht.spiel as Sicht;
  const [vorschlag, setVorschlag] = useState(false);
  const [links, setLinks] = useState<number | null>(null);
  const [zahl, setZahl] = useState("");

  if (s.phase === "bereit") return null;
  if (s.phase === "fertig")
    return (
      <section className="panel stapel" data-test="team" data-phase="fertig">
        <h2>{t.alleAufgaben(s.geloest, s.anzahl)}</h2>
      </section>
    );

  const ich = sicht.ich?.vorname ?? "";
  const aktion = (art: string, wert: Record<string, unknown> = {}) => tun(() => teamAktion(sicht.code, art, wert));
  const titel = s.art === "kette" ? t.eureKette : s.art === "zuordnung" ? t.eureZuordnung : t.eureZahl;
  const hilfe = s.art === "kette" ? t.kettenHilfe : s.art === "zuordnung" ? t.zuordnungHilfe : t.zahlHilfe;

  return (
    <div className="stapel" style={{ gap: 20 }} data-test="team" data-phase="aufgabe" data-nr={s.nr}>
      <section className="stapel" style={{ gap: 6 }}>
        <p className="kicker">{t.teamaufgabe(s.nr + 1, s.anzahl)}</p>
        <h2>
          <MatheText text={s.frage} />
        </h2>
        {s.einleitung && (
          <p className="leise">
            <MatheText text={s.einleitung} />
          </p>
        )}
      </section>

      <div className="gl-quellen">
        {s.meineQuellen.map((q) => (
          <section key={q.i} className="panel stapel gl-quelle ich" data-test="meine-quelle" data-quelle={q.i}>
            <div className="reihe" style={{ justifyContent: "space-between" }}>
              <p className="kicker">{t.deineQuelle}</p>
              <span className="abz neu">{t.nurFuer(ich)}</span>
            </div>
            <h3>{q.titel}</h3>
            {q.herkunft && <p className="leise klein">{q.herkunft}</p>}
            <p>
              <MatheText text={q.text} />
            </p>
            <button type="button" className="knopf hell klein" style={{ justifySelf: "start" }} disabled={q.geteilt || laeuft || s.geloest} onClick={() => void aktion("teilen", { quelle: q.i })} data-test="teilen">
              {q.geteilt ? `✓ ${t.geteilt}` : t.ausQuelleTeilen}
            </button>
          </section>
        ))}
        {s.andere.map((q) => (
          <section key={q.i} className="panel stapel gl-quelle verborgen" data-test="andere-quelle" aria-label={t.quelleVon(q.vorname)}>
            <p className="kicker">{t.quelleVon(q.vorname)}</p>
            <h3>{q.titel}</h3>
            <div className="gl-verborgen" aria-hidden>
              <span />
              <span />
              <span />
            </div>
            <p className="leise klein">{t.verborgen}</p>
          </section>
        ))}
      </div>

      <div className="gl-zwei">
        <section className="panel stapel" data-test="team-loesung">
          <div className="reihe" style={{ justifyContent: "space-between" }}>
            <h3>{titel}</h3>
            {s.pruefung && (
              <span className={`abz${s.pruefung.richtig ? " neu" : ""}`} data-test="team-pruefung" data-richtig={s.pruefung.richtig ? "ja" : "nein"}>
                {s.pruefung.richtig ? t.geloest : t.stimmen(s.pruefung.stimmen, s.pruefung.von)}
              </span>
            )}
          </div>
          <p className="leise klein">{hilfe}</p>

          {s.art === "kette" && (
            <ol className="gl-kette" data-test="kette">
              {s.kette.map((k, i) => (
                <li key={k.id} className="gl-kette-glied">
                  <span className="gl-kette-nr">{i + 1}</span>
                  <span className="gl-kette-text">
                    <MatheText text={k.text} />
                  </span>
                  {!s.geloest && (
                    <button type="button" className="knopf geist klein" aria-label={t.herausnehmen(k.text)} disabled={laeuft} onClick={() => void aktion("vorschlag", { weg: i })}>
                      ×
                    </button>
                  )}
                </li>
              ))}
              {Array.from({ length: Math.max(0, s.kettenLaenge - s.kette.length) }).map((_, i) => (
                <li key={`leer${i}`} className="gl-kette-glied leer">
                  <span className="gl-kette-nr">{s.kette.length + i + 1}</span>
                  <span className="leise">…</span>
                </li>
              ))}
            </ol>
          )}

          {s.art === "zuordnung" && (
            <ul className="gl-paare" data-test="paare">
              {s.links.map((l) => (
                <li key={l.id} className="gl-paar">
                  <button type="button" className={`gl-chip${links === l.id ? " an" : ""}`} onClick={() => setLinks(links === l.id ? null : l.id)} disabled={s.geloest} data-links={l.id}>
                    <MatheText text={l.text} />
                  </button>
                  <span aria-hidden>→</span>
                  <span className={l.rechts === null ? "leise" : ""}>{l.rechts === null ? "…" : <MatheText text={s.rechts.find((r) => r.id === l.rechts)?.text ?? ""} />}</span>
                </li>
              ))}
            </ul>
          )}

          {s.art === "zahl" && (
            <p className="gl-zahl" data-test="team-zahl">
              {s.zahl ? `${s.zahl}${s.einheit ? ` ${s.einheit}` : ""}` : "…"}
            </p>
          )}

          {s.geloest ? (
            <div className="stapel">
              {s.erklaerung && (
                <p className="meldung ok">
                  <MatheText text={s.erklaerung} />
                </p>
              )}
              <button type="button" className="knopf lime" style={{ justifySelf: "start" }} disabled={laeuft} onClick={() => void aktion("weiter")} data-test="team-weiter">
                {s.letzte ? t.weiter : t.naechsteAufgabe}
              </button>
            </div>
          ) : (
            <>
              {vorschlag && s.art === "kette" && (
                <div className="stapel" style={{ gap: 8 }} data-test="karten">
                  <p className="klein">{t.waehleSchritt}</p>
                  <div className="gl-karten-wahl">
                    {s.karten
                      .filter((k) => !k.gelegt)
                      .map((k) => (
                        <button
                          key={k.id}
                          type="button"
                          className="gl-chip"
                          disabled={laeuft}
                          onClick={async () => {
                            await aktion("vorschlag", { karte: k.id });
                          }}
                          data-karte={k.id}
                        >
                          <MatheText text={k.text} />
                        </button>
                      ))}
                  </div>
                </div>
              )}
              {vorschlag && s.art === "zuordnung" && (
                <div className="stapel" style={{ gap: 8 }} data-test="rechts">
                  <p className="klein">{links === null ? t.waehleZuordnung : <MatheText text={s.links.find((l) => l.id === links)?.text ?? ""} />}</p>
                  <div className="gl-karten-wahl">
                    {s.rechts.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        className="gl-chip"
                        disabled={laeuft || links === null}
                        onClick={async () => {
                          await aktion("vorschlag", { links, rechts: r.id });
                          setLinks(null);
                        }}
                        data-rechts={r.id}
                      >
                        <MatheText text={r.text} />
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {vorschlag && s.art === "zahl" && (
                <form
                  className="reihe"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const r = await aktion("vorschlag", { zahl });
                    if (r?.ok) setZahl("");
                  }}
                >
                  <label className="sr-only" htmlFor="team-zahl">
                    {t.zahlEingeben}
                  </label>
                  <input id="team-zahl" className="eingabe" inputMode="decimal" value={zahl} onChange={(e) => setZahl(e.target.value)} maxLength={30} style={{ maxWidth: 160 }} data-test="zahl-feld" />
                  {s.einheit && <span>{s.einheit}</span>}
                  <button type="submit" className="knopf hell klein" disabled={!zahl.trim() || laeuft} data-test="zahl-vorschlagen">
                    {t.vorschlagen}
                  </button>
                </form>
              )}
              <div className="reihe gl-bausteine">
                <button type="button" className={`knopf hell klein${vorschlag ? " an" : ""}`} aria-expanded={vorschlag} onClick={() => setVorschlag((v) => !v)} data-test="schritt-vorschlagen">
                  {t.schrittVorschlagen}
                </button>
                <button type="button" className="knopf geist klein" disabled={!s.hinweiseUebrig || laeuft} onClick={() => void aktion("hinweis")} data-test="hinweis">
                  {t.hinweis(s.hinweiseUebrig)}
                </button>
                <button type="button" className="knopf klein" disabled={laeuft} onClick={() => void aktion("pruefen")} data-test="pruefen">
                  {s.art === "kette" ? t.kettePruefen : t.pruefen}
                </button>
              </div>
            </>
          )}
        </section>

        <section className="panel stapel" data-test="verlauf">
          <p className="kicker">{t.verlauf}</p>
          {s.verlauf.length === 0 ? (
            <p className="leise klein">{t.verlaufLeer}</p>
          ) : (
            <ul className="gl-verlauf">
              {s.verlauf.map((v, i) => (
                <li key={i} className={`gl-verlauf-${v.art}`}>
                  <span className="klein leise">
                    {v.art === "hinweis" ? t.verlaufArt.hinweis : `${v.von} ${t.verlaufArt[v.art]}`}
                  </span>
                  <span>
                    <MatheText text={v.text} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
