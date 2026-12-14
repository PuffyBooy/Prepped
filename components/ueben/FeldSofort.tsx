"use client";
import "./ueben.css";
import { useCallback, useState, useSyncExternalStore, type FocusEvent } from "react";
import { useUebung } from "@/components/bloecke/uebung-kontext";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/**
 * Schalter „feld_sofort“: Ein Lücken- oder Zahlenfeld meldet sich beim Verlassen leise – grüner Rand oder oranger Rand
 * mit „nochmal schauen“, OHNE die Lösung zu zeigen. Geprüft wird mit der Logik, die die Übung ohnehin hat
 * (antwortStimmt, lib/rechnen.ts, lib/mathe.ts).
 *   - nur wenn das Feld etwas enthält; beim Weitertippen verschwindet die Markierung wieder
 *   - nie im Prüfungsmodus (Übungsset-Prüfung, Probeschularbeit, Probe-Matura: UebungsKontext.pruefung)
 *   - nach „Prüfen“ übernimmt die normale Auswertung (mit „Warum falsch?“) – die Übung blendet das hier dann aus,
 *     es gibt also nie zwei Hinweise am selben Feld
 * app/layout.tsx setzt <html data-feld-sofort>, wenn der Schalter für die Person an ist (am Server/beim Hydrieren: aus).
 */
export function feldSofortAn(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.hasAttribute("data-feld-sofort");
}

const nichts = () => () => {};

type Stand = "ok" | "schauen";

export function useFeldSofort() {
  const an = useSyncExternalStore(nichts, feldSofortAn, () => false);
  const { pruefung } = useUebung();
  const aktiv = an && !pruefung;
  const [stand, setStand] = useState<Record<string, Stand>>({});

  /** beim Verlassen: richtig() wird nur aufgerufen, wenn etwas im Feld steht */
  const verlassen = useCallback(
    (schluessel: string | number, wert: string, richtig: () => boolean, e?: FocusEvent<HTMLElement>) => {
      if (!aktiv) return;
      // Fokus geht auf „Prüfen“ (oder „Schritt zeigen“, Knöpfe mit data-pruefen): dort kommt gleich die echte Rückmeldung
      const ziel = e?.relatedTarget;
      if (ziel instanceof HTMLElement && ziel.hasAttribute("data-pruefen")) return;
      const k = String(schluessel);
      setStand((s) => {
        const n = { ...s };
        if (!wert.trim()) delete n[k];
        else n[k] = richtig() ? "ok" : "schauen";
        return n;
      });
    },
    [aktiv],
  );
  const aendern = useCallback((schluessel: string | number) => {
    setStand((s) => {
      if (!(String(schluessel) in s)) return s;
      const n = { ...s };
      delete n[String(schluessel)];
      return n;
    });
  }, []);
  const leeren = useCallback(() => setStand({}), []);
  /** Zusatz für className („ feld-ok“ / „ feld-schauen“) – aus, solange `aus` (z. B. schon geprüft) */
  const klasse = (schluessel: string | number, aus = false) => {
    const s = aktiv && !aus ? stand[String(schluessel)] : undefined;
    return s === "ok" ? " feld-ok" : s === "schauen" ? " feld-schauen" : "";
  };
  const zustand = (schluessel: string | number, aus = false): Stand | null => (aktiv && !aus ? (stand[String(schluessel)] ?? null) : null);
  return { aktiv, verlassen, aendern, leeren, klasse, zustand };
}

/** Der kleine Text neben dem Feld („nochmal schauen“; bei grün nur für Bildschirmleser) */
export function FeldHinweis({ zustand }: { zustand: Stand | null }) {
  const t = TEXTE[useSprache()].feld;
  return (
    <span className="feld-sofort-hinweis" role="status" aria-live="polite" data-zustand={zustand ?? undefined}>
      {zustand === "schauen" ? t.schauen : zustand === "ok" ? <span className="sr-only">{t.passt}</span> : null}
    </span>
  );
}
