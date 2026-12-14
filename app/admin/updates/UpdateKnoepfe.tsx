"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";
import { useGrosseAktion } from "@/components/GrosseAktion";
import { testsystemAktion, updateJetztAktion, updateModusAktion, zurueckZurVorigenAktion } from "./aktionen";

type Ergebnis = { ok: boolean; text: string };

// Alles hier ist eine große Aktion: Pflicht-2FA (lib/grosse-aktion.ts) – useGrosseAktion fragt vorher nach dem Code

function Meldung({ e }: { e: Ergebnis | null }) {
  const m = useMeldung();
  return e ? <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{m(e.text)}</p> : null;
}

/** automatisch / nur auf Knopfdruck */
export function ModusWahl({ modus }: { modus: "auto" | "knopf" }) {
  const [e, setE] = useState<Ergebnis | null>(null);
  const [laeuft, starten] = useTransition();
  const bestaetigt = useGrosseAktion();
  const t = TEXTE[useSprache()];
  const waehlen = (m: "auto" | "knopf", feld: HTMLInputElement) =>
    starten(async () => {
      const r = await bestaetigt(() => updateModusAktion(m));
      if (r) return setE(r);
      // abgebrochen: wieder die gespeicherte Wahl anzeigen
      const alt = feld.closest(".stapel")?.querySelector<HTMLInputElement>(`input[name="modus"][value="${modus}"]`);
      if (alt) alt.checked = true;
    });
  return (
    <div className="stapel" style={{ gap: 6 }}>
      <label className="haken">
        <input type="radio" name="modus" value="auto" defaultChecked={modus === "auto"} disabled={laeuft} onChange={(ev) => waehlen("auto", ev.currentTarget)} />
        <span>
          <b>{t.automatisch}</b> <span className="leise klein">{t.automatischHilfe}</span>
        </span>
      </label>
      <label className="haken">
        <input type="radio" name="modus" value="knopf" defaultChecked={modus === "knopf"} disabled={laeuft} onChange={(ev) => waehlen("knopf", ev.currentTarget)} />
        <span>
          <b>{t.knopfdruck}</b> <span className="leise klein">{t.knopfdruckHilfe}</span>
        </span>
      </label>
      <Meldung e={e} />
    </div>
  );
}

export function JetztKnopf({ angefordert }: { angefordert: boolean }) {
  const [e, setE] = useState<Ergebnis | null>(null);
  const [laeuft, starten] = useTransition();
  const bestaetigt = useGrosseAktion();
  const t = TEXTE[useSprache()];
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <button type="button" className="knopf" style={{ justifySelf: "start" }} disabled={laeuft || angefordert} onClick={() => starten(async () => {
            const r = await bestaetigt(() => updateJetztAktion());
            if (r) setE(r);
          })}>
        {angefordert ? t.istAngefordert : t.jetztAktualisieren}
      </button>
      <Meldung e={e} />
    </div>
  );
}

export function ZurueckKnopf({ vorher, wieder = false, angefordert }: { vorher: string; wieder?: boolean; angefordert: boolean }) {
  const t = TEXTE[useSprache()];
  const name = wieder ? t.wiederNeuere : t.zurueckVorige;
  const [e, setE] = useState<Ergebnis | null>(null);
  const [laeuft, starten] = useTransition();
  const bestaetigt = useGrosseAktion();
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <button
        type="button"
        className="knopf geist"
        style={{ justifySelf: "start" }}
        disabled={laeuft || angefordert}
        onClick={() => {
          if (confirm(t.zurueckFrage(name, vorher))) starten(async () => {
            const r = await bestaetigt(() => zurueckZurVorigenAktion());
            if (r) setE(r);
          });
        }}
      >
        {angefordert ? t.istAngefordert : name}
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
  const bestaetigt = useGrosseAktion();
  const t = TEXTE[useSprache()];
  const los = (was: "start" | "start-neu" | "start-zweig" | "stopp") => starten(async () => {
            const r = await bestaetigt(() => testsystemAktion(was));
            if (r) setE(r);
          });
  if (angefordert) return <p className="meldung klein">{t.angefordert(angefordert === "stopp")}</p>;
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <div className="reihe">
        <button type="button" className="knopf geist" disabled={laeuft} onClick={() => los("start")}>
          {aktiv ? t.neuBefuellen : t.testStarten}
        </button>
        {neuMoeglich && (
          <button type="button" className="knopf geist" disabled={laeuft} onClick={() => los("start-neu")}>
            {t.mitNeuer}
          </button>
        )}
        {testZweig && (
          <button type="button" className="knopf geist" disabled={laeuft} onClick={() => los("start-zweig")}>
            {folgtZweig ? t.neuBefuellenZweig(testZweig) : t.zweigAnsehen(testZweig)}
          </button>
        )}
        {aktiv && (
          <button
            type="button"
            className="knopf geist"
            disabled={laeuft}
            onClick={() => {
              if (confirm(t.loeschenFrage)) los("stopp");
            }}
          >
            {t.loeschen}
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
