"use client";
import Auswahl from "@/components/Auswahl";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { rolleSetzen } from "../aktionen";
import { useGrosseAktion } from "@/components/GrosseAktion";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

const ROLLEN = ["mitglied", "lehrkraft", "admin"].map((wert) => ({ wert }));

/** Auswahl der Rolle in der Nutzerliste (die eigene Rolle lässt sich nicht ändern). */
export default function RolleWaehlen({ userId, rolle, istIch }: { userId: string; rolle: string; istIch: boolean }) {
  const router = useRouter();
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const [laeuft, starten] = useTransition();
  const [fehler, setFehler] = useState<string | null>(null);
  // Rolle ändern = große Aktion (Pflicht-2FA, lib/grosse-aktion.ts)
  const bestaetigt = useGrosseAktion();
  if (istIch) return <span>{t.rolleWahl[rolle] ?? rolle}</span>;
  return (
    <span className="stapel" style={{ gap: 4 }}>
      <Auswahl
        className="eingabe"
        style={{ padding: "5px 8px", width: "auto" }}
        value={rolle}
        disabled={laeuft}
        aria-label={t.rolleLabel}
        onChange={(e) => {
          const neu = e.target.value;
          if (neu === "admin" && !window.confirm(t.zumAdmin)) return;
          starten(async () => {
            const r = await bestaetigt(() => rolleSetzen(userId, neu));
            if (!r) return; // abgebrochen – Rolle bleibt
            setFehler(r.ok ? null : r.text);
            router.refresh();
          });
        }}
      >
        {ROLLEN.map((r) => (
          <option key={r.wert} value={r.wert}>
            {t.rolleWahl[r.wert]}
          </option>
        ))}
      </Auswahl>
      {fehler && <small className="meldung fehler">{m(fehler)}</small>}
    </span>
  );
}
