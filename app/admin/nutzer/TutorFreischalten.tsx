"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { bonusGeben, eigenesLimitSpeichern, type Ergebnis } from "../aktionen";

type Props = {
  userId: string;
  heute: number; // heute schon gestellte Fragen
  standardLimit: number;
  eigenesLimit: number | null;
  bonusHeute: number;
};

/** Mehr Tutor-Fragen für eine Person: Extra-Fragen nur für heute oder ein dauerhaft eigenes Tageslimit. */
export default function TutorFreischalten({ userId, heute, standardLimit, eigenesLimit, bonusHeute }: Props) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const [eingabe, setEingabe] = useState(eigenesLimit === null ? "" : String(eigenesLimit));
  const limit = (eigenesLimit ?? standardLimit) + bonusHeute;

  function ausfuehren(aktion: () => Promise<Ergebnis>) {
    starten(async () => {
      setErgebnis(await aktion());
      router.refresh();
    });
  }

  function limitSpeichern() {
    const text = eingabe.trim();
    const zahl = text === "" ? null : Number(text);
    if (zahl !== null && (!Number.isInteger(zahl) || zahl < 0 || zahl > 1000)) {
      setErgebnis({ ok: false, text: "Bitte 0 bis 1000 eingeben (leer = Standard)." });
      return;
    }
    ausfuehren(() => eigenesLimitSpeichern(userId, zahl));
  }

  return (
    <div className="stapel" style={{ gap: 6, minWidth: 170 }}>
      <span className="klein">
        <b className="mono">
          {heute} / {limit}
        </b>{" "}
        {eigenesLimit !== null && <span className="abzeichen">eigenes Limit {eigenesLimit}</span>}{" "}
        {bonusHeute > 0 && <span className="abzeichen">+{bonusHeute} heute</span>}
      </span>
      <div className="reihe" style={{ gap: 6, flexWrap: "nowrap" }}>
        <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => ausfuehren(() => bonusGeben(userId, 10))}>
          +10 heute
        </button>
        {bonusHeute > 0 && (
          <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => ausfuehren(() => bonusGeben(userId, 0))}>
            Zurücknehmen
          </button>
        )}
      </div>
      <form
        className="reihe"
        style={{ gap: 6, flexWrap: "nowrap" }}
        onSubmit={(e) => {
          e.preventDefault();
          limitSpeichern();
        }}
      >
        <span className="klein leise">Limit</span>
        <input
          className="eingabe mono klein"
          type="number"
          min={0}
          max={1000}
          placeholder={String(standardLimit)}
          title="Eigenes Tageslimit (leer = Klassen-Standard)"
          aria-label="Eigenes Tageslimit"
          value={eingabe}
          onChange={(e) => setEingabe(e.target.value)}
          style={{ width: 76 }}
        />
        <button type="submit" className="knopf geist klein" disabled={laeuft}>
          Speichern
        </button>
      </form>
      {ergebnis && <span className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`}>{ergebnis.text}</span>}
    </div>
  );
}
