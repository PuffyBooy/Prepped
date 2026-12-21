"use client";
import Auswahl from "@/components/Auswahl";
import { useEffect, useState } from "react";
import { probeAbgebenAktion, probeKorrekturAktion, probeVorzeitigAktion } from "../aktionen";
import { useRaum } from "./Raum";
import MatheText from "./MatheText";

type Raster = { punkt: string; punkte: number };
type Sicht = {
  phase: "bereit" | "schreiben" | "korrigieren" | "prueft" | "auswertung";
  titel?: string;
  minuten?: number;
  ende?: string;
  status?: { vorname: string; abgegeben: boolean; korrigiert: boolean; ich: boolean }[];
  aufgaben?: { id: string; frage: string; max: number }[];
  meine?: Record<string, string> | null;
  korrektur?: { autor: string; antworten: Record<string, string>; aufgaben: { id: string; frage: string; max: number; raster: Raster[]; muster: string }[]; abgegeben: boolean } | null;
  auswertung?: {
    autor: string;
    korrektor: string;
    ich: boolean;
    max: number;
    peer: number;
    ki: number | null;
    note: number;
    ohneKi: boolean;
    aufgaben: { id: string; frage: string; antwort: string; muster: string; raster: { punkt: string; max: number; peer: number; ki: number | null }[]; kommentar: string; uneinig: boolean }[];
  }[];
};

const uhr = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** Probetest zu zweit: Zeit, ohne Tutor; dann Korrektur über Kreuz nach Raster, Prepped prüft gegen (lib/lernraum-spiel.ts) */
export default function Probetest() {
  const { sicht, t, tun, laeuft } = useRaum();
  const s = sicht.spiel as Sicht;
  const [texte, setTexte] = useState<Record<string, string>>({});
  const [punkte, setPunkte] = useState<Record<string, number[]>>({});
  // erst im Browser zählen (Server und Browser rendern sonst verschiedene Zeiten)
  const [jetzt, setJetzt] = useState(0);

  useEffect(() => {
    const u = setInterval(() => setJetzt(Date.now()), 500);
    return () => clearInterval(u);
  }, []);
  if (s.phase === "bereit") return null;
  const rest = !s.ende ? 0 : jetzt ? new Date(s.ende).getTime() - jetzt : (s.minuten ?? 0) * 60_000;

  const kopf = (
    <div className="reihe gl-leiste" style={{ justifyContent: "space-between" }}>
      <div className="stapel" style={{ gap: 2 }}>
        <p className="kicker">{t.probetest}</p>
        <h2>{s.titel}</h2>
      </div>
      <div className="reihe">
        {(s.status ?? []).map((x) => (
          <span key={x.vorname} className={`abz${(s.phase === "schreiben" ? x.abgegeben : x.korrigiert) ? " neu" : " leise"}`} data-test="probe-stand">
            {t.stand(x.vorname, s.phase === "schreiben" ? x.abgegeben : x.korrigiert)}
          </span>
        ))}
        {s.phase === "schreiben" && (
          <span className={`gl-uhr${rest < 5 * 60_000 ? " knapp" : ""}`} role="timer" aria-label={t.restzeit} data-test="probe-uhr">
            {uhr(rest)}
          </span>
        )}
      </div>
    </div>
  );

  if (s.phase === "schreiben") {
    const abgegeben = Boolean(s.meine);
    return (
      <div className="stapel" style={{ gap: 20 }} data-test="probe" data-phase="schreiben">
        {kopf}
        <p className="leise">{t.probeLead}</p>
        {abgegeben ? (
          <p className="meldung ok" data-test="probe-abgegeben">
            {t.abgegebenWarten}
          </p>
        ) : (
          <form
            className="stapel"
            style={{ gap: 16 }}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!confirm(t.probeAbgebenFrage)) return;
              await tun(() => probeAbgebenAktion(sicht.code, texte));
            }}
          >
            {(s.aufgaben ?? []).map((a, i) => (
              <section key={a.id} className="panel stapel" data-aufgabe={a.id}>
                <div className="reihe" style={{ justifyContent: "space-between" }}>
                  <p className="kicker">{t.aufgabe(i + 1)}</p>
                  <span className="abz leise">{t.maxPunkte(a.max)}</span>
                </div>
                <p>
                  <MatheText text={a.frage} />
                </p>
                <label className="sr-only" htmlFor={`probe-${a.id}`}>
                  {t.antwortLabel}
                </label>
                <textarea id={`probe-${a.id}`} className="eingabe" rows={5} maxLength={4000} value={texte[a.id] ?? ""} onChange={(e) => setTexte({ ...texte, [a.id]: e.target.value })} data-test="probe-text" />
              </section>
            ))}
            <div className="reihe">
              <button type="submit" className="knopf" disabled={laeuft} data-test="probe-abgeben">
                {t.probeAbgeben}
              </button>
              {sicht.ersteller && (
                <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => void tun(() => probeVorzeitigAktion(sicht.code))} data-test="probe-vorzeitig">
                  {t.vorzeitig}
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    );
  }

  if (s.phase === "korrigieren" || s.phase === "prueft") {
    const k = s.korrektur;
    const fertig = !k || k.abgegeben || s.phase === "prueft";
    return (
      <div className="stapel" style={{ gap: 20 }} data-test="probe" data-phase={s.phase}>
        {kopf}
        {s.phase === "prueft" ? (
          <p className="meldung ok" role="status" data-test="probe-prueft">
            {t.prueft}
          </p>
        ) : fertig ? (
          <p className="meldung ok" data-test="korrektur-abgegeben">
            {t.korrekturWarten}
          </p>
        ) : (
          k && (
            <form
              className="stapel"
              style={{ gap: 16 }}
              onSubmit={(e) => {
                e.preventDefault();
                const voll: Record<string, number[]> = {};
                for (const a of k.aufgaben) voll[a.id] = a.raster.map((_, i) => punkte[a.id]?.[i] ?? 0);
                void tun(() => probeKorrekturAktion(sicht.code, voll));
              }}
              data-test="korrektur"
            >
              <div className="stapel" style={{ gap: 4 }}>
                <h2>{t.korrigierenTitel(k.autor)}</h2>
                <p className="leise">{t.korrigierenText}</p>
              </div>
              {k.aufgaben.map((a, i) => (
                <section key={a.id} className="panel stapel" data-aufgabe={a.id}>
                  <div className="reihe" style={{ justifyContent: "space-between" }}>
                    <p className="kicker">{t.aufgabe(i + 1)}</p>
                    <span className="abz leise">{t.maxPunkte(a.max)}</span>
                  </div>
                  <p>
                    <MatheText text={a.frage} />
                  </p>
                  <div className="gl-zwei">
                    <div className="stapel" style={{ gap: 4 }}>
                      <p className="klein leise">{t.antwortVon(k.autor)}</p>
                      <p className="gl-fremd">{k.antworten[a.id]?.trim() ? k.antworten[a.id] : t.leer}</p>
                    </div>
                    <div className="stapel" style={{ gap: 4 }}>
                      <p className="klein leise">{t.musterloesung}</p>
                      <p className="gl-muster">
                        <MatheText text={a.muster} />
                      </p>
                    </div>
                  </div>
                  <ul className="gl-raster">
                    {a.raster.map((r, j) => (
                      <li key={j}>
                        <label htmlFor={`r-${a.id}-${j}`}>
                          <MatheText text={r.punkt} />
                        </label>
                        <Auswahl
                          id={`r-${a.id}-${j}`}
                          className="eingabe"
                          value={punkte[a.id]?.[j] ?? 0}
                          onChange={(e) => {
                            const z = [...(punkte[a.id] ?? a.raster.map(() => 0))];
                            z[j] = Number(e.target.value);
                            setPunkte({ ...punkte, [a.id]: z });
                          }}
                          data-raster={`${a.id}-${j}`}
                        >
                          {Array.from({ length: r.punkte + 1 }, (_, p) => (
                            <option key={p} value={p}>
                              {p} / {r.punkte}
                            </option>
                          ))}
                        </Auswahl>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
              <button type="submit" className="knopf" style={{ justifySelf: "start" }} disabled={laeuft} data-test="korrektur-abgeben">
                {t.korrekturAbgeben}
              </button>
            </form>
          )
        )}
      </div>
    );
  }

  return (
    <div className="stapel" style={{ gap: 20 }} data-test="probe" data-phase="auswertung">
      {kopf}
      <h2>{t.auswertung}</h2>
      {(s.auswertung ?? []).map((a) => (
        <section key={a.autor} className={`panel stapel${a.ich ? " gl-eigen" : ""}`} data-test="auswertung" data-autor={a.autor}>
          <div className="reihe" style={{ justifyContent: "space-between" }}>
            <h3>
              {a.autor} <span className="leise klein">· {t.korrigiertVon(a.korrektor)}</span>
            </h3>
            <span className="reihe">
              <span className="abz">{t.summe(a.peer, a.max)}</span>
              <span className="abz neu">{t.note(a.note)}</span>
            </span>
          </div>
          {a.ohneKi && <p className="leise klein">{t.ohneKiGeprueft}</p>}
          {a.aufgaben.map((x, i) => (
            <div key={x.id} className="stapel gl-auswertung-aufgabe" style={{ gap: 8 }}>
              <p className="kicker">
                {t.aufgabe(i + 1)}
                {x.uneinig && (
                  <span className="abz gl-uneinig" data-test="uneinig">
                    {t.uneinig}
                  </span>
                )}
              </p>
              <p>
                <MatheText text={x.frage} />
              </p>
              <p className="gl-fremd">{x.antwort.trim() ? x.antwort : t.leer}</p>
              <div className="gl-tabelle-rahmen">
                <table className="gl-tabelle gl-raster-tabelle">
                  <thead>
                    <tr>
                      <th scope="col" />
                      <th scope="col">{t.peerPunkte}</th>
                      {x.raster.some((r) => r.ki !== null) && <th scope="col">{t.kiPunkte}</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {x.raster.map((r, j) => (
                      <tr key={j} className={r.ki !== null && r.ki !== r.peer ? "uneinig" : ""}>
                        <th scope="row">
                          <MatheText text={r.punkt} />
                        </th>
                        <td>
                          {r.peer} / {r.max}
                        </td>
                        {r.ki !== null && (
                          <td>
                            {r.ki} / {r.max}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {x.kommentar && (
                <p className="leise klein">
                  <MatheText text={x.kommentar} />
                </p>
              )}
              <details>
                <summary className="klein">{t.musterloesung}</summary>
                <p className="gl-muster">
                  <MatheText text={x.muster} />
                </p>
              </details>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
