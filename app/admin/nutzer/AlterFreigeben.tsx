"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { alterSetzenAktion } from "./alter-aktionen";
import { useGrosseAktion } from "@/components/GrosseAktion";
import { TEXTE } from "./texte";

/**
 * Admin → Personen, Zeile einer Schüler:in mit „unter 14“: Angabe auf „mindestens 14“ ändern (nur der Admin darf das
 * ohne Eltern-Zustimmung, lib/eltern.ts mind14AdminSetzen). Mit Rückfrage.
 */
export default function AlterFreigeben({ userId }: { userId: string }) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  // große Aktion (Pflicht-2FA, lib/grosse-aktion.ts)
  const bestaetigt = useGrosseAktion();
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <>
      {" "}
      <button
        type="button"
        className="link klein"
        data-alter-freigeben={userId}
        disabled={laeuft}
        onClick={() => {
          if (!confirm(t.alterFrage)) return;
          starten(async () => {
            const r = await bestaetigt(() => alterSetzenAktion(userId, true));
            if (!r) return;
            setMeldung(r);
            router.refresh();
          });
        }}
      >
        {t.alterKnopf}
      </button>
      {meldung && !meldung.ok && <span className="meldung fehler klein">{m(meldung.text)}</span>}
    </>
  );
}
