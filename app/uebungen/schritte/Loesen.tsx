"use client";

/**
 * „Schritt für Schritt selbst lösen“ im Browser: Aufgabe, dann der eigene Lösungsweg Zeile für Zeile. Jede Zeile wird
 * mit „Schritt prüfen“ von der KI geprüft (app/uebungen/schritte/aktionen.ts): grün = stimmt, orange = fast, rot =
 * stimmt nicht. Eine falsche Zeile bleibt rot markiert stehen und kann korrigiert werden (die alte Fassung bleibt
 * durchgestrichen sichtbar). „Tipp“ gibt bis zu 3 Tipps pro Schritt, vom allgemeinen zum konkreten. Am Ende:
 * „Geschafft in N Schritten mit M Tipps“. Alles bleibt im Browser, nichts wird gespeichert.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import Md from "@/components/bloecke/Md";
import FormelVorschau from "@/components/mitdenken/FormelVorschau";
import { useSprache } from "@/components/SprachKontext";
import { MAX_AUFGABE, MAX_SCHRITT, MAX_SCHRITTE, MAX_TIPP_STUFE, SCHRITTE_PFAD, type SchrittReferenz, type Stimmt } from "@/lib/schritt-loesen";
import { schrittPruefen, tippHolen } from "./aktionen";
import { TEXTE } from "./texte";
import { KiZustimmenLink } from "@/components/KiZustimmen";

type Zeile = {
  text: string;
  /** Ergebnis der letzten Prüfung (null = noch nicht geprüft) */
  stimmt: Stimmt | null;
  rueckmeldung: string;
  /** der Text, der zuletzt geprüft wurde */
  geprueft: string;
  /** frühere, falsche Fassungen dieser Zeile */
  vorher: string[];
  tipps: string[];
  /** angenommen: die nächste Zeile kommt dran */
  fest: boolean;
};

const neueZeile = (): Zeile => ({ text: "", stimmt: null, rueckmeldung: "", geprueft: "", vorher: [], tipps: [], fest: false });

export default function Loesen({
  start,
  referenz,
  quelleTitel,
  zurueck,
  naechste,
}: {
  start: string;
  referenz: SchrittReferenz | null;
  quelleTitel: string | null;
  zurueck: string | null;
  naechste: string | null;
}) {
  const t = TEXTE[useSprache()];
  const router = useRouter();
  const [entwurf, setEntwurf] = useState(start);
  const [aufgabe, setAufgabe] = useState(referenz || start ? start : "");
  const [zeilen, setZeilen] = useState<Zeile[]>([neueZeile()]);
  const [fertig, setFertig] = useState(false);
  const [hinweis, setHinweis] = useState("");
  const [prueft, pruefenStarten] = useTransition();
  const [tippLaeuft, tippStarten] = useTransition();
  const feld = useRef<HTMLInputElement>(null);

  const aktiv = zeilen[zeilen.length - 1];
  const feste = zeilen.filter((z) => z.fest);
  const tippsGesamt = zeilen.reduce((n, z) => n + z.tipps.length, 0);
  const anfrage = () => ({ aufgabe, referenz, schritte: feste.map((z) => z.text) });

  // nach einer angenommenen Zeile gleich in die nächste
  const anzahl = zeilen.length;
  useEffect(() => {
    if (aufgabe && anzahl > 1) feld.current?.focus();
  }, [anzahl, aufgabe]);

  const aendern = (f: (z: Zeile) => Zeile) => setZeilen((alt) => [...alt.slice(0, -1), f(alt[alt.length - 1])]);

  const pruefen = () => {
    const neu = aktiv.text.trim();
    if (!neu || prueft) return;
    setHinweis("");
    pruefenStarten(async () => {
      let r;
      try {
        r = await schrittPruefen({ ...anfrage(), neu });
      } catch {
        r = { ok: false, text: "Die KI ist gerade nicht erreichbar. Versuch es gleich nochmal." };
      }
      if (!r.ok || !r.stimmt) {
        setHinweis(r.text);
        return;
      }
      const stimmt = r.stimmt;
      setZeilen((alt) => {
        const z = alt[alt.length - 1];
        // die zuletzt geprüfte falsche Fassung bleibt durchgestrichen sichtbar
        const vorher = z.stimmt && z.stimmt !== "ja" && z.geprueft && z.geprueft !== neu ? [...z.vorher, z.geprueft] : z.vorher;
        const liste = [...alt.slice(0, -1), { ...z, text: neu, geprueft: neu, stimmt, rueckmeldung: r.text, vorher, fest: stimmt === "ja" }];
        return stimmt === "ja" && !r.fertig && liste.length < MAX_SCHRITTE ? [...liste, neueZeile()] : liste;
      });
      if (r.fertig) setFertig(true);
    });
  };

  const tipp = () => {
    if (tippLaeuft || aktiv.tipps.length >= MAX_TIPP_STUFE) return;
    setHinweis("");
    tippStarten(async () => {
      let r;
      try {
        r = await tippHolen({ ...anfrage(), stufe: aktiv.tipps.length + 1, angefangen: aktiv.text.trim() });
      } catch {
        r = { ok: false, text: "Die KI ist gerade nicht erreichbar. Versuch es gleich nochmal." };
      }
      if (!r.ok) {
        setHinweis(r.text);
        return;
      }
      aendern((z) => ({ ...z, tipps: [...z.tipps, r.text] }));
    });
  };

  const nochmal = () => {
    if (naechste) {
      router.push(naechste);
      return;
    }
    if (referenz || start) router.push(SCHRITTE_PFAD);
    setAufgabe("");
    setEntwurf("");
    setZeilen([neueZeile()]);
    setFertig(false);
    setHinweis("");
  };

  // ---- Schritt 0: Aufgabe eintippen ----
  if (!aufgabe) {
    return (
      <section className="panel stapel schritte-start">
        <label className="stapel" style={{ gap: 6 }}>
          <b>{t.aufgabeLabel}</b>
          <textarea
            className="eingabe"
            rows={3}
            value={entwurf}
            maxLength={MAX_AUFGABE}
            placeholder={t.aufgabePlatz}
            onChange={(e) => setEntwurf(e.target.value)}
            data-test="schritte-aufgabe"
          />
        </label>
        <FormelVorschau text={entwurf} />
        <div className="reihe">
          <button type="button" className="knopf" disabled={entwurf.trim().length < 3} onClick={() => setAufgabe(entwurf.trim())}>
            {t.los}
          </button>
        </div>
        <p className="leise klein" style={{ margin: 0 }}>
          {t.zaehlt}
        </p>
      </section>
    );
  }

  const zeigeTippKnopf = !fertig && !aktiv.fest;
  return (
    <div className="stapel schritte">
      <section className="panel stapel schritte-aufgabe" style={{ gap: 6 }}>
        <div className="reihe" style={{ justifyContent: "space-between", gap: 8 }}>
          <span className="kicker" style={{ margin: 0 }}>
            {t.aufgabe}
          </span>
          {quelleTitel && <span className="leise klein">{t.ausQuelle(quelleTitel)}</span>}
        </div>
        <div className="schritte-angabe" data-test="schritte-angabe">
          <Md text={aufgabe} />
        </div>
        <div className="reihe" style={{ gap: 8 }}>
          {zurueck && (
            <Link href={zurueck} className="knopf geist klein">
              {t.zurueck}
            </Link>
          )}
          {!referenz && !fertig && (
            <button
              type="button"
              className="knopf geist klein"
              onClick={() => {
                setEntwurf(aufgabe);
                setAufgabe("");
                setZeilen([neueZeile()]);
                setHinweis("");
              }}
            >
              {t.aufgabeAendern}
            </button>
          )}
        </div>
      </section>

      <section className="panel stapel" aria-label={t.dein}>
        <h2 style={{ margin: 0, fontSize: 20 }}>{t.dein}</h2>
        <ol className="schritte-liste">
          {zeilen.map((z, i) => {
            const istAktiv = i === zeilen.length - 1 && !z.fest && !fertig;
            const klasse = z.stimmt === "ja" ? "ok" : z.stimmt === "teilweise" ? "fast" : z.stimmt === "nein" ? "falsch" : "offen";
            return (
              <li key={i} className={`schritt-zeile ${klasse}`} data-stimmt={z.stimmt ?? ""}>
                <span className="schritt-nr" aria-hidden>
                  {i + 1}
                </span>
                <div className="schritt-inhalt stapel">
                  {z.vorher.map((v, j) => (
                    <div key={j} className="schritt-vorher leise klein">
                      {t.korrigiert} <s>{v}</s>
                    </div>
                  ))}
                  {istAktiv ? (
                    <>
                      <input
                        ref={feld}
                        className={`eingabe schritt-eingabe${z.stimmt === "nein" ? " falsch" : z.stimmt === "teilweise" ? " fast" : ""}`}
                        value={z.text}
                        maxLength={MAX_SCHRITT}
                        aria-label={t.schritt(i + 1)}
                        aria-invalid={z.stimmt === "nein" ? true : undefined}
                        placeholder={t.schrittPlatz(i + 1)}
                        autoComplete="off"
                        spellCheck={false}
                        onChange={(e) => {
                          const v = e.target.value;
                          aendern((x) => ({ ...x, text: v }));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            pruefen();
                          }
                        }}
                      />
                      <FormelVorschau text={z.text} />
                    </>
                  ) : (
                    <div className="schritt-text">{z.text}</div>
                  )}
                  {z.stimmt && (
                    <div className="schritt-rueckmeldung" role="status" aria-live="polite">
                      <b className="schritt-marke">{z.stimmt === "ja" ? `✓ ${t.stimmt}` : z.stimmt === "teilweise" ? `~ ${t.teilweise}` : `✗ ${t.falsch}`}</b> <Md text={z.rueckmeldung} inline kiAntwort />
                    </div>
                  )}
                  {istAktiv && z.stimmt === "nein" && <p className="leise klein" style={{ margin: 0 }}>{t.korrigieren}</p>}
                  {z.tipps.length > 0 && (
                    <div className="schritt-tipps stapel" data-test="schritt-tipps">
                      {z.tipps.map((x, j) => (
                        <div key={j} className="bk-tipp schritt-tipp" role="note">
                          <b>{t.tippNr(j + 1)}</b> <Md text={x} inline kiAntwort />
                        </div>
                      ))}
                    </div>
                  )}
                  {istAktiv && (
                    <div className="reihe schritt-knoepfe" style={{ gap: 8 }}>
                      <button type="button" className="knopf klein" disabled={prueft || !z.text.trim()} onClick={pruefen}>
                        {prueft ? t.prueft : t.pruefen}
                      </button>
                      {zeigeTippKnopf &&
                        (z.tipps.length < MAX_TIPP_STUFE ? (
                          <button type="button" className="knopf geist klein" disabled={tippLaeuft} onClick={tipp}>
                            💡 {tippLaeuft ? t.tippLaedt : z.tipps.length ? t.nochTipp : t.tipp}
                          </button>
                        ) : (
                          <span className="leise klein">{t.keinTipp}</span>
                        ))}
                      {z.stimmt === "teilweise" && (
                        <button
                          type="button"
                          className="knopf geist klein"
                          onClick={() => setZeilen((alt) => [...alt.slice(0, -1), { ...alt[alt.length - 1], fest: true }, neueZeile()])}
                        >
                          {t.trotzdem}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        {hinweis && (
          <p className="meldung fehler" role="status" data-test="schritte-hinweis">
            {hinweis}
            <KiZustimmenLink text={hinweis} />
          </p>
        )}
        {!fertig && (
          <p className="leise klein" style={{ margin: 0 }}>
            {t.zaehlt}
          </p>
        )}
      </section>

      {fertig && (
        <section className="panel stapel schritte-fertig" role="status" data-test="schritte-fertig">
          <h2 style={{ margin: 0 }}>🎉 {t.geschafft(feste.length, tippsGesamt)}</h2>
          <p style={{ margin: 0 }}>{t.geschafftText}</p>
          <div className="reihe" style={{ gap: 8 }}>
            <button type="button" className="knopf" onClick={nochmal}>
              {t.naechste}
            </button>
            {zurueck && (
              <Link href={zurueck} className="knopf geist">
                {t.zurueck}
              </Link>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
