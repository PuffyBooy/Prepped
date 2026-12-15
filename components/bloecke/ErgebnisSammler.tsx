"use client";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { ergebnisseMelden } from "@/app/uebungen/aktionen";
import { useFokusMelden } from "@/components/ueben/FokusSitzung";
import { UebungsKontext, type Entwurf, type UebungsErgebnis } from "./uebung-kontext";

/**
 * Sammelt die Ergebnisse der Übungen (z. B. alle Lücken nach „Prüfen“) und schickt sie gebündelt an den Server:
 * Falsches kommt ins Fehlerheft. `quelle` = "seite:45" oder "set:12". Zusätzlich gehen sie an `weiter` (Auswertung).
 */
export default function ErgebnisSammler({
  quelle,
  kiQuelle,
  weiter,
  pruefung,
  abgegeben,
  entwurf,
  zahlenRunde,
  children,
}: {
  quelle: string | null;
  /** für Server-Aktionen (Foto der Rechnung, Schreibaufgabe), auch wenn nichts ins Fehlerheft soll (z. B. Lehrkraft) */
  kiQuelle?: string | null;
  weiter?: (e: UebungsErgebnis) => void;
  pruefung?: boolean;
  abgegeben?: boolean;
  /** Eingaben bis zur Abgabe merken (Probe-Matura); fehlt es, merkt sich jede Übung ihre Eingaben selbst */
  entwurf?: Entwurf;
  /** „Nochmal mit neuen Zahlen“ (Schalter naechster_schritt): andere Zufallszahlen beim Rechnen; fehlt = wie bisher */
  zahlenRunde?: number;
  children: React.ReactNode;
}) {
  const puffer = useRef<UebungsErgebnis[]>([]);
  const zeit = useRef<ReturnType<typeof setTimeout> | null>(null);
  const weiterRef = useRef(weiter);
  useEffect(() => {
    weiterRef.current = weiter;
  });

  const senden = useCallback(() => {
    const liste = puffer.current.splice(0);
    if (!quelle || !liste.length) return;
    ergebnisseMelden(
      quelle,
      liste.map(({ blockId, nr, frage, deine, loesung, richtig, tipps, variante }) => ({
        blockId,
        nr,
        frage: frage.slice(0, 4000),
        deine: deine.slice(0, 2000),
        loesung: loesung.slice(0, 4000),
        richtig,
        tipps: tipps ?? 0,
        ...(variante ? { variante: true } : {}),
      })),
    ).catch(() => {});
  }, [quelle]);

  // beim Verlassen der Seite nichts verlieren
  useEffect(
    () => () => {
      if (zeit.current) clearTimeout(zeit.current);
      senden();
    },
    [senden],
  );

  // Schalter „fokus_sitzung“: auch an die Fokus-Sitzung (nur wenn eine auf der Seite ist, nie im Prüfungsmodus)
  const fokus = useFokusMelden();
  const melden = useCallback(
    (e: UebungsErgebnis) => {
      weiterRef.current?.(e);
      if (!pruefung) fokus?.(e);
      puffer.current.push(e);
      if (zeit.current) clearTimeout(zeit.current);
      zeit.current = setTimeout(senden, 400);
    },
    [senden, pruefung, fokus],
  );

  const kq = kiQuelle ?? quelle;
  const wert = useMemo(() => ({ melden, pruefung, abgegeben, quelle: kq, entwurf, zahlenRunde }), [melden, pruefung, abgegeben, kq, entwurf, zahlenRunde]);
  return <UebungsKontext.Provider value={wert}>{children}</UebungsKontext.Provider>;
}
