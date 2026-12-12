"use client";
import { useState, useTransition } from "react";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { kiPruefungAktion } from "./aktionen";
import { TEXTE } from "./texte";

/** Knopf „Prüflauf starten“ (Admin → KI) */
export default function Prueflauf({ bereit }: { bereit: boolean }) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const [e, setE] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <button type="button" className="knopf geist" style={{ justifySelf: "start" }} disabled={!bereit || laeuft} onClick={() => starten(async () => setE(await kiPruefungAktion()))}>
        {laeuft ? t.prueflaufLaeuft : t.prueflaufStarten}
      </button>
      {e && (
        <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`} role="status">
          {m(e.text)}
        </p>
      )}
    </div>
  );
}
