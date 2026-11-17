"use client";
import Auswahl from "@/components/Auswahl";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { rolleSetzen } from "../aktionen";

const ROLLEN = [
  { wert: "mitglied", text: "Schüler" },
  { wert: "lehrkraft", text: "Lehrkraft" },
  { wert: "admin", text: "Admin" },
];

/** Auswahl der Rolle in der Nutzerliste (die eigene Rolle lässt sich nicht ändern). */
export default function RolleWaehlen({ userId, rolle, istIch }: { userId: string; rolle: string; istIch: boolean }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [fehler, setFehler] = useState<string | null>(null);
  if (istIch) return <span>{ROLLEN.find((r) => r.wert === rolle)?.text ?? rolle}</span>;
  return (
    <span className="stapel" style={{ gap: 4 }}>
      <Auswahl
        className="eingabe"
        style={{ padding: "5px 8px", width: "auto" }}
        value={rolle}
        disabled={laeuft}
        aria-label="Rolle"
        onChange={(e) => {
          const neu = e.target.value;
          if (neu === "admin" && !window.confirm("Wirklich zum Admin machen? Admins dürfen alles.")) return;
          starten(async () => {
            const r = await rolleSetzen(userId, neu);
            setFehler(r.ok ? null : r.text);
            router.refresh();
          });
        }}
      >
        {ROLLEN.map((r) => (
          <option key={r.wert} value={r.wert}>
            {r.text}
          </option>
        ))}
      </Auswahl>
      {fehler && <small className="meldung fehler">{fehler}</small>}
    </span>
  );
}
