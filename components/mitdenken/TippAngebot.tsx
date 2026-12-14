"use client";
import "./tipp-warum.css";
import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";
import Kaestchen from "@/components/wow/Kaestchen";
import { bewegungAn } from "@/components/wow/bewegung";
import { useUebung } from "@/components/bloecke/uebung-kontext";
import { useMitdenken } from "./an";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/**
 * „Tipp im richtigen Moment“ (Schalter „mitdenken“): Wer bei einer Aufgabe mit Tipps etwa 60 Sekunden nichts eingibt
 * (solange die Aufgabe sichtbar ist, seit der letzten Eingabe) oder zweimal falsch geprüft hat, bekommt leise
 * „Hängst du? Ersten Tipp zeigen?“ angeboten. Höchstens ein Angebot je Aufgabe und Seitenaufruf, immer nur eines
 * auf der Seite, nie im Prüfungsmodus, nicht wenn alle Tipps offen sind oder die Aufgabe gelöst ist.
 */
export const ANGEBOT_NACH_MS = 60_000;

/** Aufgaben, die ihr Angebot schon hatten (bleibt beim Neu-Aufbau der Übung, z. B. nach „Nochmal“) */
const erledigt = new Set<string>();
/** Immer nur ein Angebot auf der Seite (RUHE: gerade „Lass mich“ gesagt) */
const RUHE = " ruhe";
let platz: string | null = null;
const hoerer = new Set<() => void>();
const platzSetzen = (wert: string | null) => {
  platz = wert;
  for (const h of hoerer) h();
};
const abonnieren = (h: () => void) => {
  hoerer.add(h);
  return () => hoerer.delete(h);
};

/**
 * Der eine Platz für ein ungefragtes Angebot gilt auch für den Hinweis bei einer Fehlerserie (Schalter „fokus_sitzung“,
 * components/ueben/FokusSitzung.tsx): Tipp-Angebot (eine Aufgabe hängt) und Fehlerserie (drei Aufgaben hintereinander
 * daneben) stehen nie gleichzeitig da – wer zuerst kommt, hat den Platz.
 */
export function usePlatz() {
  return useSyncExternalStore(abonnieren, () => platz, () => null);
}
export function platzNehmen(id: string): boolean {
  if (platz !== null && platz !== id) return false;
  if (platz !== id) platzSetzen(id);
  return true;
}
export function platzFreigeben(id: string) {
  if (platz === id) platzSetzen(null);
}

/** Tipp von Hand aufgedeckt, während das Angebot steht: das Angebot ist damit erledigt */
export function angebotZurueckziehen(id: string) {
  if (platz !== id) return;
  erledigt.add(id);
  platzSetzen(null);
}

export type AngebotInfo = {
  /** eindeutig je Aufgabe, z. B. „blockId:2“ */
  id: string;
  /** aktuelle Eingabe – jede Änderung startet die 60 Sekunden neu */
  eingabe?: string;
  /** wie oft schon falsch geprüft */
  falsch?: number;
  geloest?: boolean;
};

export default function TippAngebot({ angebot, anzahl, gesamt, zeigen, anker }: { angebot: AngebotInfo; anzahl: number; gesamt: number; zeigen: () => void; anker: RefObject<HTMLElement | null> }) {
  const an = useMitdenken();
  const t = TEXTE[useSprache()].tipp;
  const { pruefung } = useUebung();
  const { id, eingabe = "", falsch = 0, geloest = false } = angebot;
  const [fertig, setFertig] = useState(false);
  const [abgelaufen, setAbgelaufen] = useState(false);
  const [sichtbar, setSichtbar] = useState(false);
  const aktiv = an && !pruefung && !geloest && !fertig && !erledigt.has(id) && anzahl < gesamt;
  // nach 60 Sekunden nur, solange die Aufgabe im Bild ist (wer weggescrollt hat, braucht das Angebot gerade nicht)
  const wunsch = aktiv && ((abgelaufen && sichtbar) || falsch >= 2);
  const belegt = useSyncExternalStore(abonnieren, () => platz, () => null);
  const zeigt = wunsch && belegt === id;

  // sichtbar = mindestens halb im Bild und der Tab ist offen
  useEffect(() => {
    const el = anker.current;
    if (!aktiv || !el || typeof IntersectionObserver === "undefined") return;
    let imBild = false;
    const neu = () => setSichtbar(imBild && document.visibilityState === "visible");
    const io = new IntersectionObserver((e) => {
      imBild = e.some((x) => x.isIntersecting);
      neu();
    }, { threshold: 0.5 });
    io.observe(el);
    document.addEventListener("visibilitychange", neu);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", neu);
    };
  }, [aktiv, anker]);

  // 60 Sekunden ohne Eingabe, solange sichtbar – jede Eingabe fängt von vorn an
  useEffect(() => {
    if (!aktiv || !sichtbar || abgelaufen) return;
    const t = setTimeout(() => setAbgelaufen(true), ANGEBOT_NACH_MS);
    return () => clearTimeout(t);
  }, [aktiv, sichtbar, abgelaufen, eingabe]);

  // Platz auf der Seite nehmen bzw. wieder freigeben
  useEffect(() => {
    if (wunsch && platz === null) platzSetzen(id);
    if (!wunsch && platz === id) platzSetzen(null);
  }, [wunsch, belegt, id]);
  useEffect(() => () => void (platz === id && platzSetzen(null)), [id]);

  if (!zeigt) return null;
  const schliessen = (ruhe: boolean) => {
    erledigt.add(id);
    setFertig(true);
    // „Lass mich“: eine Minute lang auch bei den anderen Aufgaben nichts anbieten
    if (ruhe) {
      platzSetzen(RUHE);
      setTimeout(() => platz === RUHE && platzSetzen(null), ANGEBOT_NACH_MS);
    }
  };
  return (
    <div className="tipp-angebot" role="status" aria-live="polite" data-bewegt={bewegungAn() ? "" : undefined}>
      <Kaestchen zustand="ruhig" groesse={30} className="nur-wow" />
      <span className="tipp-angebot-text">{t.text(anzahl === 0)}</span>
      <span className="tipp-angebot-knoepfe">
        <button
          type="button"
          className="knopf klein"
          onClick={() => {
            schliessen(false);
            zeigen();
          }}
        >
          {t.zeigen}
        </button>
        <button type="button" className="knopf geist klein" onClick={() => schliessen(true)}>
          {t.lassMich}
        </button>
      </span>
    </div>
  );
}
