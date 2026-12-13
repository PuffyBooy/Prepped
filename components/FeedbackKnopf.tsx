"use client";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import Ikon, { type IkonName } from "@/components/Ikon";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/components/kleine-texte";

const TEXT_MAX = 2000;
const BILD_MAX_MB = 5;
const BILD_ARTEN = "image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp";
const EREIGNIS = "prepped:feedback";

export type FeedbackArt = "idee" | "fehler" | "lob";
// Name, Frage und Beispiel stehen in components/kleine-texte.ts (feedback.arten)
const ARTEN: { art: FeedbackArt; ikon: IkonName }[] = [
  { art: "idee", ikon: "wuensche" },
  { art: "fehler", ikon: "kaefer" },
  { art: "lob", ikon: "herz" },
];

/** Öffnet den Feedback-Dialog von woanders (Fußzeile „Feedback & Wünsche“, Kachel „Dein Wunsch“ in der Mitgliedschaft) */
export function feedbackOeffnen(art: FeedbackArt = "idee") {
  window.dispatchEvent(new CustomEvent(EREIGNIS, { detail: { art } }));
}

/** Link „Feedback & Wünsche“ in der Fußzeile der App */
export function FeedbackLink() {
  const t = TEXTE[useSprache()].feedback;
  return (
    <button type="button" className="link-knopf fusszeile-feedback" onClick={() => feedbackOeffnen("idee")}>
      <Ikon name="wuensche" groesse={15} />
      {t.link}
    </button>
  );
}

/**
 * Etappe 3c, neu in Etappe 6.3: Knopf „Feedback“ unten rechts (nur, wenn der Schalter feedback_knopf für die Person an ist –
 * das prüft das Root-Layout). Am Computer ein Dialog unten rechts, am Handy ein Blatt von unten (Knopf dort rund über der
 * Leiste). Idee / Fehler / Lob, Text (Pflicht) und optional ein Bild. Seite und Bildschirmbreite gehen automatisch mit,
 * Gerät/Browser liest der Server grob aus dem User-Agent (POST /api/feedback, lib/feedback.ts) → Admin → Feedback.
 */
/** bild: Bild anhängen erlaubt (nicht für Schüler:innen ohne „mindestens 14“, app/layout.tsx) */
export default function FeedbackKnopf({ bild: bildErlaubt = true }: { bild?: boolean }) {
  const t = TEXTE[useSprache()].feedback;
  const m = useMeldung();
  const pfad = usePathname();
  const [offen, setOffen] = useState(false);
  const [art, setArt] = useState<FeedbackArt>("idee");
  const [text, setText] = useState("");
  const [bild, setBild] = useState<File | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const feld = useRef<HTMLTextAreaElement>(null);
  const dateiFeld = useRef<HTMLInputElement>(null);
  const knopf = useRef<HTMLButtonElement>(null);
  const fenster = useRef<HTMLDivElement>(null);
  const titelId = useId();
  const gewaehlt = t.arten[art];

  function schliessen() {
    setOffen(false);
    knopf.current?.focus();
  }

  // von außen öffnen (Fußzeile, Mitgliedschaft)
  useEffect(() => {
    const auf = (e: Event) => {
      const a = (e as CustomEvent<{ art?: FeedbackArt }>).detail?.art;
      if (a && ARTEN.some((x) => x.art === a)) setArt(a);
      setMeldung((m) => (m?.ok ? null : m));
      setOffen(true);
    };
    window.addEventListener(EREIGNIS, auf);
    return () => window.removeEventListener(EREIGNIS, auf);
  }, []);

  useEffect(() => {
    if (!offen) return;
    feld.current?.focus();
    const taste = (e: KeyboardEvent) => {
      if (e.key === "Escape") schliessen();
      // Tab bleibt im Dialog
      if (e.key === "Tab" && fenster.current) {
        const ziele = fenster.current.querySelectorAll<HTMLElement>("button:not([disabled]), textarea, input, [href]");
        if (!ziele.length) return;
        const erstes = ziele[0];
        const letztes = ziele[ziele.length - 1];
        if (e.shiftKey && document.activeElement === erstes) {
          e.preventDefault();
          letztes.focus();
        } else if (!e.shiftKey && document.activeElement === letztes) {
          e.preventDefault();
          erstes.focus();
        }
      }
    };
    document.addEventListener("keydown", taste);
    return () => document.removeEventListener("keydown", taste);
  }, [offen]);

  function bildWaehlen(f: File | null) {
    setMeldung(null);
    if (!f) return setBild(null);
    if (!/^image\/(png|jpeg|webp)$/.test(f.type) && !/\.(png|jpe?g|webp)$/i.test(f.name)) {
      setMeldung({ ok: false, text: t.nurBilder });
      if (dateiFeld.current) dateiFeld.current.value = "";
      return setBild(null);
    }
    if (f.size > BILD_MAX_MB * 1024 * 1024) {
      setMeldung({ ok: false, text: t.zuGross(BILD_MAX_MB) });
      if (dateiFeld.current) dateiFeld.current.value = "";
      return setBild(null);
    }
    setBild(f);
  }

  async function senden(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || laeuft) return;
    setLaeuft(true);
    setMeldung(null);
    const daten = new FormData();
    daten.set("text", text.trim());
    daten.set("art", art);
    daten.set("seite", pfad || window.location.pathname);
    daten.set("breite", String(window.innerWidth));
    if (bild) daten.set("bild", bild);
    try {
      const r = await fetch("/api/feedback", { method: "POST", body: daten });
      const j = (await r.json().catch(() => null)) as { ok?: boolean; text?: string } | null;
      if (r.ok && j?.ok) {
        setText("");
        setBild(null);
        if (dateiFeld.current) dateiFeld.current.value = "";
        setMeldung({ ok: true, text: t.danke });
      } else {
        setMeldung({ ok: false, text: m(j?.text) || t.nichtGeklappt });
      }
    } catch {
      setMeldung({ ok: false, text: t.keineVerbindung });
    }
    setLaeuft(false);
  }

  return (
    <>
      <button
        ref={knopf}
        type="button"
        className={`feedback-knopf${offen ? " offen" : ""}`}
        aria-expanded={offen}
        aria-haspopup="dialog"
        aria-label={t.knopf}
        onClick={() => {
          setOffen((o) => !o);
          if (meldung?.ok) setMeldung(null);
        }}
        title={t.knopfTitel}
      >
        <Ikon name="tutor" groesse={18} />
        <span className="feedback-knopf-text">{t.knopf}</span>
      </button>
      {offen && (
        <>
          <div className="feedback-schleier" onClick={schliessen} aria-hidden="true" />
          <div ref={fenster} className="feedback-fenster" role="dialog" aria-modal="true" aria-labelledby={titelId}>
            <div className="feedback-kopf">
              <div>
                <h2 id={titelId}>{t.titel}</h2>
                <p>{t.unterTitel}</p>
              </div>
              <button type="button" className="feedback-zu" aria-label={t.schliessen} onClick={schliessen}>
                <Ikon name="schliessen" groesse={17} />
              </button>
            </div>
            {meldung?.ok ? (
              <div className="feedback-danke">
                <p className="meldung ok" role="status">
                  {meldung.text}
                </p>
                <button type="button" className="knopf geist klein" onClick={() => setMeldung(null)}>
                  {t.nochEtwas}
                </button>
              </div>
            ) : (
              <form onSubmit={senden} className="feedback-formular">
                <div className="feedback-arten" role="radiogroup" aria-label={t.worum}>
                  {ARTEN.map((a) => (
                    <button
                      key={a.art}
                      type="button"
                      role="radio"
                      aria-checked={art === a.art}
                      className={`feedback-art ${a.art}${art === a.art ? " an" : ""}`}
                      data-art={a.art}
                      onClick={() => setArt(a.art)}
                    >
                      <Ikon name={a.ikon} groesse={22} />
                      {t.arten[a.art].name}
                    </button>
                  ))}
                </div>
                <textarea
                  ref={feld}
                  id={`${titelId}-text`}
                  name="text"
                  aria-label={gewaehlt.frage}
                  maxLength={TEXT_MAX}
                  required
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={gewaehlt.beispiel}
                />
                <div className="feedback-zeichen">
                  <span>{gewaehlt.frage}</span>
                  <span>
                    {text.length} / {TEXT_MAX}
                  </span>
                </div>
                {bildErlaubt && (
                <label className="feedback-anhang" htmlFor={`${titelId}-bild`}>
                  <span className="feedback-anhang-bild" aria-hidden="true">
                    <Ikon name="bild" groesse={20} />
                  </span>
                  <span>
                    <b>{bild ? bild.name : t.anhaengen}</b>
                    <small>{bild ? t.nurDu : t.freiwillig(BILD_MAX_MB)}</small>
                  </span>
                  {bild ? (
                    <button
                      type="button"
                      className="feedback-anhang-weg"
                      onClick={(e) => {
                        e.preventDefault();
                        bildWaehlen(null);
                        if (dateiFeld.current) dateiFeld.current.value = "";
                      }}
                    >
                      {t.entfernen}
                    </button>
                  ) : (
                    <span className="feedback-anhang-wahl">{t.auswaehlen}</span>
                  )}
                  <input ref={dateiFeld} id={`${titelId}-bild`} name="bild" type="file" accept={BILD_ARTEN} className="sr-only" onChange={(e) => bildWaehlen(e.target.files?.[0] ?? null)} />
                </label>
                )}
                {meldung && !meldung.ok && (
                  <p className="meldung fehler klein" role="alert">
                    {meldung.text}
                  </p>
                )}
                <div className="feedback-unten">
                  <small>{t.mitgeschickt}</small>
                  <button type="submit" className="knopf lime" disabled={laeuft || !text.trim()}>
                    <Ikon name="pfeil" groesse={18} />
                    {laeuft ? t.sendet : t.abschicken}
                  </button>
                </div>
              </form>
            )}
          </div>
        </>
      )}
    </>
  );
}
