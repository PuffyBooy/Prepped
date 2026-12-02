"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import Auswahl from "@/components/Auswahl";
import { feedbackAntwortAktion, feedbackLoeschenAktion, feedbackStatusAktion, type Ergebnis } from "./aktionen";

const STATUS = [
  ["neu", "Neu"],
  ["arbeit", "In Arbeit"],
  ["erledigt", "Erledigt"],
] as const;

/** Pro Feedback: Status ändern, antworten (→ erledigt, Mail + Postfach), löschen */
export default function FeedbackVerwalten({ id, status, hatEmail, beantwortet }: { id: number; status: string; hatEmail: boolean; beantwortet: boolean }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [antwort, setAntwort] = useState("");
  const [offen, setOffen] = useState(false);
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);

  const los = (f: () => Promise<Ergebnis>, danach?: () => void) =>
    starten(async () => {
      const e = await f();
      setErgebnis(e);
      if (e.ok) {
        danach?.();
        router.refresh();
      }
    });

  return (
    <div className="stapel" style={{ gap: 8 }}>
      <div className="reihe" style={{ gap: 6 }}>
        <Auswahl className="eingabe" style={{ maxWidth: 160 }} aria-label="Status" name={`status-${id}`} value={status} disabled={laeuft} onChange={(e) => los(() => feedbackStatusAktion(id, e.target.value))}>
          {STATUS.map(([w, t]) => (
            <option key={w} value={w}>
              {t}
            </option>
          ))}
        </Auswahl>
        <button type="button" className="knopf geist klein" aria-expanded={offen} onClick={() => setOffen((o) => !o)} disabled={laeuft}>
          {beantwortet ? "Nochmal antworten" : "Antworten"}
        </button>
        <button
          type="button"
          className="knopf warn klein"
          disabled={laeuft}
          onClick={() => {
            if (window.confirm("Dieses Feedback (mit Bild) löschen?")) los(() => feedbackLoeschenAktion(id));
          }}
        >
          Löschen
        </button>
      </div>
      {offen && (
        <form
          className="stapel"
          style={{ gap: 6 }}
          onSubmit={(e) => {
            e.preventDefault();
            los(
              () => feedbackAntwortAktion(id, antwort),
              () => {
                setAntwort("");
                setOffen(false);
              },
            );
          }}
        >
          <textarea className="eingabe" name="antwort" rows={3} maxLength={2000} required value={antwort} onChange={(e) => setAntwort(e.target.value)} placeholder="Antwort an die Person" aria-label="Antwort" />
          <div className="reihe" style={{ gap: 8 }}>
            <button type="submit" className="knopf klein" disabled={laeuft || !antwort.trim()}>
              Antwort schicken
            </button>
            <span className="leise klein">{hatEmail ? "Geht per Mail und ins Postfach der Person." : "Keine E-Mail-Adresse: nur ins Postfach der Person."}</span>
          </div>
        </form>
      )}
      {ergebnis && <span className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`}>{ergebnis.text}</span>}
    </div>
  );
}
