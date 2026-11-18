"use client";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { ergebnisseMelden } from "@/app/uebungen/aktionen";
import { UebungsKontext, type UebungsErgebnis } from "./uebung-kontext";

/**
 * Sammelt die Ergebnisse der Übungen (z. B. alle Lücken nach „Prüfen“) und schickt sie gebündelt an den Server:
 * Falsches kommt ins Fehlerheft. `quelle` = "seite:45" oder "set:12". Zusätzlich gehen sie an `weiter` (Auswertung).
 */
export default function ErgebnisSammler({
  quelle,
  weiter,
  pruefung,
  abgegeben,
  children,
}: {
  quelle: string | null;
  weiter?: (e: UebungsErgebnis) => void;
  pruefung?: boolean;
  abgegeben?: boolean;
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
      liste.map(({ blockId, nr, frage, deine, loesung, richtig }) => ({ blockId, nr, frage: frage.slice(0, 4000), deine: deine.slice(0, 2000), loesung: loesung.slice(0, 4000), richtig })),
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

  const melden = useCallback(
    (e: UebungsErgebnis) => {
      weiterRef.current?.(e);
      puffer.current.push(e);
      if (zeit.current) clearTimeout(zeit.current);
      zeit.current = setTimeout(senden, 400);
    },
    [senden],
  );

  const wert = useMemo(() => ({ melden, pruefung, abgegeben }), [melden, pruefung, abgegeben]);
  return <UebungsKontext.Provider value={wert}>{children}</UebungsKontext.Provider>;
}
