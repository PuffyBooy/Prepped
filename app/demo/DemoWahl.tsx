"use client";
import { useState, useTransition } from "react";
import Logo from "@/components/Logo";
import { Pfeil } from "@/components/oeffentlich/Symbole";
import { useBotSchutz } from "@/lib/browser/botschutz";
import { demoStarten } from "./aktionen";

type Rolle = "schueler" | "lehrkraft";
const NAME: Record<Rolle, string> = { schueler: "Schüler:in", lehrkraft: "Lehrkraft" };

/**
 * Rollenwahl und Start der Demo (Vorlage demo: Schritt 1 „Wer bist du?“, Schritt 2 „Los geht's“). Die Karten-Inhalte
 * kommen vom Server; hier nur Auswahl, Start über demoStarten (mit Bot-Schutz) und die Lade-Ansicht.
 */
export default function DemoWahl({
  karten,
  laeuft,
  hinweis,
}: {
  karten: { rolle: Rolle; inhalt: React.ReactNode }[];
  laeuft: boolean;
  hinweis: React.ReactNode;
}) {
  const [rolle, setRolle] = useState<Rolle>("schueler");
  const [fehler, setFehler] = useState("");
  const [wird, setWird] = useState<Rolle | null>(null);
  const [, starten] = useTransition();
  const botLoesung = useBotSchutz();

  return (
    <>
      <div className="o-dm-rollen" role="radiogroup" aria-labelledby="t-rolle">
        {karten.map((k) => (
          <label key={k.rolle} className={`o-dm-rolle${rolle === k.rolle ? " o-an" : ""}`}>
            <input type="radio" name="rolle" value={k.rolle} checked={rolle === k.rolle} onChange={() => setRolle(k.rolle)} />
            {k.inhalt}
          </label>
        ))}
      </div>
      <div className="o-dm-start">
        <h2 className="o-dm-frage">
          <span className="o-dm-schritt">2</span>
          Los geht&apos;s
        </h2>
        <button
          type="button"
          className="o-knopf o-dm-knopf"
          disabled={wird !== null}
          onClick={() => {
            setWird(rolle);
            setFehler("");
            starten(async () => {
              const b = await botLoesung().catch(() => undefined);
              const e = await demoStarten(rolle, b);
              if (e?.fehler) {
                setFehler(e.fehler);
                setWird(null);
              }
            });
          }}
        >
          <span>
            {laeuft ? "Weiter zur Demo als " : "Demo starten als "}
            <span className="o-dm-wer">{NAME[rolle]}</span>
          </span>
          <Pfeil />
        </button>
        {fehler && (
          <p className="o-meldung o-fehler" role="alert">
            {fehler}
          </p>
        )}
        {hinweis}
      </div>
      {wird && (
        <div className="dm-intro dm-laedt" role="status" aria-live="polite">
          <div className="dm-intro-logo">
            <Logo hoehe={60} />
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
