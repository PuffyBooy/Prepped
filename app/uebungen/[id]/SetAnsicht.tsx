"use client";
import Info from "@/components/Info";
import Auswahl from "@/components/Auswahl";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import BloeckeAnzeige from "@/components/bloecke/BloeckeAnzeige";
import ErgebnisSammler from "@/components/bloecke/ErgebnisSammler";
import type { UebungsErgebnis } from "@/components/bloecke/uebung-kontext";
import type { Block } from "@/lib/bloecke";
import WartenShow from "@/components/wow/WartenShow";
import { feiern } from "@/components/wow/feier";
import { umfrageAnfragen } from "@/components/umfrage/umfrage-client";
import { setLoeschen, setMehrAktion, setStatus, versuchSpeichern } from "../aktionen";

type Props = {
  set: { id: number; status: string; fehler: string | null; bloecke: Block[]; anzahl: number; fokus?: string | null; fach?: string | null };
  versuche: { id: number; richtig: number; gesamt: number; note: number | null; wann: string }[];
  /** Idee 9 (Schalter wow_momente): was die KI beim Bauen tut; null = bisherige Anzeige mit Ladebalken */
  warten?: { titel: string; schritte: string[] } | null;
};

/** Merker: Person war auf der Seite, während das Set gebaut wurde – nur dann einmal feiern, wenn es fertig ist */
const merker = (id: number) => `wow-set-baut:${id}`;

const NOTE_TEXT = ["", "Sehr gut", "Gut", "Befriedigend", "Genügend", "Nicht genügend"];

export default function SetAnsicht({ set, versuche, warten = null }: Props) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState<string | null>(null);
  const [modus, setModus] = useState<"ueben" | "pruefung">("ueben");
  const [runde, setRunde] = useState(0);
  const [minuten, setMinuten] = useState(Math.max(10, Math.round(set.anzahl * 1.2)));
  const [ende, setEnde] = useState<number | null>(null);
  const [jetzt, setJetzt] = useState(() => Date.now());
  const [abgegeben, setAbgegeben] = useState(false);
  const [ergebnis, setErgebnis] = useState<{ richtig: number; gesamt: number; note: number | null } | null>(null);
  const start = useRef(0);
  const ergebnisse = useRef(new Map<string, UebungsErgebnis>());
  // Die Uhr im Prüfungsmodus rendert jede Sekunde neu – die Aufgaben (Markdown, Formeln) sollen dabei nicht jedes Mal
  // mitgerechnet werden (das ruckelte am Handy beim Tippen). Gleiches Element = React überspringt es.
  const aufgaben = useMemo(() => <BloeckeAnzeige bloecke={set.bloecke} materialien={{}} />, [set.bloecke]);

  // Solange die KI baut: alle 3 Sekunden nachfragen
  const baut = set.status === "wartet" || set.status === "laeuft";
  useEffect(() => {
    if (!baut) return;
    const t = setInterval(async () => {
      const s = await setStatus(set.id).catch(() => null);
      if (s && s.status !== "wartet" && s.status !== "laeuft") router.refresh();
    }, 3000);
    return () => clearInterval(t);
  }, [baut, set.id, router]);

  // Idee 9: beim Bauen merken; ist das Set danach fertig (Seite lädt neu), einmal feiern – nicht bei jedem späteren Öffnen
  const leisteRef = useRef<HTMLElement>(null);
  useEffect(() => {
    try {
      if (baut) {
        if (warten) sessionStorage.setItem(merker(set.id), "1");
        return;
      }
      if (sessionStorage.getItem(merker(set.id)) !== "1") return;
      sessionStorage.removeItem(merker(set.id));
    } catch {
      return;
    }
    if (set.status === "fertig" && set.bloecke.length) feiern(leisteRef.current, "Fertig.");
  }, [baut, warten, set.id, set.status, set.bloecke.length]);


  const abgeben = useCallback(() => {
    setAbgegeben(true);
    // alle Übungen werten sich jetzt selbst aus und melden; kurz warten, dann zusammenzählen
    setTimeout(() => {
      const liste = [...ergebnisse.current.values()].filter((e) => e.typ !== "erklaeren");
      const richtig = liste.filter((e) => e.richtig).length;
      const gesamt = liste.length;
      const dauer = Math.round((Date.now() - start.current) / 1000);
      if (!gesamt) {
        setErgebnis({ richtig: 0, gesamt: 0, note: null });
        return;
      }
      versuchSpeichern(set.id, richtig, gesamt, dauer)
        .then((r) => setErgebnis({ richtig, gesamt, note: r.note }))
        .catch(() => setErgebnis({ richtig, gesamt, note: null }))
        // Aktives Feedback (lib/umfragen.ts): nach dem Ergebnis vielleicht kurz fragen – erst das Ergebnis sehen lassen
        .finally(() => umfrageAnfragen("uebung", { bezug: String(set.id), fach: set.fach ?? undefined, verzoegerung: 1500 }));
    }, 600);
  }, [set.id, set.fach]);

  // Prüfungsmodus: Uhr – ist die Zeit um, wird automatisch abgegeben
  useEffect(() => {
    if (modus !== "pruefung" || abgegeben || !ende) return;
    const t = setInterval(() => {
      const n = Date.now();
      setJetzt(n);
      if (n >= ende) {
        clearInterval(t);
        abgeben();
      }
    }, 1000);
    return () => clearInterval(t);
  }, [modus, abgegeben, ende, abgeben]);

  const rest = ende ? Math.max(0, Math.round((ende - jetzt) / 1000)) : 0;

  const neuStarten = (m: "ueben" | "pruefung") => {
    ergebnisse.current = new Map();
    setErgebnis(null);
    setAbgegeben(false);
    setModus(m);
    setRunde((r) => r + 1);
    start.current = Date.now();
    setJetzt(Date.now());
    setEnde(m === "pruefung" ? Date.now() + minuten * 60_000 : null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (baut && warten) {
    return (
      <WartenShow
        titel={warten.titel}
        schritte={warten.schritte}
        hinweis="Das dauert meist 20–60 Sekunden. Du kannst die Seite offen lassen oder später unter „Üben“ wiederkommen."
      />
    );
  }
  if (baut) {
    return (
      <section className="panel stapel" role="status">
        <b>Die KI baut dein Übungsset …</b>
        <p className="leise" style={{ margin: 0 }}>
          Das dauert meist 20–60 Sekunden. Du kannst die Seite offen lassen oder später unter „Üben“ wiederkommen.
        </p>
        <div className="lade-balken" aria-hidden />
      </section>
    );
  }

  const mehrKnopf = (
    <button
      type="button"
      className="knopf geist klein"
      disabled={laeuft}
      onClick={() =>
        starten(async () => {
          const r = await setMehrAktion(set.id);
          setMeldung(r.text);
          if (r.ok) router.refresh();
        })
      }
    >
      {set.bloecke.length ? "+ Mehr Aufgaben dazu" : "Nochmal versuchen"}
    </button>
  );

  if (set.status === "fehler" && !set.bloecke.length) {
    return (
      <section className="panel stapel">
        <p className="meldung fehler" style={{ margin: 0 }}>
          {set.fehler || "Das hat nicht geklappt."}
        </p>
        <div className="reihe">{mehrKnopf}</div>
        {meldung && <p className="leise klein">{meldung}</p>}
      </section>
    );
  }

  const pruefung = modus === "pruefung";
  const probe = set.fokus === "fehler";
  // Zusammenfassung (vom Tutor): nur lesen – kein Üben, kein Prüfungsmodus
  const zf = set.fokus === "zusammenfassung";
  return (
    <>
      {probe && !pruefung && !abgegeben && (
        <section className="panel stapel" style={{ gap: 6 }}>
          <b>Deine Probe-Schularbeit aus dem Fehlerheft</b>
          <span className="leise klein">Neue Aufgaben zu genau den Stellen, an denen du bisher Fehler gemacht hast. Am besten wie echt: Zeit wählen und „Prüfungsmodus starten“.</span>
        </section>
      )}
      {/* data-tutor-pause: im laufenden Prüfungsmodus kein Seitenchat (globals.css blendet ihn aus) */}
      <section ref={leisteRef} className="panel uebung-leiste" data-tutor-pause={pruefung && !abgegeben ? "" : undefined}>
        {pruefung && !abgegeben ? (
          <>
            <b className={`uebung-uhr${rest < 60 ? " knapp" : ""}`} aria-live="off">
              ⏱ {Math.floor(rest / 60)}:{String(rest % 60).padStart(2, "0")}
            </b>
            <span className="leise klein">Prüfungsmodus: keine Lösungen bis zur Abgabe.</span>
            <button type="button" className="knopf klein" onClick={abgeben}>
              Abgeben
            </button>
          </>
        ) : (
          <>
            {!zf && (
              <>
            <button type="button" className={`knopf klein${modus === "ueben" && !abgegeben ? "" : " geist"}`} onClick={() => neuStarten("ueben")}>
              Üben
            </button>
            <span className="reihe" style={{ gap: 6 }}>
              <Auswahl className="eingabe schmal" value={minuten} onChange={(e) => setMinuten(Number(e.target.value))} aria-label="Zeit für den Prüfungsmodus">
                {[5, 10, 15, 20, 30, 45, 50].map((m) => (
                  <option key={m} value={m}>
                    {m} Minuten
                  </option>
                ))}
              </Auswahl>
              <button type="button" className="knopf geist klein" onClick={() => neuStarten("pruefung")}>
                Prüfungsmodus starten
              </button>
              <Info>Wie bei einer echten Prüfung: mit Uhr, ohne Lösungen zwischendurch. Am Ende siehst du Punkte, Note und was falsch war – das kommt auch ins Fehlerheft.</Info>
            </span>
            {mehrKnopf}
              </>
            )}
            <button
              type="button"
              className="knopf geist klein warn-text"
              onClick={() => {
                if (!window.confirm("Dieses Übungsset löschen?")) return;
                starten(async () => {
                  await setLoeschen(set.id);
                  router.push("/uebungen");
                });
              }}
            >
              Löschen
            </button>
          </>
        )}
      </section>
      {meldung && (
        <p className="meldung ok klein" role="status">
          {meldung}
        </p>
      )}
      {set.status === "fehler" && set.fehler && <p className="meldung fehler klein">{set.fehler}</p>}

      {pruefung && abgegeben && (
        <section className="panel uebung-ergebnis" role="status">
          {ergebnis ? (
            ergebnis.gesamt ? (
              <>
                <b className="uebung-note">{ergebnis.note ? `Note ${ergebnis.note} – ${NOTE_TEXT[ergebnis.note]}` : "Ausgewertet"}</b>
                <span>
                  {ergebnis.richtig} von {ergebnis.gesamt} richtig ({Math.round((ergebnis.richtig / ergebnis.gesamt) * 100)} %). Falsches steht jetzt in deinem Fehlerheft.
                </span>
              </>
            ) : (
              <span>Keine bewertbaren Aufgaben bearbeitet.</span>
            )
          ) : (
            <span>Wird ausgewertet …</span>
          )}
          <div className="reihe" style={{ gap: 8 }}>
            <button type="button" className="knopf klein" onClick={() => neuStarten("pruefung")}>
              Neuer Versuch
            </button>
            <Link href="/uebungen/fehlerheft" className="knopf geist klein">
              Zum Fehlerheft
            </Link>
          </div>
        </section>
      )}

      <ErgebnisSammler
        key={runde}
        quelle={`set:${set.id}`}
        pruefung={pruefung}
        abgegeben={abgegeben}
        weiter={(e) => ergebnisse.current.set(`${e.blockId}:${e.nr}`, e)}
      >
        {aufgaben}
      </ErgebnisSammler>

      {pruefung && !abgegeben && (
        <div className="reihe" style={{ justifyContent: "center" }}>
          <button type="button" className="knopf" onClick={abgeben}>
            Abgeben
          </button>
        </div>
      )}

      {versuche.length > 0 && (
        <section className="panel stapel" style={{ gap: 6 }}>
          <h2 style={{ fontSize: 18 }}>Bisherige Prüfungsversuche</h2>
          <ul className="klein" style={{ margin: 0, paddingLeft: 18 }}>
            {versuche.map((v) => (
              <li key={v.id}>
                {v.wann}: {v.richtig} von {v.gesamt}
                {v.note ? ` · Note ${v.note}` : ""}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
