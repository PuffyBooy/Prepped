"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { jobAbbrechenAktion, jobNochmalAktion } from "../aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/** „Nochmal“ bei gescheiterten, „Abbrechen“ bei wartenden Jobs */
export default function JobKnoepfe({ id, status }: { id: number; status: string }) {
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState("");
  const router = useRouter();
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const los = (aktion: (id: number) => Promise<{ ok: boolean; text: string }>) =>
    starten(async () => {
      const r = await aktion(id);
      setMeldung(r.text);
      router.refresh();
    });
  if (meldung) return <span className="leise klein">{m(meldung)}</span>;
  if (status === "fehler" || status === "abgebrochen")
    return (
      <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => los(jobNochmalAktion)}>
        {t.nochmal}
      </button>
    );
  if (status === "wartet")
    return (
      <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => los(jobAbbrechenAktion)}>
        {t.abbrechen}
      </button>
    );
  return null;
}

/** Solange etwas wartet oder läuft: alle 4 Sekunden neu laden */
export function Aktualisieren({ aktiv }: { aktiv: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!aktiv) return;
    const t = setInterval(() => router.refresh(), 4000);
    return () => clearInterval(t);
  }, [aktiv, router]);
  return null;
}
