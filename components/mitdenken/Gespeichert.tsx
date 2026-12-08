"use client";

import "./mitdenken.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { mitdenkenAn, useMitdenken } from "./an";

/**
 * „Gespeichert ✓“ (Schalter „mitdenken“): ein einheitlicher kleiner Hinweis neben Feldern und Knöpfen, die bisher
 * still gespeichert haben.
 *
 *   const g = useGespeichert();
 *   onChange={() => starten(async () => { await g.merken(() => aktion(…)); })}
 *   <Gespeichert g={g} />
 *
 * `merken` ruft die Speicher-Funktion auf und gibt ihr Ergebnis unverändert zurück (auch Fehler) – der Ablauf bleibt
 * also genau wie vorher, der Hinweis schaut nur zu. Ergebnis `{ ok: false }` oder `{ fehler: … }` zählt als Fehler.
 * Zustände: „Speichert …“ (erst nach 400 ms, damit es bei schnellem Speichern nicht blinkt), „Gespeichert ✓“
 * (verschwindet nach 2 s), „Nicht gespeichert – nochmal versuchen“, ohne Netz „Kein Netz – nicht gespeichert“
 * (eine Warteschlange für später gibt es nicht).
 * `fehlerStill`: wo die Stelle Fehler schon selbst meldet – dann zeigt der Hinweis nur „Speichert …“ und „Gespeichert ✓“.
 * Mehrere Felder mit einem Hook: `merken(f, "schluessel")` und `<Gespeichert g={g} fuer="schluessel" />`.
 * Schalter aus: `merken` ruft nur die Funktion auf, der Hinweis rendert nichts.
 */
export type SpeicherZustand = "speichert" | "ok" | "fehler" | "offline";
export type GespeichertStand = {
  zustand: SpeicherZustand | null;
  bei: string | null;
  merken: <T>(f: () => T | Promise<T>, bei?: string) => Promise<T>;
  nochmal: () => void;
};

const OK_DAUER = 2000;
const SPEICHERT_AB = 400;

function fehlgeschlagen(r: unknown): boolean {
  if (!r || typeof r !== "object") return false;
  const x = r as { ok?: unknown; fehler?: unknown };
  return x.ok === false || Boolean(x.fehler);
}

export function useGespeichert({ fehlerStill = false }: { fehlerStill?: boolean } = {}): GespeichertStand {
  const [stand, setStand] = useState<{ zustand: SpeicherZustand | null; bei: string | null }>({ zustand: null, bei: null });
  const uhr = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nummer = useRef(0);
  const letzte = useRef<{ f: () => unknown; bei?: string } | null>(null);

  useEffect(
    () => () => {
      if (uhr.current) clearTimeout(uhr.current);
    },
    [],
  );

  const merken = useCallback(
    async <T,>(f: () => T | Promise<T>, bei?: string): Promise<T> => {
      if (!mitdenkenAn()) return f();
      const n = ++nummer.current;
      letzte.current = { f, bei };
      const key = bei ?? null;
      if (uhr.current) clearTimeout(uhr.current);
      setStand((s) => (s.bei === key && s.zustand === "ok" ? s : { zustand: null, bei: key }));
      uhr.current = setTimeout(() => {
        if (n === nummer.current) setStand({ zustand: "speichert", bei: key });
      }, SPEICHERT_AB);
      const ende = (zustand: SpeicherZustand | null) => {
        if (n !== nummer.current) return;
        if (uhr.current) clearTimeout(uhr.current);
        setStand({ zustand, bei: key });
        if (zustand === "ok")
          uhr.current = setTimeout(() => {
            if (n === nummer.current) setStand({ zustand: null, bei: key });
          }, OK_DAUER);
      };
      const schiefgegangen = () => ende(fehlerStill ? null : typeof navigator !== "undefined" && navigator.onLine === false ? "offline" : "fehler");
      try {
        const r = await f();
        if (fehlgeschlagen(r)) schiefgegangen();
        else ende("ok");
        return r;
      } catch (e) {
        schiefgegangen();
        throw e;
      }
    },
    [fehlerStill],
  );

  const nochmal = useCallback(() => {
    const l = letzte.current;
    if (l) merken(l.f, l.bei).catch(() => {});
  }, [merken]);

  return { zustand: stand.zustand, bei: stand.bei, merken, nochmal };
}

const TEXT: Record<SpeicherZustand, string> = {
  speichert: "Speichert …",
  ok: "Gespeichert ✓",
  fehler: "Nicht gespeichert",
  offline: "Kein Netz – nicht gespeichert",
};

/** Der Hinweis selbst. Die Live-Region ist immer da (sonst lesen Screenreader die erste Meldung nicht vor). */
export default function Gespeichert({ g, fuer, className }: { g: GespeichertStand; fuer?: string; className?: string }) {
  const an = useMitdenken();
  if (!an) return null;
  const zustand = fuer === undefined || g.bei === fuer ? g.zustand : null;
  return (
    <span className={`gespeichert${zustand ? ` gs-${zustand}` : ""}${className ? ` ${className}` : ""}`} role="status" aria-live="polite" data-gespeichert={zustand ?? ""}>
      {zustand && TEXT[zustand]}
      {(zustand === "fehler" || zustand === "offline") && (
        <>
          {" – "}
          <button type="button" className="gs-nochmal" onClick={g.nochmal}>
            nochmal versuchen
          </button>
        </>
      )}
    </span>
  );
}
