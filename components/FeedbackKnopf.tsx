"use client";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import Ikon from "@/components/Ikon";

const TEXT_MAX = 2000;
const BILD_MAX_MB = 5;
const BILD_ARTEN = "image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp";

/**
 * Etappe 3c: Knopf „Feedback“ unten rechts (nur, wenn der Schalter feedback_knopf für die Person an ist – das prüft das
 * Root-Layout). Öffnet ein kleines Formular: Text (Pflicht) und optional ein Bild. Seite und Bildschirmbreite gehen
 * automatisch mit, Gerät/Browser liest der Server grob aus dem User-Agent (POST /api/feedback, lib/feedback.ts).
 * Sitzt über dem Tutor-Knopf und am Handy über der Leiste unten (CSS .feedback-knopf).
 */
export default function FeedbackKnopf() {
  const pfad = usePathname();
  const [offen, setOffen] = useState(false);
  const [text, setText] = useState("");
  const [bild, setBild] = useState<File | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const feld = useRef<HTMLTextAreaElement>(null);
  const dateiFeld = useRef<HTMLInputElement>(null);
  const knopf = useRef<HTMLButtonElement>(null);
  const titelId = useId();

  useEffect(() => {
    if (!offen) return;
    feld.current?.focus();
    const taste = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOffen(false);
        knopf.current?.focus();
      }
    };
    document.addEventListener("keydown", taste);
    return () => document.removeEventListener("keydown", taste);
  }, [offen]);

  function bildWaehlen(f: File | null) {
    setMeldung(null);
    if (!f) return setBild(null);
    if (!/^image\/(png|jpeg|webp)$/.test(f.type) && !/\.(png|jpe?g|webp)$/i.test(f.name)) {
      setMeldung({ ok: false, text: "Nur Bilder als PNG, JPEG oder WebP." });
      if (dateiFeld.current) dateiFeld.current.value = "";
      return setBild(null);
    }
    if (f.size > BILD_MAX_MB * 1024 * 1024) {
      setMeldung({ ok: false, text: `Das Bild ist zu groß (höchstens ${BILD_MAX_MB} MB).` });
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
        setMeldung({ ok: true, text: "Danke! Dein Feedback ist angekommen." });
      } else {
        setMeldung({ ok: false, text: j?.text || "Das hat nicht geklappt. Bitte versuch es nochmal." });
      }
    } catch {
      setMeldung({ ok: false, text: "Keine Verbindung. Bitte versuch es nochmal." });
    }
    setLaeuft(false);
  }

  return (
    <>
      <button
        ref={knopf}
        type="button"
        className="feedback-knopf"
        aria-expanded={offen}
        aria-haspopup="dialog"
        onClick={() => {
          setOffen((o) => !o);
          if (meldung?.ok) setMeldung(null);
        }}
        title="Feedback geben: Was klappt, was nicht?"
      >
        <Ikon name="tutor" groesse={16} /> Feedback
      </button>
      {offen && (
        <div className="feedback-fenster" role="dialog" aria-labelledby={titelId}>
          <div className="feedback-kopf">
            <b id={titelId}>Feedback geben</b>
            <button
              type="button"
              className="feedback-zu"
              aria-label="Schließen"
              onClick={() => {
                setOffen(false);
                knopf.current?.focus();
              }}
            >
              ×
            </button>
          </div>
          {meldung?.ok ? (
            <p className="meldung ok" role="status">
              {meldung.text}
            </p>
          ) : (
            <form onSubmit={senden} className="stapel" style={{ gap: 8 }}>
              <label className="klein" htmlFor={`${titelId}-text`}>
                Was ist dir aufgefallen? Was klappt, was fehlt?
              </label>
              <textarea
                ref={feld}
                id={`${titelId}-text`}
                name="text"
                className="eingabe"
                rows={5}
                maxLength={TEXT_MAX}
                required
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Zum Beispiel: Beim Speichern passiert nichts."
              />
              <span className="leise klein" style={{ textAlign: "right" }}>
                {text.length}/{TEXT_MAX}
              </span>
              <label className="klein" htmlFor={`${titelId}-bild`}>
                Bildschirmfoto (freiwillig, PNG/JPEG/WebP, höchstens {BILD_MAX_MB} MB)
              </label>
              <input ref={dateiFeld} id={`${titelId}-bild`} name="bild" type="file" accept={BILD_ARTEN} className="klein" onChange={(e) => bildWaehlen(e.target.files?.[0] ?? null)} />
              <p className="leise klein" style={{ margin: 0 }}>
                Mitgeschickt werden die Seite ({pfad}) und dein Gerät/Browser.
              </p>
              {meldung && !meldung.ok && (
                <p className="meldung fehler klein" role="alert">
                  {meldung.text}
                </p>
              )}
              <button type="submit" className="knopf" disabled={laeuft || !text.trim()}>
                {laeuft ? "Sendet …" : "Abschicken"}
              </button>
            </form>
          )}
        </div>
      )}
    </>
  );
}
