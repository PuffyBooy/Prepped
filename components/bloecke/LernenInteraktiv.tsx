"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { bloeckeZuText, type Block, type VorhersageBlock } from "@/lib/bloecke";
import { anSeitenchat, START_FRAGE } from "@/lib/tutor-start";
import Ikon from "@/components/Ikon";
import { useSprache } from "@/components/SprachKontext";
import { LayoutAbschnitt } from "./Layouts";
import Md from "./Md";
import { LERNEN_TEXTE, type AndersArt } from "./lernen-texte";
import { unklarAktion } from "@/app/[fach]/[thema]/[bereich]/unklar-aktion";

/**
 * Schalter lernen_interaktiv: „Erst raten, dann aufdecken“ (Layout-Block vorhersage) und der Knopf „Erklär's mir anders“.
 *
 * Die Lernseite (app/[fach]/[thema]/[bereich]/page.tsx, Server) legt den Rahmen <LernenInteraktiv> um die Anzeige:
 *   an    – Schalter an: Vorhersage interaktiv (sonst ein offener Abschnitt mit der Frage als Überschrift)
 *   tutor – nur wenn die Person die KI jetzt nutzen darf (Tutor-Schalter, Eltern-OK unter 14, Schule, nicht „Ansehen als“,
 *           nicht in der Demo/Challenge): Fach und Thema für den Tutor. Sonst null – dann gibt es keine Tutor-Knöpfe.
 *   unklar – Schalter unklar_markieren (nur echte Lernseite, nicht „Ansehen als“/Demo/Challenge): Seite und die Bausteine,
 *           die die Person schon als unklar markiert hat. Dann ersetzt „Unklar?“ den Knopf „Erklär's mir anders“ – auch
 *           ohne KI (dann nur markieren). Unabhängig von `an`.
 *   ganzesBeispiel – Schalter ganzes_beispiel: im „Unklar?“-Menü „Ganzes Beispiel dazu“ (Ereignis prepped-ganzes-beispiel)
 * Ohne Rahmen (Baukasten, Vorschau, Fehlerheft …) ist alles aus. Die Sperren selbst (Tageslimit, Einwilligung, Alter)
 * prüft wie immer die Tutor-API.
 */
type Unklar = { seiteId: number; markiert?: string[] };
type Kontext = { an: boolean; tutor: { fach: string; thema: string } | null; unklar: Unklar | null; ganzesBeispiel: boolean };
const LernenKontext = createContext<Kontext>({ an: false, tutor: null, unklar: null, ganzesBeispiel: false });

export function LernenInteraktiv({
  an,
  tutor,
  unklar = null,
  ganzesBeispiel = false,
  children,
}: Pick<Kontext, "an" | "tutor"> & Partial<Pick<Kontext, "unklar" | "ganzesBeispiel">> & { children: ReactNode }) {
  return <LernenKontext.Provider value={{ an, tutor: an ? tutor : null, unklar, ganzesBeispiel }}>{children}</LernenKontext.Provider>;
}

export function useLernenInteraktiv() {
  return useContext(LernenKontext);
}

/** Startnachricht an den Tutor schicken: Seitenchat, wenn vorhanden, sonst Tutor-Seite (wie components/ErklaerKnopf.tsx) */
function useTutorStarten() {
  const router = useRouter();
  const { tutor } = useLernenInteraktiv();
  return (text: string) => {
    if (!tutor) return;
    const nachricht = text.slice(0, 1990);
    if (anSeitenchat(nachricht, { fach: tutor.fach })) return;
    try {
      sessionStorage.setItem(START_FRAGE, nachricht);
    } catch {}
    router.push(`/tutor?neu=1&fach=${encodeURIComponent(tutor.fach)}`);
  };
}

/* ------------------------------ Erst raten, dann aufdecken ------------------------------ */

/** `immerOffen`: im Baukasten alles zeigen (Frage, Antworten, Inhalt, Erklärung), damit man es bearbeiten kann */
export function Vorhersage({ b, immerOffen = false, children }: { b: Omit<VorhersageBlock, "bloecke" | "id">; immerOffen?: boolean; children: ReactNode }) {
  const { an, tutor } = useLernenInteraktiv();
  const t = LERNEN_TEXTE[useSprache()].vorhersage;
  const antworten = b.antworten.filter((a) => a.trim());
  if (immerOffen)
    return (
      <section className="bk-vorhersage">
        <span className="bk-vorhersage-marke">
          <Ikon name="frage" groesse={15} /> {t.marke}
        </span>
        <h3 className="bk-vorhersage-frage">{b.frage || "…"}</h3>
        {antworten.length > 0 && (
          <ul className="bk-vorhersage-liste">
            {antworten.map((a, i) => (
              <li key={i}>
                {a}
                {i === b.richtig ? " ✓" : ""}
              </li>
            ))}
          </ul>
        )}
        {children}
        {b.erklaerung && (
          <div className="bk-vorhersage-warum">
            <b>{t.warum}</b>
            <Md text={b.erklaerung} />
          </div>
        )}
      </section>
    );
  if (!an)
    return (
      <LayoutAbschnitt titel={b.frage}>
        {children}
        {b.erklaerung && (
          <aside className="bk-kasten bk-info">
            <b className="bk-kasten-titel">{t.warum}</b>
            <Md text={b.erklaerung} />
          </aside>
        )}
      </LayoutAbschnitt>
    );
  return <VorhersageInteraktiv frage={b.frage} antworten={antworten} richtig={b.richtig} erklaerung={b.erklaerung} tutor={Boolean(tutor)}>{children}</VorhersageInteraktiv>;
}

function VorhersageInteraktiv({ frage, antworten, richtig, erklaerung, tutor, children }: { frage: string; antworten: string[]; richtig: number; erklaerung: string; tutor: boolean; children: ReactNode }) {
  const sprache = useSprache();
  const t = LERNEN_TEXTE[sprache].vorhersage;
  const s = LERNEN_TEXTE[sprache].start;
  const basis = useId();
  const [wahl, setWahl] = useState<number | null>(null);
  const [eingabe, setEingabe] = useState("");
  /** null = noch nicht aufgedeckt; "" = „Ich weiß es nicht“ */
  const [vermutung, setVermutung] = useState<string | null>(null);
  const [selbst, setSelbst] = useState("");
  const [selbstFertig, setSelbstFertig] = useState(false);
  const ergebnisRef = useRef<HTMLDivElement>(null);
  const tutorStarten = useTutorStarten();
  const auswahl = antworten.length >= 2;
  const bereit = auswahl ? wahl !== null : eingabe.trim().length > 0;
  const offen = vermutung !== null;

  useEffect(() => {
    if (offen) ergebnisRef.current?.focus();
  }, [offen]);

  const aufdecken = (weissNicht = false) => {
    if (weissNicht) return setVermutung("");
    if (!bereit) return;
    setVermutung(auswahl ? antworten[wahl!] : eingabe.trim());
  };
  const bewertet = offen && auswahl && vermutung !== "" && richtig >= 0 && richtig < antworten.length;
  const stimmt = bewertet && wahl === richtig;

  return (
    <section className="bk-vorhersage" data-offen={offen ? "ja" : "nein"} aria-labelledby={`${basis}-f`}>
      <span className="bk-vorhersage-marke">
        <Ikon name="frage" groesse={15} /> {t.marke}
      </span>
      <h3 className="bk-vorhersage-frage" id={`${basis}-f`}>
        {frage}
      </h3>
      {!offen ? (
        <form
          className="bk-vorhersage-raten"
          onSubmit={(e) => {
            e.preventDefault();
            aufdecken();
          }}
        >
          {auswahl ? (
            <div className="bk-antworten" role="radiogroup" aria-labelledby={`${basis}-f`}>
              {antworten.map((a, i) => (
                <button key={i} type="button" role="radio" aria-checked={wahl === i} className={`bk-antwort${wahl === i ? " gewaehlt" : ""}`} onClick={() => setWahl(i)}>
                  <span className="bk-buchstabe">{String.fromCharCode(65 + i)}</span>
                  <span>{a}</span>
                </button>
              ))}
            </div>
          ) : (
            <label className="bk-vorhersage-eingabe">
              <span>{t.eingabeLabel}</span>
              <textarea rows={2} maxLength={500} value={eingabe} placeholder={t.eingabePlatz} onChange={(e) => setEingabe(e.target.value)} />
            </label>
          )}
          <div className="bk-vorhersage-knoepfe">
            <button type="submit" className="knopf klein" disabled={!bereit} aria-describedby={bereit ? undefined : `${basis}-h`}>
              {t.aufdecken}
            </button>
            <button type="button" className="knopf geist klein" onClick={() => aufdecken(true)}>
              {t.weissNicht}
            </button>
            {!bereit && (
              <span className="leise klein" id={`${basis}-h`}>
                {t.aufdeckenHinweis}
              </span>
            )}
          </div>
        </form>
      ) : (
        <>
          <div ref={ergebnisRef} tabIndex={-1} className={`bk-vorhersage-vermutung${bewertet ? (stimmt ? " richtig" : " falsch") : ""}`} aria-live="polite">
            {vermutung ? (
              <>
                <span className="leise klein">{t.deineVermutung}</span>
                <p>{vermutung}</p>
              </>
            ) : (
              <p className="leise">{t.weissNichtText}</p>
            )}
            {bewertet && <b>{stimmt ? t.richtig : t.falsch(antworten[richtig])}</b>}
          </div>
          <div className="bk-vorhersage-inhalt">{children}</div>
          {erklaerung && (
            <div className="bk-vorhersage-warum">
              <b>{t.warum}</b>
              <Md text={erklaerung} />
            </div>
          )}
          <div className="bk-vorhersage-selbst">
            {selbstFertig ? (
              <p className="klein">{t.selbstFertig}</p>
            ) : (
              <label className="bk-vorhersage-eingabe">
                <span>{t.selbstFrage}</span>
                <textarea rows={2} maxLength={500} value={selbst} placeholder={t.selbstPlatz} onChange={(e) => setSelbst(e.target.value)} />
              </label>
            )}
            <div className="bk-vorhersage-knoepfe">
              {!selbstFertig && (
                <button type="button" className="knopf geist klein" disabled={!selbst.trim()} onClick={() => setSelbstFertig(true)}>
                  {t.selbstOk}
                </button>
              )}
              {tutor && (
                <button
                  type="button"
                  className="knopf geist klein"
                  onClick={() => tutorStarten(s.vorhersage(frage, [vermutung || s.keineVermutung, selbst.trim()].filter(Boolean).join(" – "), erklaerung.slice(0, 900)))}
                >
                  <Ikon name="tutor" groesse={15} /> {t.tutor}
                </button>
              )}
              <button
                type="button"
                className="knopf geist klein"
                onClick={() => {
                  setVermutung(null);
                  setWahl(null);
                  setEingabe("");
                  setSelbst("");
                  setSelbstFertig(false);
                }}
              >
                {t.nochmal}
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

/* ------------------------------ Erklär's mir anders ------------------------------ */

/** Bausteine mit „Erklär's mir anders“ (keine Überschriften, Layouts, Medien oder reinen Abfragen) */
const ANDERS_TYPEN = new Set<Block["typ"]>(["text", "kasten", "funktion", "graph", "rechenweg", "aufgaben", "kette", "kreislauf"]);
const ARTEN: AndersArt[] = ["vergleich", "alltag", "einfacher", "zeichnung"];

/** Inhalt eines Bausteins als kurzer Text für den Tutor; bei Übungen ohne Lösungen */
function andersInhalt(b: Block): string {
  const text = b.typ === "aufgaben" ? [b.titel, ...b.aufgaben.map((a, i) => `${i + 1}. ${a.frage}`)].filter(Boolean).join("\n") : bloeckeZuText([b]);
  const sauber = text.replace(/\n{3,}/g, "\n\n").trim();
  return sauber.length > 1100 ? `${sauber.slice(0, 1100)} …` : sauber;
}

/** Startnachricht an den Tutor für eine Art von „Anders erklären“ */
function andersNachricht(b: Block, art: AndersArt, t: (typeof LERNEN_TEXTE)["de"]["anders"], s: (typeof LERNEN_TEXTE)["de"]["start"]) {
  const teile = [`${s.anfang} – ${t.arten[art]}`, s.verstehe, `"""\n${andersInhalt(b)}\n"""`, s.wunsch[art], ...(b.typ === "aufgaben" ? [s.keineLoesung] : []), s.schluss];
  return teile.join("\n");
}

/** Hat der Baustein genug Inhalt für den Knopf? (kurze Sätze bekommen keinen) */
function lohntSich(b: Block) {
  if (!ANDERS_TYPEN.has(b.typ)) return false;
  if (b.typ === "text") return b.md.trim().length >= 80;
  if (b.typ === "kasten") return b.md.trim().length >= 20;
  return true;
}

/**
 * Legt den Knopf „Erklär's mir anders“ unter den Baustein – nur auf der Lernseite und nur, wenn die KI erlaubt ist.
 * Mit Schalter unklar_markieren stattdessen „Unklar?“ (auch ohne KI).
 */
export function MitErklaerAnders({ b, children }: { b: Block; children: ReactNode }) {
  const { tutor, unklar } = useLernenInteraktiv();
  if (unklar && b.id && lohntSich(b))
    return (
      <div className="bk-anders bk-unklar">
        {children}
        <UnklarKnopf b={b} blockId={b.id} unklar={unklar} />
      </div>
    );
  if (!tutor || !lohntSich(b)) return children;
  return (
    <div className="bk-anders">
      {children}
      <ErklaerAnders b={b} />
    </div>
  );
}

function ErklaerAnders({ b }: { b: Block }) {
  const sprache = useSprache();
  const t = LERNEN_TEXTE[sprache].anders;
  const s = LERNEN_TEXTE[sprache].start;
  const [offen, setOffen] = useState(false);
  const basis = useId();
  const rahmenRef = useRef<HTMLDivElement>(null);
  const knopfRef = useRef<HTMLButtonElement>(null);
  const tutorStarten = useTutorStarten();

  useEffect(() => {
    if (!offen) return;
    rahmenRef.current?.querySelector<HTMLButtonElement>("[role=menuitem]")?.focus();
    const weg = (e: PointerEvent) => {
      if (!rahmenRef.current?.contains(e.target as Node)) setOffen(false);
    };
    document.addEventListener("pointerdown", weg);
    return () => document.removeEventListener("pointerdown", weg);
  }, [offen]);

  const waehlen = (art: AndersArt) => {
    setOffen(false);
    tutorStarten(andersNachricht(b, art, t, s));
  };

  return (
    <div
      className="bk-anders-rahmen"
      ref={rahmenRef}
      onKeyDown={(e) => {
        if (!offen) return;
        const punkte = [...(rahmenRef.current?.querySelectorAll<HTMLButtonElement>("[role=menuitem]") ?? [])];
        const i = punkte.indexOf(document.activeElement as HTMLButtonElement);
        if (e.key === "Escape") {
          e.preventDefault();
          setOffen(false);
          knopfRef.current?.focus();
        } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          punkte[(i + (e.key === "ArrowDown" ? 1 : punkte.length - 1)) % punkte.length]?.focus();
        }
      }}
    >
      <button
        ref={knopfRef}
        type="button"
        className="bk-anders-knopf"
        title={t.titel}
        aria-haspopup="menu"
        aria-expanded={offen}
        aria-controls={`${basis}-m`}
        onClick={() => setOffen((o) => !o)}
      >
        <Ikon name="tutor" groesse={15} />
        <span>{t.knopf}</span>
      </button>
      {offen && (
        <div className="bk-anders-menue" role="menu" id={`${basis}-m`} aria-label={t.menue}>
          <span className="bk-anders-menue-titel" aria-hidden>
            {t.menue}
          </span>
          {ARTEN.map((art) => (
            <button key={art} type="button" role="menuitem" onClick={() => waehlen(art)}>
              {t.arten[art]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------ Unklar? ------------------------------ */

/**
 * Schalter unklar_markieren: kleiner, ruhiger Knopf „Unklar?“ statt „Erklär's mir anders“. Ein Klick speichert die
 * Markierung (einmal pro Person/Seite/Baustein, app/[fach]/[thema]/[bereich]/unklar-aktion.ts) und öffnet ein kleines
 * Menü: Dank + „Rückgängig“; mit KI darunter die Arten von „Anders erklären“, mit Schalter ganzes_beispiel „Ganzes
 * Beispiel dazu“ (Ereignis prepped-ganzes-beispiel mit dem Text des Bausteins).
 */
function UnklarKnopf({ b, blockId, unklar }: { b: Block; blockId: string; unklar: Unklar }) {
  const sprache = useSprache();
  const t = LERNEN_TEXTE[sprache].unklar;
  const a = LERNEN_TEXTE[sprache].anders;
  const s = LERNEN_TEXTE[sprache].start;
  const { tutor, ganzesBeispiel } = useLernenInteraktiv();
  const [markiert, setMarkiert] = useState(() => Boolean(unklar.markiert?.includes(blockId)));
  const [offen, setOffen] = useState(false);
  const [fehler, setFehler] = useState(false);
  const basis = useId();
  const rahmenRef = useRef<HTMLDivElement>(null);
  const knopfRef = useRef<HTMLButtonElement>(null);
  const tutorStarten = useTutorStarten();

  useEffect(() => {
    if (!offen) return;
    rahmenRef.current?.querySelector<HTMLButtonElement>(".bk-unklar-menue button")?.focus();
    const weg = (e: PointerEvent) => {
      if (!rahmenRef.current?.contains(e.target as Node)) setOffen(false);
    };
    document.addEventListener("pointerdown", weg);
    return () => document.removeEventListener("pointerdown", weg);
  }, [offen]);

  // nacheinander speichern: „Rückgängig“ gleich nach dem Markieren darf das Markieren nicht überholen
  const kette = useRef<Promise<unknown>>(Promise.resolve());
  const speichern = (an: boolean) => {
    setFehler(false);
    setMarkiert(an);
    const schritt = kette.current.then(() => unklarAktion(unklar.seiteId, blockId, an).catch(() => ({ ok: false })));
    kette.current = schritt;
    void schritt.then((r) => {
      if (r.ok || kette.current !== schritt) return;
      setMarkiert(!an);
      setFehler(true);
    });
  };

  const klick = () => {
    if (offen) return setOffen(false);
    setOffen(true);
    // schon markiert: nichts Neues speichern, nur das Menü
    if (!markiert) speichern(true);
  };

  const schliessen = () => {
    setOffen(false);
    knopfRef.current?.focus();
  };

  return (
    <div
      className="bk-anders-rahmen"
      ref={rahmenRef}
      onKeyDown={(e) => {
        if (!offen) return;
        const punkte = [...(rahmenRef.current?.querySelectorAll<HTMLButtonElement>(".bk-unklar-menue button") ?? [])];
        const i = punkte.indexOf(document.activeElement as HTMLButtonElement);
        if (e.key === "Escape") {
          e.preventDefault();
          schliessen();
        } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          punkte[(i + (e.key === "ArrowDown" ? 1 : punkte.length - 1)) % punkte.length]?.focus();
        }
      }}
    >
      <button
        ref={knopfRef}
        type="button"
        className="bk-anders-knopf bk-unklar-knopf"
        data-markiert={markiert ? "ja" : "nein"}
        title={markiert ? t.titelMarkiert : t.titel}
        aria-haspopup="dialog"
        aria-expanded={offen}
        aria-controls={`${basis}-m`}
        onClick={klick}
      >
        <Ikon name={markiert ? "haken" : "frage"} groesse={15} />
        <span>{markiert ? t.markiert : t.knopf}</span>
      </button>
      {offen && (
        <div className="bk-anders-menue bk-unklar-menue" role="dialog" id={`${basis}-m`} aria-label={t.menue}>
          <div className="bk-unklar-kopf">
            <p role="status">{fehler ? t.fehler : markiert ? t.danke : ""}</p>
            {markiert && (
              <button
                type="button"
                className="bk-unklar-rueck"
                onClick={() => {
                  speichern(false);
                  schliessen();
                }}
              >
                {t.rueckgaengig}
              </button>
            )}
          </div>
          {tutor && (
            <div role="group" aria-label={a.menue} className="bk-unklar-gruppe">
              <span className="bk-anders-menue-titel" aria-hidden>
                {t.anders}
              </span>
              {ARTEN.map((art) => (
                <button
                  key={art}
                  type="button"
                  onClick={() => {
                    setOffen(false);
                    tutorStarten(andersNachricht(b, art, a, s));
                  }}
                >
                  {a.arten[art]}
                </button>
              ))}
            </div>
          )}
          {ganzesBeispiel && (
            <button
              type="button"
              className="bk-unklar-beispiel"
              onClick={() => {
                setOffen(false);
                window.dispatchEvent(new CustomEvent("prepped-ganzes-beispiel", { detail: { kontext: andersInhalt(b) } }));
              }}
            >
              <Ikon name="formel" groesse={15} /> {t.ganzesBeispiel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
