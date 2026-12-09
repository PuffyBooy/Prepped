"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { tourErledigt } from "@/app/tour/aktionen";
import { umfrageAnfragen } from "@/components/umfrage/umfrage-client";
import Ikon, { type IkonName } from "@/components/Ikon";

/**
 * Kurze Einführung für neue Accounts (nur beim ersten Besuch der Startseite, oder über „Konto → Einstellungen → Tour ansehen“).
 * Schritt für Schritt wird eine Stelle der Seite markiert und erklärt – getrennt für Schüler:innen und Lehrkräfte,
 * am Handy und am Computer jeweils die Stelle, die man gerade sieht. Die Seite bleibt bedienbar (nichts wird blockiert).
 *
 * Neu aufgebaut nach Etappe 6–17 (neuer Look, neue Funktionen): Schritte zu Funktionen hinter einem Feature-Schalter
 * (lib/schalter.ts) erscheinen nur, wenn der Schalter für die Person an ist – genauso wie die Links in der Leiste.
 */

export type Ziel = { sel: string; text?: string };
/**
 * symbol: Zeichen in der Karte · neu: „Neu“-Abzeichen · art: Begrüßung (start) oder Abschluss (ende) mit eigenem Aussehen
 * punkte: kurze Liste unter dem Text · links: Knöpfe zum Losstarten (nur im letzten Schritt)
 * optional: Schritt fällt weg, wenn keines der Ziele auf der Seite zu sehen ist (z. B. ein Bereich, den es erst ab ein paar Einträgen gibt)
 */
export type Schritt = {
  titel: string;
  text: string;
  ziele?: Ziel[];
  optional?: boolean;
  symbol?: IkonName;
  neu?: boolean;
  art?: "start" | "ende";
  punkte?: string[];
  links?: { href: string; text: string; symbol?: IkonName }[];
};
type Rolle = "mitglied" | "lehrkraft" | "admin";
/** Was die Tour über die Person wissen muss: eingeschaltete Schalter (lib/schalter.ts aktiveFunktionen) und ob es eine Lehrkraft gibt */
export type TourWissen = { funktionen: string[]; mitLehrkraft: boolean };

const HEUTE: Ziel[] = [{ sel: '.kopf-nav a[href="/"]' }, { sel: '.unten-leiste a[href="/"]' }];
const TUTOR: Ziel[] = [{ sel: '.kopf-nav a[href="/tutor"]' }, { sel: '.unten-leiste a[href="/tutor"]' }];
const SUCHE: Ziel[] = [{ sel: ".kopf-suche" }, { sel: '.kopf button[aria-label="Suchen"]' }];
const KONTO: Ziel[] = [{ sel: '.kopf [data-menue="konto"] > button' }];
/** Menü der Leiste: oben der Knopf, am Handy der Knopf in der Leiste unten */
const menue = (id: string): Ziel[] => [{ sel: `.kopf-nav [data-menue="${id}"] > button` }, { sel: `.unten-leiste [data-menue="${id}"]` }];
const link = (href: string): Ziel[] => [{ sel: `.kopf-nav a[href="${href}"]` }, { sel: `.unten-leiste a[href="${href}"]` }];

/** „A, B und C“ */
function aufzaehlen(teile: string[]) {
  return teile.length < 2 ? (teile[0] ?? "") : `${teile.slice(0, -1).join(", ")} und ${teile[teile.length - 1]}`;
}

/** Nur die Einträge, deren Bedingung stimmt */
function nur<T>(liste: [boolean, T][]): T[] {
  return liste.filter(([ja]) => ja).map(([, x]) => x);
}

export function schritte(rolle: Rolle, vorname: string, { funktionen, mitLehrkraft }: TourWissen): Schritt[] {
  const an = (...k: string[]) => k.every((x) => funktionen.includes(x));
  const hallo = `Willkommen bei Prepped${vorname ? `, ${vorname}` : ""}!`;
  const ende = (text: string, links: Schritt["links"]): Schritt => ({ titel: "Du bist startklar!", text, art: "ende", symbol: "haken", links });

  if (rolle === "mitglied") {
    // Lernen ▾: was im Menü steht (abgeschaltete Seiten fehlen dort auch)
    const lernen = nur<string>([
      [an("pruefungen"), "Prüfungen mit Kalender"],
      [an("abgaben"), "deine Abgaben mit freiwilligen Bonus-Beispielen"],
      [an("uebungen", "fehlerheft"), "das Fehlerheft"],
      [an("uebungen", "matura"), "die Matura"],
      [an("formelsammlung"), "die Formelsammlung"],
      [an("merkzettel"), "dein Merkzettel"],
    ]);
    // neue Funktionen (Schalter, die meist erst für Tester an sind)
    const neues = nur<string>([
      [an("sprachen_trainer"), "Vokabeltrainer: in Sprach-Fächern Wörter tippen und Verben konjugieren, bis sie sitzen"],
      [an("uebungen", "probeschularbeit"), "Probeschularbeit: die KI stellt eine Schularbeit mit Uhr und Note zusammen"],
      [an("uebungen", "notenrechner"), "Notenrechner: was brauchst du bei der nächsten Schularbeit für den Zweier?"],
      [an("uebungen", "tagesziel"), "Dranbleiben: Tagesziel, Serie und ein Lernplan bis zur Prüfung"],
      [an("mathe_interaktiv"), "Mathe zum Mitrechnen: Rechenweg Schritt für Schritt, Graphen mit Reglern"],
    ]);
    const gruppenExtra = nur<string>([
      [an("pruefungskalender"), "einen gemeinsamen Prüfungskalender"],
      [an("challenges"), "Challenges mit Rangliste"],
    ]);
    const konto = nur<string>([
      [true, an("avatar") ? "dein Profil mit eigenem Avatar" : "dein Profil"],
      [an("ki_tutor"), "deine Tutor-Chats"],
      [an("einladen_programm"), "Freunde einladen"],
      [true, "Mitgliedschaft, Einstellungen (hell/dunkel) und Hilfe"],
    ]);
    const liste: Schritt[] = [
      {
        titel: hallo,
        text: "Hier lernst du für Schularbeiten, Tests und die Matura – mit deinem Stoff, Übungen und einem KI-Tutor. In einer Minute zeigen wir dir, wo alles ist.",
        art: "start",
        symbol: "funken",
      },
      {
        titel: "Heute",
        text: "Deine Startseite: der Countdown bis zur nächsten Prüfung, offene Abgaben und wo du zuletzt gelernt hast.",
        ziele: HEUTE,
        symbol: "start",
      },
    ];
    if (an("ki_tutor"))
      liste.push({
        titel: "Frag den Tutor",
        text: "Der KI-Tutor kennt den Stoff deiner Fächer und deine Prüfungstermine. Schick ihm ruhig ein Foto aus dem Heft. Für Aktuelles oder Quellen sucht er selbst im Internet.",
        ziele: [{ sel: ".heute-tutor" }, ...TUTOR],
        symbol: "tutor",
      });
    liste.push({
      titel: "Lernen",
      text: `Alle Fächer mit Lernseiten, Lernkarten, Übungen und Probetests${lernen.length ? ` – dazu ${aufzaehlen(lernen)}` : ""}.`,
      ziele: menue("lernen"),
      symbol: "faecher",
    });
    if (neues.length)
      liste.push({ titel: "Neu dabei", text: "Diese Funktionen sind ganz neu – probier sie aus:", punkte: neues, ziele: menue("lernen"), symbol: "funken", neu: true });
    if (an("mitschriften"))
      liste.push({
        titel: "Hochladen",
        text: mitLehrkraft
          ? "Mitschrift oder Foto aus dem Unterricht hochladen – deine Lehrkraft macht Lernstoff daraus."
          : an("gruppen", "schueler_upload")
            ? "Mitschrift oder Foto hochladen. In einer Gruppe baut die KI daraus Lernseite, Lernkarten und Übungen für alle."
            : "Mitschrift oder Foto hochladen – daraus kann Lernstoff für dich und andere werden.",
        ziele: link("/mitschriften"),
        symbol: "hochladen",
      });
    if (an("gruppen"))
      liste.push({
        titel: "Gruppen",
        text: [
          "Deine Klassen und Lerngruppen. Gründe eine Gruppe mit deinen Freund:innen oder tritt mit einem Code bei.",
          gruppenExtra.length ? `In jeder Gruppe gibt's ${aufzaehlen(gruppenExtra)}.` : "",
          mitLehrkraft && an("wuensche_fragen") ? "Über „Frage an die Lehrkraft“ erreichst du deine Lehrkraft direkt." : "",
        ]
          .filter(Boolean)
          .join(" "),
        ziele: menue("gruppen"),
        symbol: "klassen",
      });
    if (an("uebungen"))
      liste.push({
        titel: "Üben",
        text: `Übungssets aus deinem Stoff${an("matura") ? ", Matura-Training" : ""}${an("fehlerheft") ? " und dein Fehlerheft, das deine typischen Fehler erkennt" : ""}. Oder erklär ein Thema Mia – sie fragt nach, bis es sitzt.${an("tagesziel") ? " Hier siehst du auch, wie weit du mit deinem Tagesziel bist." : ""}`,
        ziele: [{ sel: 'section[aria-label="Üben"]' }],
        optional: true,
        symbol: "ziel",
      });
    if (an("postfach"))
      liste.push({
        titel: "Postfach",
        text: mitLehrkraft
          ? "Die Glocke: Mitteilungen deiner Lehrkräfte, Antworten auf deine Fragen und bald fällige Abgaben."
          : "Die Glocke: Einladungen in Gruppen, Antworten und alles, was neu ist.",
        ziele: [{ sel: ".kopf .glocke" }],
        symbol: "glocke",
      });
    liste.push(
      { titel: "Suchen", text: "Mit Strg+K (am Mac ⌘K) findest du jede Seite, jedes Thema und jede Prüfung.", ziele: SUCHE, symbol: "suche" },
      { titel: "Dein Konto", text: `Hier findest du ${aufzaehlen(konto)}. Unter „Einstellungen“ kannst du diese Tour nochmal starten.`, ziele: KONTO, symbol: "konto" },
    );
    if (an("app_installieren"))
      liste.push({
        titel: "Prepped als App",
        text: "Leg Prepped auf deinen Startbildschirm – dann öffnet es sich wie eine App, und gemerkte Seiten gehen auch offline.",
        ziele: [{ sel: ".app-hinweis" }],
        optional: true,
        symbol: "start",
        neu: true,
      });
    liste.push(
      ende(
        "Viel Erfolg beim Lernen! Antworten auf häufige Fragen findest du unter „Hilfe“ im Konto-Menü.",
        nur<NonNullable<Schritt["links"]>[number]>([
          [true, { href: "/faecher", text: "Fächer ansehen", symbol: "faecher" }],
          [an("ki_tutor"), { href: "/tutor", text: "Tutor fragen", symbol: "tutor" }],
          [an("einladen_programm"), { href: "/freunde", text: "Freunde einladen", symbol: "einladungen" }],
        ]),
      ),
    );
    return liste;
  }

  // Lehrkraft und Admin
  const stoffText = [
    "Lernseiten im Baukasten selbst bauen – oder die KI baut sie aus deinem Material (PDF, Fotos, Word).",
    `Lernkarten, Übungen${an("podcast") ? " und eine Hörfassung" : ""} entstehen auf Wunsch gleich mit.`,
    "Unter „Zur Freigabe“ warten Einreichungen deiner Schüler:innen.",
  ].join(" ");
  const bauNeu = nur<string>([
    [an("baukasten_modi"), "Baukasten in zwei Stufen: Einfach (wenige Bausteine, große Knöpfe) oder Profi (alles)"],
    [an("mathe_interaktiv"), "Mathe-Bausteine: Rechenweg Schritt für Schritt, Varianten mit neuen Zahlen, Graph mit Reglern"],
    [an("faecher_bausteine"), "Bausteine für Geschichte, Bio, Chemie & Co.: Zeitstrahl-Quiz, Ursache → Folge, Beschriftung, Kreislauf"],
    [an("sprachen_trainer"), "Vokabeltrainer: zu jedem Sprach-Thema Vokabeln und Verben zum Üben"],
  ]);
  const liste: Schritt[] = [
    {
      titel: hallo,
      text: "Mit Prepped machst du aus deinem Unterrichtsmaterial Lernstoff für deine Klassen – und siehst, wo sie stehen. In einer Minute zeigen wir dir, wo du was findest.",
      art: "start",
      symbol: "funken",
    },
  ];
  if (an("unterricht"))
    liste.push({
      titel: "Unterricht",
      text: "Deine Klassen und Kurse: Schüler:innen einladen, Aufgabenblätter (auch mit Bonus-Beispielen), Prüfungen, Termine und Mitteilungen. Zum Ausprobieren kannst du einen Beispielkurs anlegen.",
      ziele: menue("unterricht"),
      symbol: "kurse",
    });
  if (an("stoff")) {
    liste.push({ titel: "Baukasten", text: stoffText, ziele: menue("stoff"), symbol: "stoff" });
    if (bauNeu.length) liste.push({ titel: "Neu im Baukasten", text: "Diese Funktionen sind ganz neu – probier sie aus:", punkte: bauNeu, ziele: menue("stoff"), symbol: "funken", neu: true });
  }
  liste.push({ titel: "Abgaben", text: "Was deine Schüler:innen bei Schreibaufgaben geschrieben haben – mit der Korrektur der KI.", ziele: link("/unterricht/texte"), symbol: "abgaben" });
  if (an("postfach"))
    liste.push({
      titel: "Postfach",
      text: "Fragen deiner Schüler:innen und eingereichte Mitschriften. Die Zahl zeigt, was neu ist.",
      ziele: [{ sel: '.kopf-nav a[href="/postfach"]' }, { sel: ".kopf .glocke" }],
      symbol: "postfach",
    });
  liste.push({
    titel: "Schnell erledigt",
    text: "Die häufigsten Aufgaben mit einem Klick – auch Schularbeitstermine aus einem Foto des Plans einlesen.",
    ziele: [{ sel: 'section[aria-label="Schnell erledigt"]' }],
    optional: true,
    symbol: "funken",
  });
  if (an("ki_tutor")) liste.push({ titel: "Tutor", text: "Derselbe KI-Tutor wie bei den Schüler:innen – gut, um auszuprobieren, was sie sehen.", ziele: TUTOR, symbol: "tutor" });
  if (rolle === "admin")
    liste.push({
      titel: "Admin",
      text: "Schulen und Klassen, Personen, Inhalte, KI, Postfach und die Feature-Schalter – unten Server und System (E-Mail, Sicherheit, Impressum).",
      ziele: [{ sel: '.kopf-nav a[href="/admin"]' }, { sel: '.unten-leiste [data-menue="admin"]' }],
      symbol: "einstellungen",
    });
  liste.push(
    { titel: "Suchen", text: "Mit Strg+K (am Mac ⌘K) findest du jede Seite, jeden Kurs und jedes Thema.", ziele: SUCHE, symbol: "suche" },
    {
      titel: "Dein Konto",
      text: `Profil, Merkzettel${rolle === "admin" ? "" : ", Mitgliedschaft"}, Einstellungen (hell/dunkel) und Hilfe. Unter „Einstellungen“ kannst du diese Tour nochmal starten.`,
      ziele: KONTO,
      symbol: "konto",
    },
    ende(
      "Viel Freude mit Prepped! Tipp: Aufgabenblätter kannst du auch direkt als Teams-Aufgabe anlegen – der Knopf ist auf der Seite jedes Blatts.",
      nur<NonNullable<Schritt["links"]>[number]>([
        [an("stoff"), { href: "/unterricht/stoff#neu", text: "Erstes Thema anlegen", symbol: "plus" }],
        [an("unterricht"), { href: "/unterricht/einladungen", text: "Schüler:innen einladen", symbol: "einladungen" }],
      ]),
    ),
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
export default function Tour({ rolle, vorname, erzwungen, wissen }: { rolle: Rolle; vorname: string; erzwungen: boolean; wissen: TourWissen }) {
  const router = useRouter();
  const liste = useMemo(() => schritte(rolle, vorname, wissen), [rolle, vorname, wissen]);
  return (
    <TourAblauf
      liste={liste}
      ersterText="Zeig mir's"
      letzterText="Los geht's"
      onEnde={(regulaer) => {
        void tourErledigt().catch(() => {});
        if (erzwungen) router.replace("/", { scroll: false });
        // Aktives Feedback (lib/umfragen.ts): nur nach einer bis zum Ende durchgeklickten Tour (nicht beim Überspringen)
        if (regulaer) umfrageAnfragen("tour", { verzoegerung: 1500 });
      }}
    />
  );
}

/**
 * Der Ablauf einer Tour: markiert Schritt für Schritt eine Stelle und erklärt sie. Für die Einführung und für die
 * Kurz-Touren einzelner Seiten (components/SeitenTour.tsx). onEnde(regulaer): true = bis zum letzten Schritt durchgeklickt,
 * false = übersprungen bzw. mit Escape abgebrochen.
 */
export function TourAblauf({ liste: alle, onEnde, ersterText, letzterText = "Verstanden" }: { liste: Schritt[]; onEnde: (regulaer: boolean) => void; ersterText?: string; letzterText?: string }) {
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
  // Schritte ohne Ziel auf dieser Seite weglassen (erst im Browser). Nochmal nachsehen, kurz nachdem die Seite da ist und
  // beim Weiter aus dem ersten Schritt – Teile der Seite kommen manchmal erst nach der Tour an (Streaming).
  const [stand, setStand] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setStand((n) => n + 1), 400);
    return () => clearTimeout(t);
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- „stand“ heißt: neu nachsehen
  const liste = useMemo(() => (imBrowser ? alle.filter((s) => !s.optional || finden(s.ziele)) : alle), [alle, imBrowser, stand]);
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
    let bild = requestAnimationFrame(messen);
    weiterKnopf.current?.focus({ preventScroll: true });
    // beim Scrollen höchstens einmal pro Bild messen (getBoundingClientRect + Neuzeichnen bei jedem Scroll-Ereignis ruckelt)
    const nachmessen = () => {
      cancelAnimationFrame(bild);
      bild = requestAnimationFrame(messen);
    };
    window.addEventListener("resize", nachmessen, { passive: true });
    window.addEventListener("scroll", nachmessen, { capture: true, passive: true });
    return () => {
      cancelAnimationFrame(bild);
      window.removeEventListener("resize", nachmessen);
      window.removeEventListener("scroll", nachmessen, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- nur bei Schrittwechsel
  }, [nr, offen, messen, imBrowser]);

  const beenden = useCallback((regulaer = false) => {
    setOffen(false);
    ende.current(regulaer);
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
      <div
        ref={karte}
        className={`tour-karte${rahmen ? "" : " mitte"}${schritt.art ? ` ${schritt.art}` : ""}`}
        style={kartenStil}
        role="dialog"
        aria-modal="false"
        aria-labelledby="tour-titel"
      >
        <div className="tour-kopf">
          {schritt.symbol && (
            <span className="tour-symbol" aria-hidden>
              <Ikon name={schritt.symbol} groesse={schritt.art ? 26 : 20} strich={2} />
            </span>
          )}
          {liste.length > 1 && (
            <span className="tour-zaehler">
              {nr + 1} von {liste.length}
            </span>
          )}
          {schritt.neu && <span className="tour-neu">Neu</span>}
        </div>
        <b id="tour-titel">{schritt.titel}</b>
        <p>{schritt.text}</p>
        {schritt.punkte && schritt.punkte.length > 0 && (
          <ul className="tour-liste">
            {schritt.punkte.map((t) => {
              // „Name: Erklärung“ → Name fett
              const [kopf, ...rest] = t.split(": ");
              return <li key={t}>{rest.length ? (<><b>{kopf}</b>: {rest.join(": ")}</>) : t}</li>;
            })}
          </ul>
        )}
        {letzter && schritt.links && schritt.links.length > 0 && (
          <div className="tour-links">
            {schritt.links.map((l) => (
              <Link key={l.href} href={l.href} className="tour-link" onClick={() => beenden(true)}>
                {l.symbol && <Ikon name={l.symbol} groesse={18} />}
                {l.text}
              </Link>
            ))}
          </div>
        )}
        {liste.length > 1 && (
          <div className="tour-fortschritt" aria-hidden>
            <i style={{ width: `${((nr + 1) / liste.length) * 100}%` }} />
          </div>
        )}
        <div className="tour-knoepfe">
          {!letzter && (
            <button type="button" className="knopf geist klein" onClick={() => beenden()}>
              Überspringen
            </button>
          )}
          <span style={{ flex: 1 }} />
          {nr > 0 && (
            <button type="button" className="knopf geist klein" onClick={() => setNr(nr - 1)}>
              Zurück
            </button>
          )}
          <button ref={weiterKnopf} type="button" className="knopf klein" onClick={() => {
              if (letzter) return beenden(true);
              if (nr === 0) setStand((n) => n + 1);
              setNr(nr + 1);
            }}>
            {letzter ? letzterText : nr === 0 && ersterText ? ersterText : "Weiter"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
