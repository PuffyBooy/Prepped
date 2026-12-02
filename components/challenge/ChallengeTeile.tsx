"use client";
import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";
import Auswahl from "@/components/Auswahl";
import { challengeLoeschenAktion, challengeStartenAktion, type ChallengeErgebnis } from "@/app/gruppen/challenge-aktionen";

/** Etappe 5: Knöpfe und Formular für Challenges auf der Gruppenseite (Server-Funktionen: app/gruppen/challenge-aktionen.ts) */

function Meldung({ ergebnis }: { ergebnis: ChallengeErgebnis | null }) {
  if (!ergebnis) return null;
  return (
    <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`} role="status">
      {ergebnis.text}
    </p>
  );
}

const vorschlag = (titel: string) => (titel ? `Challenge: ${titel}`.slice(0, 80) : "");

/** „Challenge starten“: Probetest wählen, Titel (vorgeschlagen), Enddatum (Vorgabe in 7 Tagen) */
export function ChallengeStarten({
  klasseId,
  auswahl,
  vorgabe,
  min,
  max,
}: {
  klasseId: number;
  auswahl: { seiteId: number; titel: string; fachName: string }[];
  vorgabe: string;
  min: string;
  max: string;
}) {
  const [ergebnis, aktion, laeuft] = useActionState<ChallengeErgebnis | null, FormData>(challengeStartenAktion.bind(null, klasseId), null);
  const [seite, setSeite] = useState(auswahl[0] ? String(auswahl[0].seiteId) : "");
  const [titel, setTitel] = useState(vorschlag(auswahl[0]?.titel ?? ""));
  const [titelGeaendert, setTitelGeaendert] = useState(false);
  return (
    <details className="panel" id="challenge-starten">
      <summary style={{ cursor: "pointer", fontWeight: 700 }}>+ Challenge starten</summary>
      {auswahl.length === 0 ? (
        <p className="leise klein" style={{ marginTop: 12 }}>
          Noch kein Probetest da. Probetests entstehen z. B. beim Hochladen von Unterlagen für die Gruppe.
        </p>
      ) : (
        <form action={aktion} className="stapel" style={{ gap: 10, marginTop: 12 }}>
          <div className="formular-raster">
            <div className="feld">
              <label htmlFor="ch-seite">Probetest</label>
              <Auswahl
                className="eingabe"
                id="ch-seite"
                name="seite"
                value={seite}
                onChange={(e) => {
                  setSeite(e.target.value);
                  if (!titelGeaendert) setTitel(vorschlag(auswahl.find((p) => String(p.seiteId) === e.target.value)?.titel ?? ""));
                }}
              >
                {auswahl.map((p) => (
                  <option key={p.seiteId} value={p.seiteId}>
                    {p.fachName} · {p.titel}
                  </option>
                ))}
              </Auswahl>
            </div>
            <div className="feld">
              <label htmlFor="ch-titel">Titel</label>
              <input
                className="eingabe"
                id="ch-titel"
                name="titel"
                maxLength={80}
                value={titel}
                onChange={(e) => {
                  setTitel(e.target.value);
                  setTitelGeaendert(true);
                }}
              />
            </div>
            <div className="feld">
              <label htmlFor="ch-bis">Läuft bis (einschließlich)</label>
              <input className="eingabe" id="ch-bis" name="bis" type="date" defaultValue={vorgabe} min={min} max={max} required />
            </div>
          </div>
          <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
            Challenge starten
          </button>
          <Meldung ergebnis={ergebnis} />
        </form>
      )}
    </details>
  );
}

export function ChallengeLoeschen({ id, titel }: { id: number; titel: string }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [ergebnis, setErgebnis] = useState<ChallengeErgebnis | null>(null);
  return (
    <>
      <button
        type="button"
        className="knopf geist klein warn-text"
        disabled={laeuft}
        aria-label={`Challenge „${titel}“ löschen`}
        data-test="challenge-loeschen"
        onClick={() => {
          if (!window.confirm(`Challenge „${titel}“ löschen? Die Rangliste geht mit.`)) return;
          starten(async () => {
            const e = await challengeLoeschenAktion(id);
            setErgebnis(e);
            router.refresh();
          });
        }}
      >
        Löschen
      </button>
      {ergebnis && !ergebnis.ok && <Meldung ergebnis={ergebnis} />}
    </>
  );
}
