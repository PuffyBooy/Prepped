"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { nameSpeichern } from "./aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/** Vor- und Nachname (im Konto und als Pflicht-Abfrage für ältere Accounts). */
export default function NameFormular({ vorname, nachname, nummer, pflicht = false }: { vorname: string; nachname: string; nummer: number; pflicht?: boolean }) {
  const router = useRouter();
  const tt = TEXTE[useSprache()];
  const t = tt.name;
  const m = useMeldung();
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
      <h2>{pflicht ? t.titelPflicht : t.titel}</h2>
      <p className="leise klein">
        {pflicht ? t.textPflicht : t.text}
        {pflicht && (
          <>
            {t.nummer} <b className="mono">#{nummer}</b>
          </>
        )}
      </p>
      <div className="reihe">
        <input className="eingabe" style={{ maxWidth: 200 }} placeholder={t.vorname} aria-label={t.vorname} value={v} onChange={(x) => setV(x.target.value)} required maxLength={60} autoComplete="given-name" />
        <input className="eingabe" style={{ maxWidth: 220 }} placeholder={t.nachname} aria-label={t.nachname} value={n} onChange={(x) => setN(x.target.value)} required maxLength={60} autoComplete="family-name" />
        <button className="knopf" type="submit" disabled={laeuft}>
          {tt.speichern}
        </button>
      </div>
      {e && (
        <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`} role="status">
          {m(e.text)}
        </p>
      )}
    </form>
  );
}
