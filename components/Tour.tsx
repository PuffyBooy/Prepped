"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { tourErledigt } from "@/app/tour/aktionen";

/**
 * Kurze Einführung für neue Accounts (nur beim ersten Besuch der Startseite, oder über „Mein Konto → Tour ansehen“).
 * Schritt für Schritt wird eine Stelle der Seite markiert und erklärt – getrennt für Schüler:innen und Lehrkräfte,
 * am Handy und am Computer jeweils die Stelle, die man gerade sieht. Die Seite bleibt bedienbar (nichts wird blockiert).
 */

export type Ziel = { sel: string; text?: string };
/** optional: Schritt fällt weg, wenn keines der Ziele auf der Seite zu sehen ist (z. B. ein Bereich, den es erst ab ein paar Einträgen gibt) */
export type Schritt = { titel: string; text: string; ziele?: Ziel[]; optional?: boolean };
type Rolle = "mitglied" | "lehrkraft" | "admin";

const START: Ziel[] = [{ sel: '.kopf-nav a[href="/"]' }, { sel: '.unten-leiste a[href="/"]' }];
const TUTOR: Ziel[] = [{ sel: '.kopf-nav a[href="/tutor"]' }, { sel: '.unten-leiste a[href="/tutor"]' }];
const SUCHE: Ziel[] = [{ sel: ".kopf-suche" }, { sel: '.kopf button[aria-label="Suchen"]' }];
const KONTO: Ziel[] = [{ sel: '.kopf summary[aria-label^="Konto"]' }];
const MEHR_HANDY: Ziel = { sel: ".unten-leiste button" };

function schritte(rolle: Rolle, vorname: string): Schritt[] {
  const hallo = `Willkommen bei Prepped${vorname ? `, ${vorname}` : ""}!`;
  if (rolle === "mitglied")
    return [
      { titel: hallo, text: "In einer Minute zeigen wir dir, wo alles ist. Du kannst jederzeit überspringen." },
      { titel: "Start", text: "Hier steht jeden Tag, was ansteht: nächste Prüfungen, offene Abgaben und wo du zuletzt gelernt hast.", ziele: START },
      {
        titel: "Frag den Tutor",
        text: "Der KI-Tutor kennt den Stoff deiner Kurse und deine Prüfungstermine – auch Fotos aus dem Heft gehen. Steht etwas nicht im Stoff, fragt er dich, ob er im Internet nachsehen soll.",
        ziele: [{ sel: ".start-frage" }, ...TUTOR],
      },
      {
        titel: "Fächer",
        text: "Dein Lernstoff, sortiert nach Thema: Lernseiten, Lernkarten, Übungen und Probetests. Auf jeder Themenseite gibt's auch „Erklär's mir“.",
        ziele: [{ sel: '.kopf-nav a[href="/faecher"]' }, { sel: '.unten-leiste a[href="/faecher"]' }],
      },
      {
        titel: "Abgaben",
        text: "Aufgabenblätter deiner Lehrkräfte: Hak ab, was du gerechnet hast. Goldene Bonus-Beispiele sind freiwillig – für ein Plus.",
        ziele: [{ sel: '.kopf-nav a[href="/abgaben"]' }, { sel: '.unten-leiste a[href="/abgaben"]' }],
      },
      {
        titel: "Prüfungen",
        text: "Alle Termine mit einem Lernplan bis zum Tag der Prüfung. Am Handy findest du sie unter „Mehr“.",
        ziele: [{ sel: ".kopf-nav details summary", text: "Prüfungen" }, MEHR_HANDY],
      },
      {
        titel: "Üben",
        text: "Übungssets aus deinem Stoff, Matura-Training und dein Fehlerheft, das deine typischen Fehler erkennt. Oder erklär ein Thema Mia.",
        ziele: [{ sel: 'section[aria-label="Üben"]' }],
      },
      { titel: "Postfach", text: "Die Glocke: Mitteilungen deiner Lehrkräfte, Antworten auf deine Fragen und bald fällige Abgaben.", ziele: [{ sel: ".kopf .glocke" }] },
      { titel: "Suchen", text: "Mit Strg+K (am Mac ⌘K) findest du jede Seite, jedes Thema und jede Prüfung.", ziele: SUCHE },
      { titel: "Dein Konto", text: "Passwort, E-Mail-Erinnerungen, Kalender-Abo und hell/dunkel. Dort kannst du diese Tour auch nochmal starten.", ziele: KONTO },
      { titel: "Das war's!", text: "Viel Erfolg beim Lernen! Antworten auf häufige Fragen stehen unter „Hilfe“ (im Menü „Mehr“). Sonst: Frag den Tutor oder deine Lehrkraft." },
    ];
  const liste: Schritt[] = [
    { titel: hallo, text: "In einer Minute zeigen wir dir, wo du was findest. Du kannst jederzeit überspringen." },
    {
      titel: "Meine Kurse",
      text: "Deine Kurse: Schüler:innen einladen, Aufgabenblätter (auch mit Bonus-Beispielen), Prüfungen, Mitteilungen und die Texte aus Schreibaufgaben. Zum Ausprobieren gibt's einen Beispielkurs.",
      ziele: [{ sel: '.kopf-nav a[href="/unterricht"]' }, { sel: '.unten-leiste a[href="/unterricht"]' }],
    },
    {
      titel: "Stoff & Material",
      text: "Lernseiten bauen – selbst mit Bausteinen oder die KI baut sie aus deinem Material (PDF, Fotos, Word). Lernkarten, Übungen und eine Hörfassung entstehen auf Wunsch gleich mit, auch Matura-Aufgaben.",
      ziele: [{ sel: '.kopf-nav a[href="/unterricht/stoff"]' }, { sel: '.unten-leiste a[href="/unterricht/stoff"]' }],
    },
    {
      titel: "Postfach",
      text: "Fragen und Wünsche deiner Schüler:innen und eingereichte Mitschriften. Die Zahl zeigt, was neu ist.",
      ziele: [{ sel: '.kopf-nav a[href="/postfach"]' }, { sel: ".kopf .glocke" }],
    },
    { titel: "Schnell erledigt", text: "Die häufigsten Aufgaben mit einem Klick – auch Schularbeitstermine aus einem Foto einlesen.", ziele: [{ sel: 'section[aria-label="Schnell erledigt"]' }] },
    { titel: "Tutor", text: "Derselbe KI-Tutor wie bei den Schüler:innen – gut, um auszuprobieren, was sie sehen.", ziele: TUTOR },
    { titel: "Tipp: Teams", text: "Aufgabenblätter kannst du direkt als Teams-Aufgabe anlegen – der Knopf ist auf der Seite jedes Blatts." },
  ];
  if (rolle === "admin")
    liste.push({ titel: "Admin", text: "Fächer, Klassen, Personen, Prüfungen und die Einstellungen (E-Mail, KI, Impressum).", ziele: [{ sel: '.kopf-nav a[href="/admin"]' }, MEHR_HANDY] });
  liste.push(
    { titel: "Suchen", text: "Mit Strg+K (am Mac ⌘K) findest du jede Seite, jeden Kurs und jedes Thema.", ziele: SUCHE },
    { titel: "Dein Konto", text: "Passwort, Erinnerungen und hell/dunkel. Dort kannst du diese Tour auch nochmal starten.", ziele: KONTO },
    { titel: "Das war's!", text: "Viel Freude mit Prepped! Antworten auf häufige Fragen stehen unter „Hilfe“ (im Menü „Mehr“). Wünsche schickst du gern an den Admin deiner Schule." },
  );
  return liste;
}

/** Das erste sichtbare Element aus der Liste (am Handy andere Stellen als am Computer) */
function finden(ziele: Ziel[] | undefined): Element | null {
  for (const z of ziele ?? []) {
    for (const el of document.querySelectorAll(z.sel)) {
      if (z.text && !el.textContent?.includes(z.text)) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden") return el;
    }
  }
  return null;
}

/** Die Einführung für neue Accounts (Startseite) */
export default function Tour({ rolle, vorname, erzwungen }: { rolle: Rolle; vorname: string; erzwungen: boolean }) {
  const router = useRouter();
  const liste = useMemo(() => schritte(rolle, vorname), [rolle, vorname]);
  return (
    <TourAblauf
      liste={liste}
      ersterText="Zeig mir's"
      letzterText="Los geht's"
      onEnde={() => {
        void tourErledigt().catch(() => {});
        if (erzwungen) router.replace("/", { scroll: false });
      }}
    />
  );
}

/**
 * Der Ablauf einer Tour: markiert Schritt für Schritt eine Stelle und erklärt sie. Für die Einführung und für die
 * Kurz-Touren einzelner Seiten (components/SeitenTour.tsx).
 */
export function TourAblauf({ liste: alle, onEnde, ersterText, letzterText = "Verstanden" }: { liste: Schritt[]; onEnde: () => void; ersterText?: string; letzterText?: string }) {
  const ende = useRef(onEnde);
  useEffect(() => {
    ende.current = onEnde;
  }, [onEnde]);
  const [nr, setNr] = useState(0);
  const [offen, setOffen] = useState(true);
  const [rahmen, setRahmen] = useState<DOMRect | null>(null);
  const weiterKnopf = useRef<HTMLButtonElement>(null);
  // echte Höhe der Karte (am Handy oft höher als die angenommenen 230 px)
  const karte = useRef<HTMLDivElement>(null);
  const [kartenHoehe, setKartenHoehe] = useState(230);
  // erst im Browser zeigen (am Server gibt es kein document.body)
  const imBrowser = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  // Schritte ohne Ziel auf dieser Seite weglassen (erst im Browser, die Seite ist dann schon da)
  const liste = useMemo(() => (imBrowser ? alle.filter((s) => !s.optional || finden(s.ziele)) : alle), [alle, imBrowser]);
  const schritt = liste[nr];
  const letzter = nr === liste.length - 1;

  const messen = useCallback(() => {
    const el = finden(liste[nr]?.ziele);
    setRahmen(el ? el.getBoundingClientRect() : null);
    if (karte.current) setKartenHoehe(Math.max(230, karte.current.offsetHeight));
  }, [nr, liste]);

  // zum markierten Teil scrollen, dann messen; bei Scrollen/Größe nachmessen
  useLayoutEffect(() => {
    if (!offen || !imBrowser) return;
    const el = finden(liste[nr]?.ziele);
    el?.scrollIntoView({ block: "center", behavior: "instant" as ScrollBehavior });
    // im nächsten Bild messen (nach dem Scrollen)
    const bild = requestAnimationFrame(messen);
    weiterKnopf.current?.focus({ preventScroll: true });
    window.addEventListener("resize", messen);
    window.addEventListener("scroll", messen, true);
    return () => {
      cancelAnimationFrame(bild);
      window.removeEventListener("resize", messen);
      window.removeEventListener("scroll", messen, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- nur bei Schrittwechsel
  }, [nr, offen, messen, imBrowser]);

  const beenden = useCallback(() => {
    setOffen(false);
    ende.current();
  }, []);

  useEffect(() => {
    if (!offen) return;
    const taste = (e: KeyboardEvent) => {
      if (e.key === "Escape") beenden();
      else if (e.key === "ArrowRight") setNr((n) => Math.min(n + 1, liste.length - 1));
      else if (e.key === "ArrowLeft") setNr((n) => Math.max(n - 1, 0));
    };
    document.addEventListener("keydown", taste);
    return () => document.removeEventListener("keydown", taste);
  }, [offen, beenden, liste.length]);

  if (!offen || !schritt || !imBrowser) return null;

  // Karte unter dem markierten Teil – oder darüber, wenn unten kein Platz ist; passt beides nicht (großer Bereich),
  // bleibt sie unten am Bildschirm. Ohne Ziel in der Mitte.
  const RAND = 10;
  let kartenStil: React.CSSProperties = {};
  if (rahmen) {
    const unten = rahmen.bottom + RAND + 12;
    const platzUnten = window.innerHeight - unten;
    const platzOben = rahmen.top - RAND - 12;
    const platz = kartenHoehe + 8;
    kartenStil = platzUnten > platz ? { top: unten } : platzOben > platz ? { bottom: window.innerHeight - platzOben } : { bottom: 16 };
  }

  // direkt in <body>: Animationen der Seite (transform) würden „position: fixed“ sonst an die Seite binden
  return createPortal(
    <div className="tour" aria-live="polite">
      {rahmen ? (
        <div
          className="tour-licht"
          style={{ top: rahmen.top - RAND, left: rahmen.left - RAND, width: rahmen.width + 2 * RAND, height: rahmen.height + 2 * RAND }}
          aria-hidden
        />
      ) : (
        <div className="tour-schatten" aria-hidden />
      )}
      <div ref={karte} className={`tour-karte${rahmen ? "" : " mitte"}`} style={kartenStil} role="dialog" aria-modal="false" aria-labelledby="tour-titel">
        {liste.length > 1 && (
          <span className="leise klein">
            {nr + 1} von {liste.length}
          </span>
        )}
        <b id="tour-titel">{schritt.titel}</b>
        <p>{schritt.text}</p>
        {liste.length > 1 && (
          <div className="tour-punkte" aria-hidden>
            {liste.map((_, i) => (
              <i key={i} className={i === nr ? "an" : ""} />
            ))}
          </div>
        )}
        <div className="tour-knoepfe">
          {!letzter && (
            <button type="button" className="knopf geist klein" onClick={beenden}>
              Überspringen
            </button>
          )}
          <span style={{ flex: 1 }} />
          {nr > 0 && (
            <button type="button" className="knopf geist klein" onClick={() => setNr(nr - 1)}>
              Zurück
            </button>
          )}
          <button ref={weiterKnopf} type="button" className="knopf klein" onClick={() => (letzter ? beenden() : setNr(nr + 1))}>
            {letzter ? letzterText : nr === 0 && ersterText ? ersterText : "Weiter"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
