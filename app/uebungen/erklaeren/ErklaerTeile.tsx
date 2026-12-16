"use client";
/**
 * „Erklär's mir zurück“ im Browser: Textfeld mit Wortzähler (und Diktieren, wenn die Spracheingabe des Tutors geht),
 * Ergebnis mit Ring (Prozent) und drei Teilen – grün „Das sitzt“, orange „Da fehlt noch was“ (je Lücke „Mit dem Tutor
 * klären“ → /tutor?frage=…), rot „Das stimmt so nicht“ –, die Nachfrage als zweite Runde und der Verlauf.
 */
import Link from "next/link";
import { useState, useTransition } from "react";
import Ikon from "@/components/Ikon";
import Md from "@/components/bloecke/Md";
import { useSprache } from "@/components/SprachKontext";
import { AufnahmeLeiste, useAufnahme } from "@/components/TutorStimme";
import { MAX_ZEICHEN, MIN_WOERTER_ANTWORT, woerterZaehlen, type ErklaerErgebnis, type VersuchAnsicht } from "@/lib/erklaer-zurueck-teile";
import { datumMitZeitIn } from "../texte";
import { erklaerungPruefen, nachfrageAntworten, versuchEntfernen } from "./aktionen";
import { TEXTE } from "./texte";
import { KiJetztZustimmen } from "@/components/KiZustimmen";

type Props = {
  themaId: string;
  fach: string;
  themaTitel: string;
  hindernis: string | null;
  einwilligungFehlt: boolean;
  diktieren: boolean;
  minWoerter: number;
  verlauf: VersuchAnsicht[];
};

/** Ring mit Prozent (SVG). Die Füllung gleitet ein – außer bei „Bewegung reduzieren“ (CSS). */
export function AbdeckungRing({ prozent, groesse = 120 }: { prozent: number; groesse?: number }) {
  const r = 52;
  const umfang = 2 * Math.PI * r;
  const stufe = prozent >= 80 ? "gut" : prozent >= 50 ? "mittel" : "wenig";
  return (
    <span className={`ez-ring ${stufe}${groesse < 60 ? " klein" : ""}`} style={{ width: groesse, height: groesse, ["--ez-umfang" as string]: umfang }} role="img" aria-label={`${prozent} %`}>
      <svg viewBox="0 0 120 120" width={groesse} height={groesse} aria-hidden>
        <circle className="ez-spur" cx="60" cy="60" r={r} fill="none" strokeWidth="12" />
        <circle className="ez-wert" cx="60" cy="60" r={r} fill="none" strokeWidth="12" strokeLinecap="round" strokeDasharray={umfang} strokeDashoffset={umfang * (1 - prozent / 100)} />
      </svg>
      <span className="ez-ring-mitte" aria-hidden>
        <b>{prozent}</b>
        <small>%</small>
      </span>
    </span>
  );
}

function tutorLink(fach: string, frage: string) {
  return `/tutor?neu=1&fach=${encodeURIComponent(fach)}&frage=${encodeURIComponent(frage.slice(0, 480))}`;
}

function ErgebnisAnsicht({ v, fach, themaTitel, nachfrage }: { v: VersuchAnsicht; fach: string; themaTitel: string; nachfrage?: React.ReactNode }) {
  const t = TEXTE[useSprache()];
  const e = v.ergebnis as ErklaerErgebnis;
  return (
    <div className="stapel ez-ergebnis" data-test="erklaer-ergebnis">
      <div className="ez-kopf">
        <AbdeckungRing prozent={v.abdeckung} />
        <div className="stapel" style={{ gap: 4, minWidth: 0 }}>
          <p className="kicker" style={{ margin: 0 }}>
            {t.ergebnisTitel} {e.runde === 2 && <span className="abzeichen grau">{t.runde2}</span>}
          </p>
          <p className="ez-prozent" data-test="erklaer-prozent">
            <b>{v.abdeckung} %</b> {t.abdeckung}
            {e.vorher !== null && <span className="leise klein"> ({t.vorher(e.vorher)})</span>}
          </p>
          <div className="ez-balken" aria-hidden>
            <i style={{ width: `${v.abdeckung}%` }} />
          </div>
          <p className="leise" style={{ margin: 0 }}>
            {t.stufe(v.abdeckung)}
          </p>
        </div>
      </div>

      <section className="ez-teil gruen" data-teil="sitzt">
        <h3>
          <Ikon name="haken" groesse={18} /> {t.sitzt}
        </h3>
        {e.sitzt.length ? (
          <ul>
            {e.sitzt.map((s, i) => (
              <li key={i}>
                <Md inline text={s} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="leise klein">{t.sitztLeer}</p>
        )}
      </section>

      <section className="ez-teil orange" data-teil="luecken">
        <h3>
          <Ikon name="frage" groesse={18} /> {t.luecken}
        </h3>
        {e.luecken.length ? (
          <ul>
            {e.luecken.map((l, i) => (
              <li key={i} className="stapel" style={{ gap: 6 }}>
                <b>
                  <Md inline text={l.punkt} />
                </b>
                {l.tipp && (
                  <span className="leise">
                    <Md inline text={l.tipp} />
                  </span>
                )}
                <span>
                  <Link className="knopf geist klein" href={tutorLink(fach, t.tutorFrage(themaTitel, l.punkt))} data-test="tutor-klaeren">
                    <Ikon name="tutor" groesse={16} /> {t.tutorKlaeren}
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="leise klein">{t.lueckenLeer}</p>
        )}
      </section>

      <section className="ez-teil rot" data-teil="fehler">
        <h3>
          <Ikon name="warnung" groesse={18} /> {t.fehler}
        </h3>
        {e.fehler.length ? (
          <ul>
            {e.fehler.map((f, i) => (
              <li key={i} className="stapel" style={{ gap: 4 }}>
                <span className="ez-falsch">
                  <Md inline text={f.aussage} />
                </span>
                <span>
                  <b>{t.richtig}</b> <Md inline text={f.richtig} />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="leise klein">{t.fehlerLeer}</p>
        )}
      </section>

      {e.frage && (
        <section className="ez-nachfrage" data-test="erklaer-nachfrage">
          <h3>{e.runde === 1 ? t.nachfrageTitel : t.abschlussTitel}</h3>
          <p style={{ margin: 0 }}>
            <Md inline text={e.frage} />
          </p>
          {nachfrage}
        </section>
      )}
    </div>
  );
}

function Nachfrage({ v, onNeu }: { v: VersuchAnsicht; onNeu: (n: VersuchAnsicht) => void }) {
  const t = TEXTE[useSprache()];
  const [offen, setOffen] = useState(false);
  const [antwort, setAntwort] = useState("");
  const [meldung, setMeldung] = useState<string | null>(null);
  const [laeuft, starten] = useTransition();
  if (v.ergebnis?.runde !== 1) return null;
  if (!offen)
    return (
      <div>
        <button type="button" className="knopf" onClick={() => setOffen(true)} data-test="nachfrage-oeffnen">
          {t.nachfrageBeantworten}
        </button>
      </div>
    );
  return (
    <form
      className="stapel"
      style={{ gap: 8 }}
      onSubmit={(e) => {
        e.preventDefault();
        if (woerterZaehlen(antwort) < MIN_WOERTER_ANTWORT) return setMeldung(t.antwortZuKurz);
        setMeldung(null);
        starten(async () => {
          const r = await nachfrageAntworten(v.id, antwort);
          if (r.ok) onNeu(r.versuch);
          else setMeldung(r.text);
        });
      }}
    >
      <label htmlFor={`ez-antwort-${v.id}`} className="sr-only">
        {t.antwortLabel}
      </label>
      <textarea id={`ez-antwort-${v.id}`} className="eingabe" rows={4} maxLength={2000} value={antwort} onChange={(e) => setAntwort(e.target.value)} disabled={laeuft} data-test="nachfrage-feld" />
      {meldung && (
        <p className="meldung fehler" role="alert">
          {meldung}
        </p>
      )}
      <div className="reihe" style={{ gap: 8 }}>
        <button type="submit" className="knopf" disabled={laeuft}>
          {laeuft ? t.prueft : t.antwortAbschicken}
        </button>
        <button type="button" className="knopf geist" onClick={() => setOffen(false)} disabled={laeuft}>
          {t.abbrechen}
        </button>
      </div>
    </form>
  );
}

export default function ErklaerTeile({ themaId, fach, themaTitel, hindernis, einwilligungFehlt, diktieren, minWoerter, verlauf: verlaufStart }: Props) {
  const sprache = useSprache();
  const t = TEXTE[sprache];
  const [text, setText] = useState("");
  const [meldung, setMeldung] = useState<string | null>(null);
  const [aktuell, setAktuell] = useState<VersuchAnsicht | null>(null);
  const [verlauf, setVerlauf] = useState(verlaufStart);
  const [offen, setOffen] = useState<number | null>(null);
  const [laeuft, starten] = useTransition();
  const aufnahme = useAufnahme((neu) => setText((x) => (x.trim() ? `${x.trimEnd()} ${neu}` : neu)));
  const woerter = woerterZaehlen(text);

  function neuerStand(v: VersuchAnsicht) {
    setAktuell(v);
    setVerlauf((alt) => [v, ...alt.filter((x) => x.id !== v.id)]);
  }

  return (
    <>
      {!aktuell ? (
        <form
          className="panel stapel ez-schreiben"
          onSubmit={(e) => {
            e.preventDefault();
            if (woerter < minWoerter) return setMeldung(t.zuKurz(minWoerter));
            setMeldung(null);
            starten(async () => {
              const r = await erklaerungPruefen(themaId, text);
              if (r.ok) {
                neuerStand(r.versuch);
                setText("");
              } else setMeldung(r.text);
            });
          }}
        >
          <h2 className="ez-aufforderung">{t.aufforderung(themaTitel)}</h2>
          <p className="leise" style={{ margin: 0 }}>
            {t.aufforderungText}
          </p>
          {hindernis && (
            <p className="meldung fehler" data-test="erklaer-sperre">
              {hindernis} {einwilligungFehlt && <KiJetztZustimmen />}
            </p>
          )}
          <label htmlFor="ez-text" className="sr-only">
            {t.feldLabel}
          </label>
          <textarea
            id="ez-text"
            className="eingabe ez-feld"
            rows={10}
            maxLength={MAX_ZEICHEN}
            placeholder={t.platzhalter}
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={laeuft || aufnahme.zustand !== "aus"}
            data-test="erklaer-feld"
          />
          <AufnahmeLeiste a={aufnahme} />
          {aufnahme.fehler && <p className="meldung fehler">{aufnahme.fehler}</p>}
          <div className="ez-leiste">
            <span className={`ez-zaehler${woerter >= minWoerter ? " genug" : ""}`} aria-live="polite" data-test="erklaer-zaehler">
              {t.woerter(woerter, minWoerter)}
            </span>
            <span className="reihe" style={{ gap: 8 }}>
              {diktieren && aufnahme.zustand === "aus" && (
                <button type="button" className="knopf geist" onClick={() => void aufnahme.starten()} title={t.diktierenTitel} disabled={laeuft}>
                  <Ikon name="mikrofon" groesse={16} /> {t.diktieren}
                </button>
              )}
              <button type="submit" className="knopf" disabled={laeuft || Boolean(hindernis)} data-test="erklaer-abschicken">
                {laeuft ? t.prueft : t.abschicken}
              </button>
            </span>
          </div>
          {meldung && (
            <p className="meldung fehler" role="alert" data-test="erklaer-meldung">
              {meldung}
            </p>
          )}
          <p className="leise klein" style={{ margin: 0 }}>
            {t.zaehltAlsFrage} {t.aufbewahrung}
          </p>
        </form>
      ) : (
        <section className="panel stapel" aria-live="polite">
          {aktuell.ergebnis && <ErgebnisAnsicht v={aktuell} fach={fach} themaTitel={themaTitel} nachfrage={<Nachfrage key={aktuell.id + ":" + aktuell.ergebnis.runde} v={aktuell} onNeu={neuerStand} />} />}
          <div>
            <button type="button" className="knopf geist" onClick={() => setAktuell(null)} data-test="erklaer-nochmal">
              {t.nochmal}
            </button>
          </div>
        </section>
      )}

      <section className="stapel" style={{ gap: 10 }} data-test="erklaer-verlauf">
        <h2>{t.verlaufTitel}</h2>
        {verlauf.length === 0 ? (
          <p className="leise">{t.verlaufLeer}</p>
        ) : (
          <ul className="ez-verlauf">
            {verlauf.map((v) => (
              <li key={v.id} className="ez-versuch" data-versuch={v.id}>
                <div className="ez-versuch-kopf">
                  <AbdeckungRing prozent={v.abdeckung} groesse={44} />
                  <span className="stapel" style={{ gap: 2, minWidth: 0 }}>
                    <b>{v.abdeckung} %</b>
                    <span className="leise klein">
                      {datumMitZeitIn(v.erstelltAm, sprache)}
                      {v.ergebnis?.runde === 2 && ` · ${t.runde2}`}
                    </span>
                  </span>
                  <span className="reihe" style={{ gap: 6, marginLeft: "auto" }}>
                    {v.ergebnis && (
                      <button type="button" className="knopf geist klein" aria-expanded={offen === v.id} onClick={() => setOffen(offen === v.id ? null : v.id)}>
                        {t.ansehen}
                      </button>
                    )}
                    <button
                      type="button"
                      className="knopf geist klein"
                      data-test="versuch-loeschen"
                      onClick={() => {
                        if (!window.confirm(t.loeschenFrage)) return;
                        void versuchEntfernen(v.id).then((r) => {
                          if (!r.ok) return;
                          setVerlauf((alt) => alt.filter((x) => x.id !== v.id));
                          if (aktuell?.id === v.id) setAktuell(null);
                        });
                      }}
                    >
                      {t.loeschen}
                    </button>
                  </span>
                </div>
                {!v.ergebnis && <p className="leise klein" style={{ margin: 0 }}>{t.geloescht}</p>}
                {offen === v.id && v.ergebnis && <ErgebnisAnsicht v={v} fach={fach} themaTitel={themaTitel} />}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
