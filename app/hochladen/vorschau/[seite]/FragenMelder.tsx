"use client";
/**
 * Vorschau der eigenen Seite (Selbst bauen): Hier geht nichts ins Fehlerheft. Wer aber den Kurz-Check o. ä. auswertet,
 * hat „Erste Fragen beantworten“ auf Heute erledigt (PA-004) – das wird einmal gemeldet.
 */
import { useMemo, useRef } from "react";
import { ersteFragenBeantwortet } from "@/app/erste-seite/aktionen";
import { UebungsKontext } from "@/components/bloecke/uebung-kontext";

export default function FragenMelder({ children }: { children: React.ReactNode }) {
  const gemeldet = useRef(false);
  const wert = useMemo(
    () => ({
      melden: () => {
        if (gemeldet.current) return;
        gemeldet.current = true;
        void ersteFragenBeantwortet().catch(() => {});
      },
    }),
    [],
  );
  return <UebungsKontext.Provider value={wert}>{children}</UebungsKontext.Provider>;
}
