"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { testsystemAktion, updateJetztAktion, updateModusAktion, zurueckZurVorigenAktion } from "./aktionen";

type Ergebnis = { ok: boolean; text: string };

function Meldung({ e }: { e: Ergebnis | null }) {
  return e ? <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{e.text}</p> : null;
}

/** automatisch / nur auf Knopfdruck */
export function ModusWahl({ modus }: { modus: "auto" | "knopf" }) {
  const [e, setE] = useState<Ergebnis | null>(null);
  const [laeuft, starten] = useTransition();
  const waehlen = (m: "auto" | "knopf") => starten(async () => setE(await updateModusAktion(m)));
  return (
    <div className="stapel" style={{ gap: 6 }}>
      <label className="haken">
        <input type="radio" name="modus" value="auto" defaultChecked={modus === "auto"} disabled={laeuft} onChange={() => waehlen("auto")} />
        <span>
          <b>Automatisch</b> <span className="leise klein">– neue Versionen kommen von selbst (empfohlen)</span>
        </span>
      </label>
      <label className="haken">
        <input type="radio" name="modus" value="knopf" defaultChecked={modus === "knopf"} disabled={laeuft} onChange={() => waehlen("knopf")} />
        <span>
          <b>Nur auf Knopfdruck</b> <span className="leise klein">– du siehst, was neu ist, und entscheidest selbst (z. B. erst im Testsystem ausprobieren)</span>
        </span>
      </label>
      <Meldung e={e} />
    </div>
  );
}

export function JetztKnopf({ angefordert }: { angefordert: boolean }) {
  const [e, setE] = useState<Ergebnis | null>(null);
  const [laeuft, starten] = useTransition();
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <button type="button" className="knopf" style={{ justifySelf: "start" }} disabled={laeuft || angefordert} onClick={() => starten(async () => setE(await updateJetztAktion()))}>
        {angefordert ? "Ist angefordert …" : "Jetzt aktualisieren"}
      </button>
      <Meldung e={e} />
    </div>
  );
}

export function ZurueckKnopf({ vorher, wieder = false, angefordert }: { vorher: string; wieder?: boolean; angefordert: boolean }) {
  const name = wieder ? "Wieder auf die neuere Version" : "Zurück zur vorigen Version";
  const [e, setE] = useState<Ergebnis | null>(null);
  const [laeuft, starten] = useTransition();
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <button
        type="button"
        className="knopf geist"
        style={{ justifySelf: "start" }}
        disabled={laeuft || angefordert}
        onClick={() => {
          if (confirm(`${name}${vorher ? ` (${vorher})` : ""}? Die Daten bleiben, wie sie sind.`)) starten(async () => setE(await zurueckZurVorigenAktion()));
        }}
      >
        {angefordert ? "Ist angefordert …" : name}
      </button>
      <Meldung e={e} />
    </div>
  );
}

export function TestsystemKnoepfe({
  laeuft: aktiv,
  neuMoeglich,
  angefordert,
  testZweig,
  folgtZweig,
}: {
  laeuft: boolean;
  neuMoeglich: boolean;
  angefordert: string | null;
  /** Zweig für „Test-Zweig ansehen“ (leer: Server meldet ihn noch nicht) */
  testZweig: string;
  /** das Testsystem folgt diesem Zweig schon */
  folgtZweig: boolean;
}) {
  const [e, setE] = useState<Ergebnis | null>(null);
  const [laeuft, starten] = useTransition();
  const los = (was: "start" | "start-neu" | "start-zweig" | "stopp") => starten(async () => setE(await testsystemAktion(was)));
  if (angefordert) return <p className="meldung klein">Angefordert ({angefordert === "stopp" ? "löschen" : "starten"}) – der Server beginnt in den nächsten 2 Minuten.</p>;
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <div className="reihe">
        <button type="button" className="knopf geist" disabled={laeuft} onClick={() => los("start")}>
          {aktiv ? "Neu befüllen (jetzige Version)" : "Testsystem starten"}
        </button>
        {neuMoeglich && (
          <button type="button" className="knopf geist" disabled={laeuft} onClick={() => los("start-neu")}>
            Mit der neuen Version starten
          </button>
        )}
        {testZweig && (
          <button type="button" className="knopf geist" disabled={laeuft} onClick={() => los("start-zweig")}>
            {folgtZweig ? `Neu befüllen (Zweig ${testZweig})` : `Test-Zweig ansehen (${testZweig})`}
          </button>
        )}
        {aktiv && (
          <button
            type="button"
            className="knopf geist"
            disabled={laeuft}
            onClick={() => {
              if (confirm("Testsystem löschen? Alles, was dort geändert wurde, ist weg (die echte Seite bleibt unberührt).")) los("stopp");
            }}
          >
            Löschen
          </button>
        )}
      </div>
      <Meldung e={e} />
    </div>
  );
}

/** Solange etwas läuft: alle 10 Sekunden neu laden */
export function Aktualisieren({ aktiv }: { aktiv: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!aktiv) return;
    const t = setInterval(() => router.refresh(), 10_000);
    return () => clearInterval(t);
  }, [aktiv, router]);
  return null;
}
