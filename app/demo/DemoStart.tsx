"use client";
import { useState, useTransition } from "react";
import { demoStarten } from "./aktionen";
import Logo from "@/components/Logo";
import { useBotSchutz } from "@/lib/browser/botschutz";

const ROLLEN = [
  {
    rolle: "schueler" as const,
    titel: "Als Schüler:in",
    symbol: "🎒",
    punkte: ["Checkliste zur nächsten Schularbeit", "Lernseiten, Lernkarten, Übungen", "Hausübung abhaken"],
  },
  {
    rolle: "lehrkraft" as const,
    titel: "Als Lehrkraft",
    symbol: "🏫",
    punkte: ["Klasse 7b mit sieben Schüler:innen", "Prüfungen und Stoff verwalten", "Wer hat die Hausübung?"],
  },
];

/** Die zwei Startknöpfe. Während die Demo entsteht: Lade-Ansicht. */
export default function DemoStart({ laeuft }: { laeuft: boolean }) {
  const [fehler, setFehler] = useState("");
  const [wird, setWird] = useState<"schueler" | "lehrkraft" | null>(null);
  const [, starten] = useTransition();
  const botLoesung = useBotSchutz();
  return (
    <>
      <div className="dm-rollen">
        {ROLLEN.map((r, i) => (
          <button
            key={r.rolle}
            type="button"
            className={`dm-rolle lp-auf lp-v${4 + i}`}
            disabled={wird !== null}
            onClick={() => {
              setWird(r.rolle);
              setFehler("");
              starten(async () => {
                const b = await botLoesung().catch(() => undefined);
                const e = await demoStarten(r.rolle, b);
                if (e?.fehler) {
                  setFehler(e.fehler);
                  setWird(null);
                }
              });
            }}
          >
            <span className="dm-rolle-symbol" aria-hidden>
              {r.symbol}
            </span>
            <b>{r.titel}</b>
            <ul>
              {r.punkte.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
            <span className="knopf">{laeuft ? "Weiter zur Demo →" : "Demo starten →"}</span>
          </button>
        ))}
      </div>
      {fehler && (
        <p className="meldung fehler" role="alert">
          {fehler}
        </p>
      )}
      {wird && (
        <div className="dm-intro dm-laedt" role="status" aria-live="polite">
          <div className="dm-intro-logo">
            <Logo groesse={64} />
          </div>
          <div className="dm-intro-balken">
            <i />
          </div>
          <p className="dm-intro-spruch">{wird === "lehrkraft" ? "Deine Klasse wird vorbereitet …" : "Deine Checkliste wird vorbereitet …"}</p>
        </div>
      )}
    </>
  );
}
