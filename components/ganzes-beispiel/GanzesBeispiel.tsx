"use client";

import "./ganzes-beispiel.css";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ganzesBeispielErstellen } from "@/app/ganzes-beispiel-aktion";
import Md from "@/components/bloecke/Md";
import Ikon from "@/components/Ikon";
import { useSprache } from "@/components/SprachKontext";
import { GANZES_BEISPIEL_EREIGNIS, kontextKuerzen, type Beispiel, type BeispielFehlerArt } from "@/lib/ganzes-beispiel";
import { schrittePfad } from "@/lib/schritt-loesen";
import { BEISPIEL_TEXTE } from "./texte";
import { KiJetztZustimmen } from "@/components/KiZustimmen";

export { ganzesBeispielOeffnen } from "@/lib/ganzes-beispiel";

type Zustand =
  | { art: "zu" }
  | { art: "laden" }
  | { art: "fehler"; fehler: BeispielFehlerArt; text?: string }
  | { art: "da"; beispiel: Beispiel };

/** Diese Sätze vom Server sind genauer als unsere (Eltern-Mail offen, Kostenbremse …) – nur auf Deutsch vorhanden */
const SERVER_TEXT: BeispielFehlerArt[] = ["eltern", "limit", "bremse"];

function ruhig() {
  return typeof window !== "undefined" && (window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.bewegung === "ruhig");
}

/**
 * „Ganzes Beispiel durchrechnen“ (Schalter ganzes_beispiel): EIN Knopf am Ende des Seiteninhalts der Lernseite
 * (app/[fach]/[thema]/[bereich]/page.tsx legt ihn nur hin, wenn Schalter an und die Person die KI darf). Klick → die
 * KI erstellt ein typisches Beispiel (app/ganzes-beispiel-aktion.ts) → Karte mit Angabe, Schritten zum Aufdecken
 * („Warum?“ pro Schritt), am Ende Ergebnis, „Darauf achten“ und „Jetzt du“.
 *
 * Hört auf das Ereignis "prepped-ganzes-beispiel" (detail.kontext = Text eines Abschnitts, lib/ganzes-beispiel.ts):
 * dann gibt es ein Beispiel zu diesem Abschnitt, und die Seite scrollt zur Karte.
 */
export default function GanzesBeispiel({ bereichId, schrittLoesen }: { bereichId: string; schrittLoesen: boolean }) {
  const sprache = useSprache();
  const t = BEISPIEL_TEXTE[sprache];
  const basis = useId();
  const [zustand, setZustand] = useState<Zustand>({ art: "zu" });
  const [kontext, setKontext] = useState("");
  const [gezeigt, setGezeigt] = useState(0);
  const [warumOffen, setWarumOffen] = useState<Set<number>>(new Set());
  const rahmenRef = useRef<HTMLDivElement>(null);
  const titelRef = useRef<HTMLHeadingElement>(null);
  const knopfRef = useRef<HTMLButtonElement>(null);
  const schritteRef = useRef<HTMLOListElement>(null);
  const anfrage = useRef(0);
  const fokusNach = useRef<"titel" | number | null>(null);

  const holen = useCallback(
    async (opt: { kontext: string; bisher?: string }) => {
      const nr = ++anfrage.current;
      setKontext(opt.kontext);
      setZustand({ art: "laden" });
      setGezeigt(0);
      setWarumOffen(new Set());
      let r: Awaited<ReturnType<typeof ganzesBeispielErstellen>>;
      try {
        r = await ganzesBeispielErstellen({ bereichId, kontext: opt.kontext, bisher: opt.bisher ?? "" });
      } catch {
        r = { ok: false, art: "ki" };
      }
      if (nr !== anfrage.current) return;
      if (r.ok) {
        fokusNach.current = "titel";
        setZustand({ art: "da", beispiel: r.beispiel });
      } else setZustand({ art: "fehler", fehler: r.art, text: r.text });
    },
    [bereichId],
  );

  // Ereignis aus einem Abschnitt (z. B. Menü „Unklar?“): Beispiel dazu holen und hinscrollen
  useEffect(() => {
    const hoeren = (e: Event) => {
      const roh = (e as CustomEvent<{ kontext?: unknown }>).detail?.kontext;
      const k = typeof roh === "string" ? kontextKuerzen(roh) : "";
      void holen({ kontext: k });
      requestAnimationFrame(() => rahmenRef.current?.scrollIntoView({ behavior: ruhig() ? "auto" : "smooth", block: "start" }));
    };
    window.addEventListener(GANZES_BEISPIEL_EREIGNIS, hoeren);
    return () => window.removeEventListener(GANZES_BEISPIEL_EREIGNIS, hoeren);
  }, [holen]);

  // Fokus nach dem Laden auf den Titel, nach „Nächster Schritt“ auf den neuen Schritt
  useEffect(() => {
    const ziel = fokusNach.current;
    if (ziel === null) return;
    fokusNach.current = null;
    if (ziel === "titel") titelRef.current?.focus();
    else schritteRef.current?.querySelector<HTMLElement>(`[data-nr="${ziel}"]`)?.focus();
  }, [zustand, gezeigt]);

  const schliessen = () => {
    anfrage.current++;
    setZustand({ art: "zu" });
    requestAnimationFrame(() => knopfRef.current?.focus());
  };

  if (zustand.art === "zu")
    return (
      <div className="gb-rahmen" ref={rahmenRef} data-test="ganzes-beispiel">
        <button ref={knopfRef} type="button" className="knopf geist klein gb-knopf" title={t.knopfTitel} onClick={() => void holen({ kontext: "" })}>
          <Ikon name="liste" groesse={16} />
          {t.knopf}
        </button>
      </div>
    );

  const b = zustand.art === "da" ? zustand.beispiel : null;
  const fertig = b ? gezeigt >= b.schritte.length : false;

  return (
    <div className="gb-rahmen" ref={rahmenRef} data-test="ganzes-beispiel">
      <section className="gb-karte" aria-labelledby={`${basis}-t`} aria-busy={zustand.art === "laden"} data-zustand={zustand.art}>
        <div className="gb-kopf">
          <span className="gb-marke">
            <Ikon name="liste" groesse={15} /> {t.marke}
          </span>
          <button type="button" className="gb-zu" aria-label={t.schliessen} title={t.schliessen} onClick={schliessen}>
            <Ikon name="schliessen" groesse={16} />
          </button>
        </div>
        {kontext && (
          <p className="gb-passend leise klein">
            {t.passend} „{kontext.length > 90 ? `${kontext.slice(0, 88).trim()} …` : kontext}“
          </p>
        )}

        {zustand.art === "laden" && (
          <p className="gb-laden" role="status" id={`${basis}-t`}>
            <span className="gb-punkt" aria-hidden />
            {t.laden}
          </p>
        )}

        {zustand.art === "fehler" && (
          <div className="gb-fehler" role="status" id={`${basis}-t`} data-fehler={zustand.fehler}>
            <p>{sprache === "de" && zustand.text && SERVER_TEXT.includes(zustand.fehler) ? zustand.text : t.fehler[zustand.fehler]}</p>
            <div className="gb-knoepfe">
              {zustand.fehler === "einwilligung" && (
                <KiJetztZustimmen className="knopf klein" />
              )}
              {zustand.fehler === "eltern" && (
                <Link className="knopf geist klein" href="/konto">
                  {t.zumKonto}
                </Link>
              )}
              {(zustand.fehler === "ki" || zustand.fehler === "bremse") && (
                <button type="button" className="knopf geist klein" onClick={() => void holen({ kontext })}>
                  {t.nochmal}
                </button>
              )}
            </div>
          </div>
        )}

        {b && (
          <>
            <h3 className="gb-titel" id={`${basis}-t`} ref={titelRef} tabIndex={-1}>
              {b.titel || t.marke}
            </h3>
            <div className="gb-angabe" data-test="gb-angabe">
              <span className="gb-etikett">{t.angabe}</span>
              <Md text={b.angabe} kiAntwort />
            </div>

            {b.schritte.length > 0 && (
              <ol className="gb-schritte" ref={schritteRef} aria-label={t.stand(gezeigt, b.schritte.length)}>
                {b.schritte.slice(0, gezeigt).map((s, i) => {
                  const offen = warumOffen.has(i);
                  return (
                    <li key={i} className="gb-schritt" data-nr={i} tabIndex={-1}>
                      <span className="gb-nr" aria-hidden>
                        {i + 1}
                      </span>
                      <div className="gb-schritt-inhalt">
                        <span className="sr-only">{t.schritt(i + 1)}: </span>
                        <div className="gb-tun">
                          <Md text={s.tun} kiAntwort />
                        </div>
                        {s.warum && (
                          <>
                            <button
                              type="button"
                              className="gb-warum-knopf"
                              aria-expanded={offen}
                              aria-controls={`${basis}-w${i}`}
                              onClick={() =>
                                setWarumOffen((alt) => {
                                  const neu = new Set(alt);
                                  if (neu.has(i)) neu.delete(i);
                                  else neu.add(i);
                                  return neu;
                                })
                              }
                            >
                              {t.warum}
                              <Ikon name="runter" groesse={14} />
                            </button>
                            <div className="gb-warum" id={`${basis}-w${i}`} hidden={!offen}>
                              <Md text={s.warum} kiAntwort />
                            </div>
                          </>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}

            {!fertig && (
              <div className="gb-knoepfe">
                <button
                  type="button"
                  className="knopf klein"
                  onClick={() => {
                    fokusNach.current = gezeigt;
                    setGezeigt((g) => g + 1);
                  }}
                >
                  {gezeigt === 0 ? t.ersterSchritt : t.naechster}
                </button>
                <button
                  type="button"
                  className="knopf geist klein"
                  onClick={() => {
                    fokusNach.current = gezeigt;
                    setGezeigt(b.schritte.length);
                  }}
                >
                  {t.alle}
                </button>
                <span className="leise klein" aria-live="polite">
                  {t.stand(gezeigt, b.schritte.length)}
                </span>
              </div>
            )}

            {fertig && (
              <div className="gb-ende" data-test="gb-ende">
                {b.ergebnis && (
                  <div className="gb-box gb-ergebnis">
                    <span className="gb-etikett">{t.ergebnis}</span>
                    <Md text={b.ergebnis} kiAntwort />
                  </div>
                )}
                {b.achtung && (
                  <div className="gb-box gb-achtung">
                    <span className="gb-etikett">
                      <Ikon name="warnung" groesse={14} /> {t.achtung}
                    </span>
                    <Md text={b.achtung} kiAntwort />
                  </div>
                )}
                {b.jetztDu && (
                  <div className="gb-box gb-jetzt" data-test="gb-jetzt">
                    <span className="gb-etikett">{t.jetztDu}</span>
                    <span className="leise klein">{t.jetztDuText}</span>
                    <Md text={b.jetztDu} kiAntwort />
                  </div>
                )}
                <div className="gb-knoepfe">
                  {b.jetztDu && schrittLoesen && (
                    <Link className="knopf klein" href={schrittePfad({ aufgabe: b.jetztDu })} data-test="gb-schritt-loesen">
                      {t.schrittLoesen}
                    </Link>
                  )}
                  <button type="button" className="knopf geist klein" onClick={() => void holen({ kontext, bisher: b.angabe })}>
                    {t.anderes}
                  </button>
                </div>
              </div>
            )}
            <p className="gb-ki leise klein">{t.kiHinweis}</p>
          </>
        )}
      </section>
    </div>
  );
}
