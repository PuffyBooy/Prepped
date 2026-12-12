"use client";
import { useState, useTransition } from "react";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { bedeutungAktion } from "./aktionen";
import { TEXTE } from "./texte";

/** Schalter „Suche nach Bedeutung“ (Admin → KI) */
export default function Bedeutung({ an }: { an: boolean }) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const [e, setE] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  const los = (was: "an" | "aus" | "neu") => starten(async () => setE(await bedeutungAktion(was)));
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <div className="reihe">
        {an ? (
          <>
            <button type="button" className="knopf geist" disabled={laeuft} onClick={() => los("neu")}>
              {t.jetztAktualisieren}
            </button>
            <button type="button" className="knopf geist" disabled={laeuft} onClick={() => los("aus")}>
              {t.ausschalten}
            </button>
          </>
        ) : (
          <button type="button" className="knopf" disabled={laeuft} onClick={() => los("an")}>
            {t.einschalten}
          </button>
        )}
      </div>
      {e && (
        <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`} role="status">
          {m(e.text)}
        </p>
      )}
    </div>
  );
}
