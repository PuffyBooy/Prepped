"use client";
import "./tipp-warum.css";
import { useState, useTransition } from "react";
import { fehlerDiagnose, type DiagnoseEingabe } from "@/lib/fehler-diagnose";
import { warumFalschKi } from "@/app/uebungen/warum-falsch";
import Md from "@/components/bloecke/Md";
import { bewegungAn } from "@/components/wow/bewegung";
import { useMitdenken } from "./an";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";
import { KiZustimmenLink } from "@/components/KiZustimmen";

/**
 * „Warum falsch?“ (Schalter „mitdenken“) neben einer falschen Antwort – nach dem Prüfen und im Fehlerheft.
 * Erst die Regeln ohne KI (lib/fehler-diagnose.ts); nur wenn keine passt, erklärt die KI (app/uebungen/warum-falsch.ts).
 * Schalter aus: nichts. Als <span>, damit es auch mitten im Lückentext stehen darf.
 */
export default function WarumFalsch({ frage, deine, richtig, formel, werte, stellen }: { frage: string } & DiagnoseEingabe) {
  const an = useMitdenken();
  const t = TEXTE[useSprache()].warum;
  const m = useMeldung();
  const [antwort, setAntwort] = useState<{ text: string; ki: boolean; ok: boolean } | null>(null);
  const [laeuft, starten] = useTransition();
  if (!an) return null;
  const fragen = () => {
    const regel = fehlerDiagnose({ deine, richtig, formel, werte, stellen });
    if (regel) {
      setAntwort({ text: regel.text, ki: false, ok: true });
      return;
    }
    starten(async () => {
      try {
        const r = await warumFalschKi(frage, deine, Array.isArray(richtig) ? richtig[0] : richtig);
        setAntwort({ text: r.ok ? r.text : (m(r.text) ?? r.text), ki: r.ok, ok: r.ok });
      } catch {
        setAntwort({ text: t.fehler, ki: false, ok: false });
      }
    });
  };
  return (
    <span className="warum-falsch" data-bewegt={antwort && bewegungAn() ? "" : undefined}>
      {!antwort && (
        <button type="button" className="warum-knopf" onClick={fragen} disabled={laeuft} aria-busy={laeuft || undefined}>
          {laeuft ? t.ueberlegt : t.knopf}
        </button>
      )}
      <span className="warum-text" role="status" aria-live="polite">
        {antwort &&
          (antwort.ki ? (
            <>
              <Md text={antwort.text} inline kiAntwort /> <small className="leise">{t.ki}</small>
            </>
          ) : (
            <>
              {antwort.text}
              {!antwort.ok && <KiZustimmenLink text={antwort.text} />}
            </>
          ))}
      </span>
    </span>
  );
}
