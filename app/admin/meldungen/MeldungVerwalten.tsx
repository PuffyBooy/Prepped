"use client";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { meldungEntscheidenAktion, meldungWiederOeffnenAktion, type Ergebnis } from "./aktionen";

/**
 * Pro Meldung: „Ausblenden“ (ein Klick: Seite bzw. Thema unsichtbar), „Erledigt“, „Ablehnen“ – optional mit Begründung,
 * die an die meldende Person geht. Bearbeitete Meldungen lassen sich wieder öffnen.
 */
export default function MeldungVerwalten({ id, status, person, hatEmail, ziel }: { id: number; status: string; person: boolean; hatEmail: boolean; ziel: "seite" | "thema" }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [antwort, setAntwort] = useState("");
  const [offen, setOffen] = useState(false);
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const feldId = useId();

  const los = (f: () => Promise<Ergebnis>) =>
    starten(async () => {
      const e = await f();
      setErgebnis(e);
      if (e.ok) {
        setAntwort("");
        setOffen(false);
        router.refresh();
      }
    });
  const entscheiden = (was: "ausgeblendet" | "erledigt" | "abgelehnt") => los(() => meldungEntscheidenAktion(id, was, antwort));

  if (status !== "neu")
    return (
      <div className="reihe" style={{ gap: 8 }}>
        <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => los(() => meldungWiederOeffnenAktion(id))}>
          Wieder öffnen
        </button>
        {ergebnis && <span className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`}>{ergebnis.text}</span>}
      </div>
    );

  return (
    <div className="stapel" style={{ gap: 8 }}>
      <div className="reihe" style={{ gap: 6, flexWrap: "wrap" }}>
        <button
          type="button"
          className="knopf warn klein"
          disabled={laeuft}
          data-aktion="ausblenden"
          title={ziel === "seite" ? "Seite sofort unsichtbar machen" : "Keine einzelne Seite: das ganze Thema unsichtbar machen"}
          onClick={() => entscheiden("ausgeblendet")}
        >
          {ziel === "seite" ? "Seite ausblenden" : "Thema ausblenden"}
        </button>
        <button type="button" className="knopf klein" disabled={laeuft} data-aktion="erledigt" onClick={() => entscheiden("erledigt")}>
          Erledigt
        </button>
        <button type="button" className="knopf geist klein" disabled={laeuft} data-aktion="ablehnen" onClick={() => entscheiden("abgelehnt")}>
          Ablehnen
        </button>
        {person && (
          <button type="button" className="knopf geist klein" aria-expanded={offen} aria-controls={feldId} disabled={laeuft} onClick={() => setOffen((o) => !o)}>
            {offen ? "Ohne Begründung" : "+ Begründung"}
          </button>
        )}
      </div>
      {person && offen && (
        <div className="stapel" style={{ gap: 6 }}>
          <textarea
            id={feldId}
            className="eingabe"
            name="antwort"
            rows={3}
            maxLength={2000}
            value={antwort}
            onChange={(e) => setAntwort(e.target.value)}
            placeholder="Begründung an die Person – dann einen Knopf oben wählen"
            aria-label="Begründung an die Person"
          />
          <span className="leise klein">{hatEmail ? "Geht per Mail und ins Postfach der Person." : "Keine E-Mail-Adresse: nur ins Postfach der Person."}</span>
        </div>
      )}
      {ergebnis && <span className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`}>{ergebnis.text}</span>}
    </div>
  );
}
