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

function useAktion() {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const ausfuehren = (aktion: () => Promise<Ergebnis>) =>
    starten(async () => {
      setErgebnis(await aktion());
      router.refresh();
    });
  return { laeuft, ergebnis, setErgebnis, ausfuehren };
}

/** Spalte „Tutor heute“: Balken, gestellte/erlaubte Fragen und „+10“ (Extra-Fragen nur für heute). */
export default function TutorFreischalten({ userId, heute, standardLimit, eigenesLimit, bonusHeute }: Props) {
  const { laeuft, ergebnis, ausfuehren } = useAktion();
  const limit = (eigenesLimit ?? standardLimit) + bonusHeute;
  const anteil = limit > 0 ? Math.min(100, Math.round((heute / limit) * 100)) : 100;
  return (
    <div>
      <div className="la-tutor">
        <span className="la-meter" aria-hidden>
          <i style={{ width: `${anteil}%` }} />
        </span>
        <span className="m" title="heute gestellte Fragen / Tageslimit">
          {heute}/{limit}
        </span>
        <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => ausfuehren(() => bonusGeben(userId, 10))} title="10 Fragen mehr, nur heute" aria-label="+10 heute">
          +10
        </button>
      </div>
      {(eigenesLimit !== null || bonusHeute > 0) && (
        <div className="la-tutor-extra">
          {eigenesLimit !== null && <span className="abz leise">eigenes Limit {eigenesLimit}</span>}
          {bonusHeute > 0 && <span className="abz leise">+{bonusHeute} heute</span>}
        </div>
      )}
      {ergebnis && !ergebnis.ok && <span className="meldung fehler klein">{ergebnis.text}</span>}
    </div>
  );
}

/** Im Zeilenmenü: dauerhaft eigenes Tageslimit (leer = Standard aus dem Plan) und „+ heute“ zurücknehmen. */
export function TutorLimit({ userId, standardLimit, eigenesLimit, bonusHeute }: Omit<Props, "heute">) {
  const { laeuft, ergebnis, setErgebnis, ausfuehren } = useAktion();
  const [eingabe, setEingabe] = useState(eigenesLimit === null ? "" : String(eigenesLimit));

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
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          limitSpeichern();
        }}
      >
        <span>Eigenes Tutor-Limit</span>
        <input
          className="eingabe mono klein"
          type="number"
          min={0}
          max={1000}
          placeholder={String(standardLimit)}
          title="Eigenes Tageslimit (leer = Standard aus dem Plan)"
          aria-label="Eigenes Tageslimit"
          value={eingabe}
          onChange={(e) => setEingabe(e.target.value)}
        />
        <button type="submit" className="knopf geist klein" disabled={laeuft}>
          Speichern
        </button>
      </form>
      {bonusHeute > 0 && (
        <button type="button" disabled={laeuft} onClick={() => ausfuehren(() => bonusGeben(userId, 0))}>
          Extra-Fragen von heute zurücknehmen
        </button>
      )}
      {ergebnis && <span className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`}>{ergebnis.text}</span>}
    </>
  );
}
