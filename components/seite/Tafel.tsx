"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import Ikon from "@/components/Ikon";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import { useSprache } from "@/components/SprachKontext";
import { BlockAnzeige, type MaterialInfo } from "@/components/bloecke/BloeckeAnzeige";
import Md from "@/components/bloecke/Md";
import type { SeitenBlock } from "@/lib/bloecke";
import type { Sprachdatei } from "@/lib/sprache";
import { tafelAnfang, tafelDauer, tafelSchritte, type TafelSchritt } from "@/lib/tafel";
import "./tafel.css";

/**
 * Tafel-Modus (Schalter tafel_modus): die Erklärung einer Lernseite baut sich Schritt für Schritt auf wie an der Tafel.
 *
 * - <TafelKnopf> steht in der oberen Leiste (SeitenLeiste, nur bei Bausteinseiten, nicht in einer Challenge) und schickt
 *   das Ereignis „prepped-tafel“. <TafelModus> steht innerhalb der Bausteine-Kontexte der Seite (Mathe, Physik …), damit
 *   Formeln, Zeichnungen und Graphen dieselben Anzeige-Komponenten nutzen wie die Seite (BlockAnzeige).
 * - Vollbild-Fenster (<dialog> mit showModal): Escape schließt, der Fokus geht zurück auf den Knopf.
 * - Weiter: Knopf, Leertaste, Pfeil rechts · Zurück: Pfeil links · Zähler „3 / 12“ · am Ende „Fertig“ und „Nochmal von vorne“.
 * - Eine Überschrift wischt die Tafel; bis dahin bleibt das Bisherige leicht abgeblendet stehen.
 * - Neues blendet bzw. wischt sich ein, Linien in Zeichnungen und Graphen werden gezogen (stroke-dasharray).
 *   prefers-reduced-motion: keine Bewegung.
 * - Übungen bleiben auf der Seite (lib/tafel.ts): an der Tafel wird erklärt, geübt wird auf der Seite – ruhiger, und
 *   Ergebnisse landen nicht doppelt im Fehlerheft.
 */

const EREIGNIS = "prepped-tafel";

const de = {
  tafel: "Tafel",
  knopfTitel: "Die Erklärung Schritt für Schritt wie an der Tafel",
  fenster: (titel: string) => `Tafel: ${titel}`,
  schliessen: "Tafel schließen",
  weiter: "Weiter",
  zurueck: "Zurück",
  fertig: "Fertig",
  nochmal: "Nochmal von vorne",
  zurSeite: "Zurück zur Seite",
  automatisch: "Automatisch",
  pause: "Pause",
  autoTitel: "Alle paar Sekunden von selbst weiter",
  schritt: (i: number, n: number) => `Schritt ${i} von ${n}`,
  ueberleg: "Überleg kurz",
  warum: "Warum?",
  geschafft: "Alles an der Tafel.",
  uebungen: (n: number) => (n === 1 ? "Eine Übung wartet auf der Seite." : `${n} Übungen warten auf der Seite.`),
  leer: "Auf dieser Seite gibt es nichts für die Tafel – nur Übungen.",
  tasten: "Weiter mit Leertaste oder Pfeil rechts, zurück mit Pfeil links, Escape schließt.",
};

const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    tafel: "Board",
    knopfTitel: "The explanation step by step, like on a blackboard",
    fenster: (titel: string) => `Board: ${titel}`,
    schliessen: "Close board",
    weiter: "Next",
    zurueck: "Back",
    fertig: "Done",
    nochmal: "Start over",
    zurSeite: "Back to the page",
    automatisch: "Auto",
    pause: "Pause",
    autoTitel: "Moves on by itself every few seconds",
    schritt: (i: number, n: number) => `Step ${i} of ${n}`,
    ueberleg: "Think for a moment",
    warum: "Why?",
    geschafft: "That's the whole board.",
    uebungen: (n: number) => (n === 1 ? "One exercise is waiting on the page." : `${n} exercises are waiting on the page.`),
    leer: "There's nothing for the board on this page – only exercises.",
    tasten: "Next with space or right arrow, back with left arrow, Escape closes.",
  },
};

/** Kleiner Knopf in der oberen Leiste der Lernseite */
export function TafelKnopf() {
  const t = TEXTE[useSprache()];
  return (
    <button
      type="button"
      className="knopf geist klein tafel-knopf"
      title={t.knopfTitel}
      aria-haspopup="dialog"
      onClick={(e) => window.dispatchEvent(new CustomEvent(EREIGNIS, { detail: { knopf: e.currentTarget } }))}
    >
      <Ikon name="tafel" groesse={16} /> <span className="ausblenden-mobil">{t.tafel}</span>
    </button>
  );
}

const ruhig = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Das Vollbild mit der Tafel */
export function TafelModus({ bloecke, materialien, titel, beta }: { bloecke: SeitenBlock[]; materialien: Record<number, MaterialInfo>; titel: string; beta?: boolean }) {
  const t = TEXTE[useSprache()];
  const { schritte, uebungen } = useMemo(() => tafelSchritte(bloecke), [bloecke]);
  const n = schritte.length;
  const [offen, setOffen] = useState(false);
  // i = aktueller Schritt (0 … n-1); i === n: Schluss („Fertig“)
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const flaeche = useRef<HTMLDivElement>(null);
  const weiterKnopf = useRef<HTMLButtonElement>(null);
  const nochmalKnopf = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const auf = (e: Event) => {
      opener.current = (e as CustomEvent<{ knopf?: HTMLElement }>).detail?.knopf ?? null;
      setI(0);
      setAuto(false);
      setOffen(true);
    };
    window.addEventListener(EREIGNIS, auf);
    return () => window.removeEventListener(EREIGNIS, auf);
  }, []);

  useEffect(() => {
    const d = dialog.current;
    if (!offen || !d) return;
    if (!d.open) d.showModal();
    weiterKnopf.current?.focus();
    // die Seite dahinter scrollt nicht mit
    const vorher = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = vorher;
    };
  }, [offen]);

  const schliessen = useCallback(() => {
    dialog.current?.close();
    setOffen(false);
    setAuto(false);
    const k = opener.current ?? document.querySelector<HTMLElement>(".tafel-knopf");
    k?.focus();
  }, []);

  const weiter = useCallback(() => setI((x) => Math.min(x + 1, n)), [n]);
  const zurueck = useCallback(() => setI((x) => Math.max(x - 1, 0)), []);
  const vonVorne = () => {
    setI(0);
    requestAnimationFrame(() => weiterKnopf.current?.focus());
  };

  const ende = i >= n;
  // Am Schluss: Fokus auf „Nochmal von vorne“, automatisch hört auf
  useEffect(() => {
    if (!offen || !ende) return;
    nochmalKnopf.current?.focus();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- am Schluss hört „Automatisch“ auf
    setAuto(false);
  }, [offen, ende]);

  // Automatisch: nach einer vom Inhalt abhängigen Zeit weiter
  useEffect(() => {
    if (!offen || !auto || ende) return;
    const z = window.setTimeout(weiter, tafelDauer(schritte[i]));
    return () => window.clearTimeout(z);
  }, [offen, auto, ende, i, schritte, weiter]);

  // Der neue Schritt: in Sicht holen, Linien zeichnen
  useEffect(() => {
    if (!offen || ende) return;
    const el = flaeche.current?.querySelector<HTMLElement>(`[data-schritt="${i}"]`);
    if (!el) return;
    // erst nach dem ersten Bild des neuen Schritts: Scrollen und Linienzeichnen stören das Einblenden nicht
    let r2 = 0;
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => {
        el.scrollIntoView({ block: "nearest", behavior: ruhig() ? "auto" : "smooth" });
        zeichnen(el);
      });
    });
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, [offen, ende, i]);

  const taste = (e: ReactKeyboardEvent<HTMLDialogElement>) => {
    const ziel = e.target as HTMLElement;
    if (ziel.closest("input, textarea, select, [contenteditable=true], [role=slider], iframe, video")) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") {
      e.preventDefault();
      weiter();
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault();
      zurueck();
    } else if (e.key === " ") {
      // auf einem Knopf drückt die Leertaste den Knopf selbst
      if (ziel.closest("button, a, summary, [role=button], [role=radio], [role=tab]")) return;
      e.preventDefault();
      weiter();
    }
  };

  if (!offen) return null;
  const anfang = ende ? n : tafelAnfang(schritte, i);
  const sichtbar = schritte.slice(anfang, i + 1);
  const anteil = n ? Math.min(i + 1, n) / n : 1;

  return (
    <dialog
      ref={dialog}
      className="tafel"
      aria-label={t.fenster(titel)}
      onCancel={(e) => {
        e.preventDefault();
        schliessen();
      }}
      onKeyDown={taste}
    >
      <div className="tafel-kopf">
        <span className="tafel-name">
          <Ikon name="tafel" groesse={18} />
          <span className="tafel-seitentitel">{titel}</span>
          {beta && <BetaAbzeichen />}
        </span>
        {n > 1 && !ende && (
          <button type="button" className="tafel-knopf-klein" aria-pressed={auto} title={t.autoTitel} onClick={() => setAuto((a) => !a)}>
            <Ikon name={auto ? "pause" : "play"} groesse={15} />
            <span>{auto ? t.pause : t.automatisch}</span>
          </button>
        )}
        <button type="button" className="tafel-knopf-klein tafel-zu" aria-label={t.schliessen} title={t.schliessen} onClick={schliessen}>
          <Ikon name="schliessen" groesse={18} />
        </button>
      </div>

      <div className="tafel-flaeche" ref={flaeche} tabIndex={-1}>
        <p className="sr-only">{t.tasten}</p>
        {ende ? (
          <div className="tafel-schluss tafel-neu" data-schritt="ende">
            <h2 className="tafel-kreide">{n ? t.fertig : t.tafel}</h2>
            <p>{n ? t.geschafft : t.leer}</p>
            {uebungen > 0 && <p>{t.uebungen(uebungen)}</p>}
            <div className="tafel-schluss-knoepfe">
              {n > 0 && (
                <button type="button" ref={nochmalKnopf} className="knopf lime" onClick={vonVorne}>
                  {t.nochmal}
                </button>
              )}
              <button type="button" className="knopf geist tafel-geist" onClick={schliessen}>
                {t.zurSeite}
              </button>
            </div>
          </div>
        ) : (
          <div className="tafel-inhalt" key={anfang}>
            {sichtbar.map((s, k) => (
              <div key={s.id} data-schritt={anfang + k} className={`tafel-schritt tafel-${s.art}${anfang + k === i ? " tafel-neu" : " tafel-alt"}`}>
                <Schritt s={s} materialien={materialien} t={t} />
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="tafel-fuss">
        <button type="button" className="tafel-nav" onClick={zurueck} disabled={i === 0}>
          <Ikon name="zurueck" groesse={18} />
          <span>{t.zurueck}</span>
        </button>
        <div className="tafel-stand">
          <span className="tafel-zaehler" aria-live="polite" aria-label={t.schritt(Math.min(i + 1, n), n)}>
            {Math.min(i + 1, n)} / {n}
          </span>
          <span className="tafel-balken" aria-hidden>
            <span style={{ transform: `scaleX(${anteil})` }} />
          </span>
        </div>
        <button type="button" ref={weiterKnopf} className="tafel-nav tafel-weiter" onClick={weiter} disabled={ende}>
          <span>{i === n - 1 ? t.fertig : t.weiter}</span>
          <Ikon name="weiter" groesse={18} />
        </button>
      </div>
    </dialog>
  );
}

// memo: beim Weiterschalten werden die schon stehenden Schritte nicht neu gerechnet (Formeln, Graphen) – das ruckelte
const Schritt = memo(function Schritt({ s, materialien, t }: { s: TafelSchritt; materialien: Record<number, MaterialInfo>; t: typeof de }) {
  switch (s.art) {
    case "titel":
      return s.neueTafel ? <h2 className="tafel-kreide">{s.text}</h2> : <h3 className="tafel-kreide">{s.text}</h3>;
    case "text":
      return <Md text={s.md} />;
    case "frage":
      return (
        <p className="tafel-frage-text">
          <span className="tafel-etikett">{t.ueberleg}</span>
          {s.text}
        </p>
      );
    case "warum":
      return (
        <aside className="bk-kasten bk-info">
          <b className="bk-kasten-titel">{t.warum}</b>
          <Md text={s.md} />
        </aside>
      );
    case "block":
      return (
        <div className="bk-seite tafel-block">
          <BlockAnzeige b={s.block} materialien={materialien} />
        </div>
      );
  }
});

/**
 * Linien in Zeichnungen und Graphen „ziehen“: stroke-dasharray = Länge, dann dashoffset → 0. Danach werden die
 * Werte wieder entfernt (Regler ändern Linien später, die Länge stimmt dann nicht mehr). Gestrichelte Linien bleiben,
 * wie sie sind. Bei prefers-reduced-motion oder sehr vielen Linien: nichts.
 */
function zeichnen(el: HTMLElement) {
  if (ruhig()) return;
  const formen = Array.from(el.querySelectorAll<SVGGeometryElement>("svg path, svg line, svg polyline, svg polygon, svg circle, svg ellipse"));
  if (formen.length === 0 || formen.length > 250) return;
  const dauer = 900;
  // 1. alles lesen (keine Layout-Neuberechnung pro Linie), 2. alles setzen, 3. ein Reflow, 4. starten
  const liste: { f: SVGGeometryElement; laenge: number; verzoegerung: number }[] = [];
  for (const f of formen) {
    if (f.closest(".ikon")) continue;
    const cs = getComputedStyle(f);
    if (cs.stroke === "none" || parseFloat(cs.strokeWidth) === 0) continue;
    if (cs.strokeDasharray && cs.strokeDasharray !== "none") continue;
    let laenge = 0;
    try {
      laenge = f.getTotalLength();
    } catch {
      continue;
    }
    if (!laenge || !Number.isFinite(laenge)) continue;
    liste.push({ f, laenge, verzoegerung: Math.min(liste.length * 35, 700) });
  }
  if (!liste.length) return;
  for (const { f, laenge } of liste) {
    f.style.transition = "none";
    f.style.strokeDasharray = `${laenge} ${laenge}`;
    f.style.strokeDashoffset = `${laenge}`;
  }
  void el.getBoundingClientRect();
  requestAnimationFrame(() => {
    for (const { f, verzoegerung } of liste) {
      f.style.transition = `stroke-dashoffset ${dauer}ms cubic-bezier(0.4, 0, 0.2, 1) ${verzoegerung}ms`;
      f.style.strokeDashoffset = "0";
    }
  });
  const ende = dauer + (liste[liste.length - 1]?.verzoegerung ?? 0) + 120;
  window.setTimeout(() => {
    for (const { f } of liste) {
      f.style.transition = "";
      f.style.strokeDasharray = "";
      f.style.strokeDashoffset = "";
    }
  }, ende);
}
