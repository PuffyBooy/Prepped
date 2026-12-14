"use client";
import "./lehrer.css";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSprache } from "@/components/SprachKontext";
import type { Sprache } from "@/lib/sprache";

/**
 * Ausbau interaktiv · „Lehrer-Ansicht lebt“ (Schalter „lehrer_live“, lib/lehrer-live.ts): fragt alle 25 s
 * GET /api/unterricht/live – nur, solange der Tab sichtbar ist (document.visibilityState), beim Zurückkommen sofort.
 *   - Neue oder erledigte Einreichungen: router.refresh() (Seite holt ihre Daten neu, ohne Neuladen) und die neuen
 *     Einträge ([data-einreichung]) werden kurz hervorgehoben.
 *   - <LiveZaehler kursId=…>: „3 arbeiten gerade an Brüche“, die Zahl tickt sichtbar (ohne Bewegung bei
 *     prefers-reduced-motion bzw. „Bewegung reduzieren“, lehrer.css).
 */

export const LIVE_TAKT_MS = 25_000;

type KursLive = { aktiv: number; thema: string | null };
export type LiveStandDaten = { offen: number; neueste: number; kurse: Record<number, KursLive> };

const TEXTE: Record<Sprache, { arbeiten: (n: number, thema: string | null) => string; niemand: string; label: string }> = {
  de: {
    arbeiten: (n, thema) => `${n.toLocaleString("de-AT")} ${n === 1 ? "arbeitet" : "arbeiten"} gerade${thema ? ` an ${thema}` : ""}`,
    niemand: "Gerade arbeitet niemand am Kurs-Stoff",
    label: "Gerade aktiv (letzte 5 Minuten)",
  },
  en: {
    arbeiten: (n, thema) => `${n.toLocaleString("en-GB")} ${n === 1 ? "student is" : "students are"} working${thema ? ` on ${thema}` : ""} right now`,
    niemand: "Nobody is working on the course material right now",
    label: "Active now (last 5 minutes)",
  },
};

const Kontext = createContext<{ stand: LiveStandDaten; themen: Record<string, string> } | null>(null);

/** Hebt Einreichungen mit höherer Nummer als `seit` kurz hervor (nach dem Neuladen der Daten erscheinen sie erst) */
function neueHervorheben(seit: number) {
  let runden = 0;
  const gesehen = new Set<Element>();
  const t = setInterval(() => {
    document.querySelectorAll<HTMLElement>("[data-einreichung]").forEach((el) => {
      if (Number(el.dataset.einreichung) > seit && !gesehen.has(el)) {
        gesehen.add(el);
        el.classList.add("live-neu");
        setTimeout(() => el.classList.remove("live-neu"), 8000);
      }
    });
    if (++runden > 20) clearInterval(t);
  }, 300);
}

/** nurEinreichungen: ohne Kurs-Zahlen (Seite Einreichungen) – spart die Abfrage am Server */
export default function LehrerLive({ start, themen, nurEinreichungen = false, children }: { start: LiveStandDaten; themen: Record<string, string>; nurEinreichungen?: boolean; children?: React.ReactNode }) {
  const [stand, setStand] = useState(start);
  const standRef = useRef(start);
  const router = useRouter();
  useEffect(() => {
    let zuletzt = Date.now();
    let laeuft = false;
    let aus = false;
    const holen = async () => {
      if (laeuft || document.visibilityState !== "visible") return;
      laeuft = true;
      zuletzt = Date.now();
      try {
        const r = await fetch(nurEinreichungen ? "/api/unterricht/live?nur=einreichungen" : "/api/unterricht/live", { cache: "no-store", headers: { accept: "application/json" } });
        if (!r.ok) return;
        const neu = (await r.json()) as LiveStandDaten & { ok: boolean };
        if (aus || !neu.ok) return;
        const alt = standRef.current;
        standRef.current = neu;
        setStand({ offen: neu.offen, neueste: neu.neueste, kurse: neu.kurse });
        if (neu.neueste !== alt.neueste || neu.offen !== alt.offen) {
          router.refresh();
          if (neu.neueste > alt.neueste) neueHervorheben(alt.neueste);
        }
      } catch {
        /* offline – beim nächsten Mal */
      } finally {
        laeuft = false;
      }
    };
    const takt = setInterval(() => void holen(), LIVE_TAKT_MS);
    const sichtbar = () => {
      if (document.visibilityState === "visible" && Date.now() - zuletzt > LIVE_TAKT_MS) void holen();
    };
    document.addEventListener("visibilitychange", sichtbar);
    return () => {
      aus = true;
      clearInterval(takt);
      document.removeEventListener("visibilitychange", sichtbar);
    };
  }, [router, nurEinreichungen]);
  return <Kontext.Provider value={{ stand, themen }}>{children}</Kontext.Provider>;
}

/** „3 arbeiten gerade an Brüche“ für einen Kurs (innerhalb von <LehrerLive>). leer: auch bei 0 eine ruhige Zeile. */
export function LiveZaehler({ kursId, leer = false }: { kursId: number; leer?: boolean }) {
  const k = useContext(Kontext);
  const t = TEXTE[useSprache()];
  const daten = k?.stand.kurse[kursId] ?? { aktiv: 0, thema: null };
  // tickt die Zahl hoch? (vorigen Wert im Zustand merken – Muster „Zustand beim Rendern anpassen“)
  const [vorher, setVorher] = useState(daten.aktiv);
  const [hoch, setHoch] = useState(false);
  if (vorher !== daten.aktiv) {
    setHoch(daten.aktiv > vorher);
    setVorher(daten.aktiv);
  }
  if (!k) return null;
  const thema = daten.thema ? (k.themen[daten.thema] ?? null) : null;
  if (!daten.aktiv && !leer) return <span className="live-zaehler" data-kurs-live={kursId} data-aktiv="0" aria-live="polite" hidden />;
  const text = daten.aktiv ? t.arbeiten(daten.aktiv, thema) : t.niemand;
  const [zahl, ...rest] = daten.aktiv ? text.split(" ") : ["", text];
  return (
    <span className={`live-zaehler${daten.aktiv ? " an" : ""}`} data-kurs-live={kursId} data-aktiv={daten.aktiv} title={t.label} aria-live="polite">
      <span className="live-punkt" aria-hidden />
      {daten.aktiv > 0 && (
        <b key={daten.aktiv} className={hoch ? "live-zahl tickt" : "live-zahl"}>
          {zahl}
        </b>
      )}{" "}
      {rest.join(" ")}
    </span>
  );
}
