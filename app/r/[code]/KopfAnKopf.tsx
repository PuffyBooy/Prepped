"use client";
import { useEffect, useRef, useState } from "react";
import { kopfAntwortAktion, kopfBeendenAktion, kopfRundeAktion } from "../aktionen";
import { useRaum } from "./Raum";
import MatheText from "./MatheText";
import { niveauName } from "@/lib/lernraum-teile";

type Frage = { niveau: number; art: "wahl" | "kurz" | "frei"; frage: string; zusatz: string; optionen: string[]; thema: string };
type Sicht = {
  phase: "bereit" | "runde" | "auswertung";
  sprache: boolean;
  runde?: number;
  revanche?: boolean;
  anzahl: number;
  nr?: number;
  frage?: Frage | null;
  letzte?: { richtig: boolean; rueckmeldung: string; muster: string; punkte: number } | null;
  karten?: { nr: number; vorname: string; ich: boolean; niveau: number; fertig: boolean; frage: Frage | null }[];
  tabelle?: { nr: number; vorname: string; ich: boolean; beantwortet: number; richtig: number; zeitMs: number; niveau: number; rundenPunkte: number; punkte: number }[];
  sieger?: string[];
  aufstieg?: string[];
  durchgehen?: { thema: string; eintraege: { vorname: string; niveau: number; frage: string; zusatz: string; antwort: string; richtig: boolean; muster: string; erklaerung: string }[] }[];
};

const BUCHSTABEN = "ABCDEF";
const sek = (ms: number) => {
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** Kopf an Kopf: gleiche Frage-Nummer zum selben Teilthema, jede Person auf ihrem Niveau (lib/lernraum-spiel.ts) */
export default function KopfAnKopf() {
  const { sicht, t, tun, laeuft } = useRaum();
  const s = sicht.spiel as Sicht;
  const schluessel = `${s.runde ?? 0}:${s.nr ?? 0}`;
  // Eingaben gehören zu einer Frage: neue Frage = leer (ohne Effekt)
  const [eingabe, setEingabe] = useState<{ k: string; wahl: number | null; text: string }>({ k: schluessel, wahl: null, text: "" });
  const wahl = eingabe.k === schluessel ? eingabe.wahl : null;
  const text = eingabe.k === schluessel ? eingabe.text : "";
  const setWahl = (w: number | null) => setEingabe({ k: schluessel, wahl: w, text: "" });
  const setText = (x: string) => setEingabe({ k: schluessel, wahl: null, text: x });
  const [rueck, setRueck] = useState<{ richtig: boolean; rueckmeldung: string } | null>(null);
  const [durchgehen, setDurchgehen] = useState(false);
  const seit = useRef(0);
  const [vergangen, setVergangen] = useState(0);
  const nr = s.nr ?? 0;

  // neue Frage: Uhr neu
  useEffect(() => {
    seit.current = Date.now();
  }, [schluessel]);
  useEffect(() => {
    const u = setInterval(() => setVergangen(Date.now() - seit.current), 500);
    return () => clearInterval(u);
  }, []);

  if (s.phase === "bereit") return null;
  const name = (n: number) => `${t.niveau} ${niveauName(n, s.sprache, t.stufe).replace(`${t.stufe} `, "")}`;
  const abschicken = async () => {
    const r = await tun(() => kopfAntwortAktion(sicht.code, nr, s.frage?.art === "wahl" ? wahl : null, s.frage?.art === "wahl" ? null : text, Date.now() - seit.current));
    if (r?.ok) setRueck({ richtig: Boolean(r.richtig), rueckmeldung: r.rueckmeldung ?? "" });
  };

  return (
    <div className="stapel" style={{ gap: 20 }} data-test="kopf" data-phase={s.phase}>
      <div className="reihe gl-leiste">
        <span className="abz leise">
          {t.runde(s.runde ?? 1)}
          {s.revanche ? ` · ${t.revanche}` : ""}
        </span>
        {s.phase === "runde" && s.frage && (
          <>
            <span className="abz" data-test="kopf-nr">
              {t.frageVon(nr + 1, s.anzahl)}
            </span>
            <span className="abz leise" aria-label="Zeit">
              ⏱ {sek(Math.max(0, vergangen))}
            </span>
          </>
        )}
      </div>

      <div className="gl-karten">
        {(s.karten ?? []).map((k) => (
          <section key={k.nr} className={`panel gl-spieler${k.ich ? " ich" : ""}`} data-spieler={k.vorname}>
            <div className="reihe" style={{ justifyContent: "space-between" }}>
              <span className="reihe" style={{ gap: 10 }}>
                <span className={`gl-avatar${k.ich ? " ich" : ""}`} aria-hidden>
                  {k.vorname.slice(0, 1)}
                </span>
                <b>{k.vorname}</b>
              </span>
              <span className={`abz${k.ich ? " neu" : ""}`} data-test="niveau-abz">
                {name(k.niveau)}
              </span>
            </div>
            {k.ich ? (
              s.phase === "runde" && s.frage ? (
                <div className="stapel" style={{ gap: 12 }}>
                  {s.frage.thema && <p className="kicker">{s.frage.thema}</p>}
                  <h2 className="gl-frage">
                    <MatheText text={s.frage.frage} />
                  </h2>
                  {s.frage.zusatz && (
                    <p className="leise">
                      <MatheText text={s.frage.zusatz} />
                    </p>
                  )}
                  {s.frage.art === "wahl" ? (
                    <div className="gl-optionen" role="radiogroup" aria-label={t.antwortLabel}>
                      {s.frage.optionen.map((o, i) => (
                        <button key={i} type="button" role="radio" aria-checked={wahl === i} className={`gl-option${wahl === i ? " an" : ""}`} onClick={() => setWahl(i)} data-option={i}>
                          <b className="mono">{BUCHSTABEN[i]}</b> <MatheText text={o} />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <>
                      <label className="sr-only" htmlFor="kopf-antwort">
                        {t.antwortLabel}
                      </label>
                      {s.frage.art === "frei" ? (
                        <textarea id="kopf-antwort" className="eingabe gl-antwort" rows={2} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} data-test="kopf-text" />
                      ) : (
                        <input id="kopf-antwort" className="eingabe gl-antwort" value={text} onChange={(e) => setText(e.target.value)} maxLength={200} autoComplete="off" data-test="kopf-text" onKeyDown={(e) => e.key === "Enter" && text.trim() && !laeuft && void abschicken()} />
                      )}
                      <p className="leise klein">{s.frage.art === "frei" ? t.freiHinweis : t.kurzHinweis}</p>
                    </>
                  )}
                  <button type="button" className="knopf" style={{ justifySelf: "start" }} disabled={laeuft || (s.frage.art === "wahl" ? wahl === null : !text.trim())} onClick={() => void abschicken()} data-test="kopf-antworten">
                    {t.antworten}
                  </button>
                  {rueck && s.letzte && <Rueckmeldung richtig={s.letzte.richtig} text={s.letzte.rueckmeldung} muster={s.letzte.muster} punkte={s.letzte.punkte} />}
                </div>
              ) : (
                <div className="stapel">
                  {s.letzte && s.phase === "runde" && <Rueckmeldung richtig={s.letzte.richtig} text={s.letzte.rueckmeldung} muster={s.letzte.muster} punkte={s.letzte.punkte} />}
                  <p className="leise gl-warten-text">{s.phase === "runde" ? t.fertigWarten : ""}</p>
                </div>
              )
            ) : k.frage && s.phase === "runde" ? (
              <div className="stapel" style={{ gap: 10 }}>
                <h3 className="gl-frage-klein">
                  <MatheText text={k.frage.frage} />
                </h3>
                {k.frage.art === "wahl" && (
                  <ul className="gl-optionen-leise">
                    {k.frage.optionen.map((o, i) => (
                      <li key={i}>
                        <b className="mono">{BUCHSTABEN[i]}</b> <MatheText text={o} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <p className="leise">{s.phase === "runde" ? t.fertigWarten.split(".")[0] + "." : ""}</p>
            )}
          </section>
        ))}
      </div>

      <div className="gl-unten">
        <section className="panel stapel" data-test="zwischenstand">
          <p className="kicker">{t.zwischenstand}</p>
          <table className="gl-tabelle">
            <tbody>
              {(s.tabelle ?? []).map((z) => (
                <tr key={z.nr} className={z.ich ? "ich" : ""}>
                  <th scope="row">{z.vorname}</th>
                  <td className="leise">
                    {t.richtigVon(z.richtig, z.beantwortet)} · {z.zeitMs ? t.zeitSchnitt(sek(z.zeitMs)) : "–"} · {name(z.niveau)}
                  </td>
                  <td className="gl-punkte">{t.punkte(z.punkte)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="leise klein">{t.zwischenstandHinweis}</p>
          {sicht.ersteller && s.phase === "runde" && (
            <button type="button" className="knopf geist klein" style={{ justifySelf: "start" }} disabled={laeuft} onClick={() => void tun(() => kopfBeendenAktion(sicht.code))} data-test="kopf-beenden">
              {t.rundeBeenden}
            </button>
          )}
        </section>

        <section className="panel stapel" data-test="nach-der-runde">
          <p className="kicker">{t.nachDerRunde}</p>
          {s.phase === "auswertung" && (
            <p data-test="kopf-ergebnis">
              <b>{s.sieger?.length ? t.gewinnt(s.sieger.join(" & ")) : t.unentschieden}</b>
              {s.aufstieg?.length ? ` ${t.steigtAuf(s.aufstieg.join(" & "))}` : ""}
            </p>
          )}
          <button type="button" className="gl-zeile-knopf" disabled={s.phase !== "auswertung"} aria-expanded={durchgehen} onClick={() => setDurchgehen((d) => !d)} data-test="fehler-durchgehen">
            {t.fehlerDurchgehen}
          </button>
          <button type="button" className="gl-zeile-knopf" disabled={s.phase !== "auswertung" || !sicht.ersteller || laeuft} onClick={() => void tun(() => kopfRundeAktion(sicht.code, true))} data-test="revanche">
            {t.revancheKnopf}
          </button>
          {s.phase === "auswertung" &&
            (sicht.ersteller ? (
              <button type="button" className="knopf lime" style={{ justifySelf: "start" }} disabled={laeuft} onClick={() => void tun(() => kopfRundeAktion(sicht.code, false))} data-test="neue-runde">
                {t.neueRunde}
              </button>
            ) : (
              <p className="leise klein">{t.wartetAufErsteller}</p>
            ))}
        </section>
      </div>

      {durchgehen && s.phase === "auswertung" && (
        <section className="panel stapel" data-test="durchgehen-liste">
          <h2>{t.fehlerDurchgehen}</h2>
          {!s.durchgehen?.length && <p className="meldung ok">{t.keineFehler}</p>}
          {(s.durchgehen ?? []).map((d, i) => (
            <div key={i} className="stapel gl-durchgehen" style={{ gap: 8 }}>
              <p className="kicker">{d.thema}</p>
              {d.eintraege.map((e, j) => (
                <div key={j} className={`gl-durch-eintrag${e.richtig ? " ok" : " falsch"}`}>
                  <p>
                    <b>{e.vorname}</b> <span className="abz leise">{name(e.niveau)}</span>
                  </p>
                  <p>
                    <MatheText text={e.frage} /> {e.zusatz && <span className="leise">— <MatheText text={e.zusatz} /></span>}
                  </p>
                  <p className="klein">
                    {t.antwortLabel}: <b>{e.antwort || "–"}</b> {e.richtig ? "✓" : "✗"}
                  </p>
                  {!e.richtig && (
                    <p className="klein">
                      {t.loesung}: <b><MatheText text={e.muster} /></b> {e.erklaerung && <span className="leise">· <MatheText text={e.erklaerung} /></span>}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

function Rueckmeldung({ richtig, text, muster, punkte }: { richtig: boolean; text: string; muster: string; punkte: number }) {
  const { t } = useRaum();
  return (
    <div className={`meldung ${richtig ? "ok" : "fehler"} gl-rueck`} role="status" data-test="kopf-rueckmeldung" data-richtig={richtig ? "ja" : "nein"}>
      {richtig ? `${t.richtig} · ${t.punkteText(punkte)}` : t.falsch}
      {text && <span className="gl-rueck-text"> {text}</span>}
      {!richtig && muster && (
        <span className="gl-rueck-text">
          {" "}
          {t.loesung}: <MatheText text={muster} />
        </span>
      )}
    </div>
  );
}
