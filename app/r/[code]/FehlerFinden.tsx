"use client";
import Auswahl from "@/components/Auswahl";
import { useState } from "react";
import { fehlerAbgebenAktion, jetztDuAktion } from "../aktionen";
import { useRaum } from "./Raum";
import MatheText from "./MatheText";
import { FEHLER_ARTEN, WERTUNG, type FehlerArt } from "@/lib/lernraum-teile";

type Sicht = {
  aktuell: { id: string; von: string | null; quelle: string; saetze: string[]; anzahl: number } | null;
  offen: number;
  ergebnisse: {
    id: string;
    von: string | null;
    quelle: string;
    anzahl: number;
    gefunden: number;
    punkte: number;
    saetze: { text: string; fehler: null | { art: FehlerArt; richtig: string }; markiert: FehlerArt | null }[];
  }[];
  eigene: { id: string; quelle: string; anzahl: number; geloest: number; unentdeckt: number }[];
  wertung: { nr: number; vorname: string; punkte: number; ich: boolean }[];
  seiten: { slug: string; titel: string }[];
  kannBauen: boolean;
};

/** Fehler finden: Sätze antippen, Begründung wählen, abgeben; danach „Jetzt du“ (lib/lernraum-spiel.ts) */
export default function FehlerFinden() {
  const { sicht, t, tun, laeuft } = useRaum();
  const s = sicht.spiel as Sicht;
  const id = s.aktuell?.id ?? "";
  // Markierungen gehören zu einem Text: neuer Text = leer (ohne Effekt)
  const [stand, setStand] = useState<{ id: string; markiert: Record<number, FehlerArt | null>; offen: number | null }>({ id, markiert: {}, offen: null });
  const markiert = stand.id === id ? stand.markiert : {};
  const offenSatz = stand.id === id ? stand.offen : null;
  const setMarkiert = (m: Record<number, FehlerArt | null>) => setStand((x) => ({ id, markiert: m, offen: x.id === id ? x.offen : null }));
  const setOffenSatz = (o: number | null) => setStand((x) => ({ id, markiert: x.id === id ? x.markiert : {}, offen: o }));
  const [seite, setSeite] = useState("");
  const [baut, setBaut] = useState(false);

  const anzahlMarkiert = Object.keys(markiert).length;
  const tippen = (i: number) => {
    if (i in markiert) {
      if (offenSatz === i) {
        const n = { ...markiert };
        delete n[i];
        setMarkiert(n);
        setOffenSatz(null);
      } else setOffenSatz(i);
      return;
    }
    if (!s.aktuell || anzahlMarkiert >= s.aktuell.anzahl) return;
    setMarkiert({ ...markiert, [i]: null });
    setOffenSatz(i);
  };
  const fertig = anzahlMarkiert > 0 && Object.values(markiert).every((a) => a !== null);

  const abgeben = () =>
    void tun(() =>
      fehlerAbgebenAktion(
        sicht.code,
        id,
        Object.entries(markiert).map(([satz, art]) => ({ satz: Number(satz), art })),
      ),
    );
  const bauen = async () => {
    setBaut(true);
    await tun(() => jetztDuAktion(sicht.code, seite));
    setBaut(false);
  };
  const letztes = s.ergebnisse[0];

  return (
    <div className="gl-zwei" data-test="fehler">
      <div className="stapel" style={{ gap: 20, minWidth: 0 }}>
        {s.aktuell ? (
          <section className="panel stapel" data-test="fehlertext" data-text={s.aktuell.id}>
            <div className="reihe" style={{ justifyContent: "space-between" }}>
              <h2>{t.findeDie(s.aktuell.anzahl)}</h2>
              <span className="abz" data-test="markiert-zahl">
                {t.markiert(anzahlMarkiert, s.aktuell.anzahl)}
              </span>
            </div>
            <p className="leise">
              {s.aktuell.von ? `${t.textVon(s.aktuell.von)} · ` : ""}
              {t.ausLernseite(s.aktuell.quelle)}
            </p>
            <p className="leise klein">{t.fehlerLead}</p>
            <ol className="gl-saetze">
              {s.aktuell.saetze.map((satz, i) => {
                const an = i in markiert;
                return (
                  <li key={i}>
                    <button type="button" className={`gl-satz${an ? " an" : ""}`} aria-pressed={an} onClick={() => tippen(i)} data-satz={i}>
                      <MatheText text={satz} />
                      {an && markiert[i] && <span className="abz klein gl-satz-art">{t.arten[markiert[i]!]}</span>}
                    </button>
                    {offenSatz === i && an && (
                      <div className="gl-gruende" role="radiogroup" aria-label={t.begruendungFuer}>
                        {FEHLER_ARTEN.map((a) => (
                          <button
                            key={a}
                            type="button"
                            role="radio"
                            aria-checked={markiert[i] === a}
                            className={`gl-chip${markiert[i] === a ? " an" : ""}`}
                            onClick={() => {
                              setMarkiert({ ...markiert, [i]: a });
                              setOffenSatz(null);
                            }}
                            data-art={a}
                          >
                            {t.arten[a]}
                          </button>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
            <button type="button" className="knopf" style={{ justifySelf: "start" }} disabled={!fertig || laeuft} onClick={abgeben} data-test="fehler-abgeben">
              {t.abgeben}
            </button>
          </section>
        ) : (
          <p className="meldung ok" data-test="alle-geloest">
            {t.alleGeloest}
          </p>
        )}

        {letztes && (
          <section className="panel stapel" data-test="fehler-ergebnis" data-text={letztes.id}>
            <div className="reihe" style={{ justifyContent: "space-between" }}>
              <h2 className="h3">{t.gefundenVon(letztes.gefunden, letztes.anzahl)}</h2>
              <span className="abz neu">{t.punkteText(letztes.punkte)}</span>
            </div>
            <ol className="gl-saetze">
              {letztes.saetze.map((x, i) => (
                <li key={i} className={`gl-satz-ergebnis${x.fehler ? " fehler" : ""}${x.markiert ? " markiert" : ""}`} data-gefunden={x.fehler && x.markiert ? "ja" : x.fehler ? "nein" : undefined}>
                  <MatheText text={x.text} />
                  {x.fehler && (
                    <p className="klein">
                      <b>{t.richtigIst}</b> <MatheText text={x.fehler.richtig} /> <span className="abz leise klein">{t.arten[x.fehler.art]}</span>
                    </p>
                  )}
                  {x.markiert && <p className="klein leise">{x.fehler ? t.deineBegruendung(t.arten[x.markiert]) : `${t.deineBegruendung(t.arten[x.markiert])} · ${t.keinFehlerHier}`}</p>}
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>

      <aside className="stapel" style={{ gap: 20, minWidth: 0 }}>
        <section className="panel stapel" data-test="wertung">
          <p className="kicker">{t.wertung}</p>
          <ul className="gl-wertung">
            <li>
              <span>{t.wertungGefunden}</span> <b>+{WERTUNG.gefunden}</b>
            </li>
            <li>
              <span>{t.wertungBegruendung}</span> <b>+{WERTUNG.begruendung}</b>
            </li>
            <li>
              <span>{t.wertungUnentdeckt}</span> <b>+{WERTUNG.unentdeckt}</b>
            </li>
          </ul>
          <table className="gl-tabelle">
            <tbody>
              {s.wertung.map((w) => (
                <tr key={w.nr} className={w.ich ? "ich" : ""}>
                  <th scope="row">{w.vorname}</th>
                  <td className="gl-punkte">{t.punkte(w.punkte)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="panel stapel" data-test="jetzt-du">
          <h2 className="h3">{t.jetztDu}</h2>
          <p className="leise klein">{t.jetztDuText}</p>
          {s.kannBauen && s.seiten.length > 0 ? (
            <>
              <label className="stapel" style={{ gap: 4 }}>
                <span className="klein">{t.seiteWaehlen}</span>
                <Auswahl className="eingabe" value={seite} onChange={(e) => setSeite(e.target.value)} data-test="jetzt-du-seite">
                  <option value="">–</option>
                  {s.seiten.map((x) => (
                    <option key={x.slug} value={x.slug}>
                      {x.titel}
                    </option>
                  ))}
                </Auswahl>
              </label>
              <button type="button" className="knopf hell" style={{ justifySelf: "start" }} disabled={!seite || laeuft} onClick={() => void bauen()} data-test="jetzt-du-bauen">
                {t.fehlertextErstellen}
              </button>
              {baut && <p className="leise klein" role="status">{t.baut}</p>}
            </>
          ) : (
            !sicht.ich?.ki && <p className="leise klein">{t.ohneKiBauen}</p>
          )}
          {s.eigene.length > 0 && (
            <div className="stapel" style={{ gap: 6 }}>
              <p className="kicker">{t.eigeneTexte}</p>
              {s.eigene.map((e) => (
                <p key={e.id} className="klein" data-test="eigener-text">
                  <b>{e.quelle}</b> · {t.eigenStand(e.geloest, e.unentdeckt)}
                </p>
              ))}
            </div>
          )}
        </section>
      </aside>
    </div>
  );
}
