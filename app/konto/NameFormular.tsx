"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { nameSpeichern } from "./aktionen";

/** Vor- und Nachname (im Konto und als Pflicht-Abfrage für ältere Accounts). */
export default function NameFormular({ vorname, nachname, nummer, pflicht = false }: { vorname: string; nachname: string; nummer: number; pflicht?: boolean }) {
  const router = useRouter();
  const [v, setV] = useState(vorname);
  const [n, setN] = useState(nachname);
  const [e, setE] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  return (
    <form
      className="panel"
      onSubmit={(ev) => {
        ev.preventDefault();
        starten(async () => {
          const r = await nameSpeichern(v, n);
          setE(r);
          if (r.ok) router.refresh();
        });
      }}
    >
      <h2>{pflicht ? "Wie heißt du?" : "Name"}</h2>
      <p className="leise klein">
        {pflicht ? "Damit dich deine Lehrkraft findet. Nur Lehrkräfte und der Admin sehen ihn." : "Lehrkräfte finden dich damit beim Hinzufügen."} Deine feste Nummer (deine öffentliche ID, eindeutig, ändert sich nie):{" "}
        <b className="mono">#{nummer}</b>
      </p>
      <div className="reihe">
        <input className="eingabe" style={{ maxWidth: 200 }} placeholder="Vorname" aria-label="Vorname" value={v} onChange={(x) => setV(x.target.value)} required maxLength={60} autoComplete="given-name" />
        <input className="eingabe" style={{ maxWidth: 220 }} placeholder="Nachname" aria-label="Nachname" value={n} onChange={(x) => setN(x.target.value)} required maxLength={60} autoComplete="family-name" />
        <button className="knopf" type="submit" disabled={laeuft}>
          Speichern
        </button>
      </div>
      {e && (
        <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`} role="status">
          {e.text}
        </p>
      )}
    </form>
  );
}
