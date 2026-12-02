"use client";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { medienLoeschen, medienUmbenennen, medienZusammenlegen } from "./aktionen";
import css from "./medien.module.css";

/** Ordner-Kasten: am Computer immer offen, am Handy oben und zugeklappt (aufklappbar) */
export function OrdnerKasten({ titel, children }: { titel: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (ref.current && window.matchMedia("(max-width: 860px)").matches) ref.current.open = false;
  }, []);
  return (
    <details ref={ref} open className={`panel ${css.ordner}`} data-medien-ordner>
      <summary>{titel}</summary>
      {children}
    </details>
  );
}

/** Aktionen einer Zeile: öffnen, herunterladen, umbenennen, löschen (mit Rückfrage) */
export function ZeileAktionen({ id, titel, oeffnen, verwendet, teilen }: { id: number; titel: string; oeffnen: string | null; verwendet: number; teilen: number }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [bearbeiten, setBearbeiten] = useState(false);
  const [neu, setNeu] = useState(titel);
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const fertig = (r: { ok: boolean; text: string }) => {
    setMeldung(r);
    if (r.ok) router.refresh();
  };
  return (
    <>
      <div className={css.knoepfe}>
        {oeffnen && (
          <>
            <a className="knopf geist klein" href={oeffnen} target="_blank" rel="noopener noreferrer" data-medien-oeffnen>
              Öffnen
            </a>
            {!oeffnen.startsWith("http") && (
              <a className="knopf geist klein" href={`${oeffnen}?download=1`} data-medien-herunterladen>
                Herunterladen
              </a>
            )}
          </>
        )}
        <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => setBearbeiten((b) => !b)} data-medien-umbenennen>
          Umbenennen
        </button>
        <button
          type="button"
          className="knopf geist klein"
          disabled={laeuft}
          data-medien-loeschen
          onClick={() => {
            const hinweis = [
              verwendet > 0 ? `Es wird auf ${verwendet} ${verwendet === 1 ? "Seite" : "Seiten"} verwendet – dort fehlt es dann.` : "",
              teilen > 1 ? "Die Datei selbst bleibt, weil sie noch woanders gebraucht wird." : "",
            ]
              .filter(Boolean)
              .join(" ");
            if (confirm(`„${titel}“ wirklich löschen? ${hinweis}`.trim())) starten(async () => fertig(await medienLoeschen(id)));
          }}
        >
          Löschen
        </button>
      </div>
      {bearbeiten && (
        <form
          className={css.umbenennen}
          onSubmit={(e) => {
            e.preventDefault();
            starten(async () => {
              const r = await medienUmbenennen(id, neu);
              fertig(r);
              if (r.ok) setBearbeiten(false);
            });
          }}
        >
          <input className="eingabe" value={neu} maxLength={200} onChange={(e) => setNeu(e.target.value)} aria-label="Neuer Titel" autoFocus data-medien-titel />
          <button type="submit" className="knopf klein" disabled={laeuft || !neu.trim()}>
            Speichern
          </button>
        </form>
      )}
      {meldung && (
        <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status" style={{ flex: "1 1 100%" }}>
          {meldung.text}
        </p>
      )}
    </>
  );
}

/** Doppelte Dateien einer Gruppe zusammenlegen */
export function ZusammenlegenKnopf({ sha256 }: { sha256: string }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <span className="reihe" style={{ gap: 6 }}>
      <button
        type="button"
        className="knopf geist klein"
        disabled={laeuft}
        onClick={() =>
          starten(async () => {
            const r = await medienZusammenlegen(sha256);
            setMeldung(r);
            if (r.ok) router.refresh();
          })
        }
      >
        {laeuft ? "Läuft …" : "Zusammenlegen"}
      </button>
      {meldung && <span className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`}>{meldung.text}</span>}
    </span>
  );
}
