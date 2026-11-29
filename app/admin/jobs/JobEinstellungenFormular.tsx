"use client";
import { useActionState } from "react";
import Auswahl from "@/components/Auswahl";
import { jobEinstellungenAktion } from "./aktionen";

type Art = { id: string; name: string; minuten: number; standard: number };

/** Gleichzeitig laufende Jobs und Zeitlimit je Art (lib/job-einstellungen.ts) */
export default function JobEinstellungenFormular({
  gesamt,
  gespeichert,
  vorgabe,
  grenzen,
  arten,
}: {
  gesamt: number;
  gespeichert: boolean;
  vorgabe: number;
  grenzen: { min: number; max: number; minutenMin: number; minutenMax: number };
  arten: Art[];
}) {
  const [e, aktion, laeuft] = useActionState(jobEinstellungenAktion, null);
  return (
    <form action={aktion} className="stapel" style={{ gap: 10 }}>
      <div className="feld">
        <label htmlFor="j-gesamt">Gleichzeitig höchstens</label>
        <Auswahl className="eingabe" id="j-gesamt" name="gesamt" defaultValue={gespeichert ? String(gesamt) : ""} style={{ maxWidth: 260 }}>
          <option value="">Vorgabe ({vorgabe})</option>
          {Array.from({ length: grenzen.max - grenzen.min + 1 }, (_, i) => grenzen.min + i).map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? "Job" : "Jobs"}
            </option>
          ))}
        </Auswahl>
        <span className="hilfe">
          Der Server hat nur eine CPU: 1 heißt eins nach dem anderen (empfohlen). Mehr hilft nur, wenn vor allem KI-Arbeit wartet, die kaum
          Rechenzeit braucht. Zusätzlich gilt je Art die Zahl in der Tabelle oben.
        </span>
      </div>
      <div className="tabelle-wrap">
        <table>
          <thead>
            <tr>
              <th>Art</th>
              <th>Zeitlimit (Minuten)</th>
            </tr>
          </thead>
          <tbody>
            {arten.map((a) => (
              <tr key={a.id}>
                <td>
                  <label htmlFor={`j-min-${a.id}`}>{a.name}</label>
                </td>
                <td style={{ whiteSpace: "nowrap" }}>
                  <input
                    className="eingabe"
                    id={`j-min-${a.id}`}
                    name={`min-${a.id}`}
                    type="number"
                    min={grenzen.minutenMin}
                    max={grenzen.minutenMax}
                    step={1}
                    defaultValue={a.minuten}
                    required
                    style={{ width: 90 }}
                  />{" "}
                  <span className="leise klein">Standard {a.standard}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="leise klein" style={{ margin: 0 }}>
        Braucht ein Job länger, wird er abgebrochen (laufende Programme wie ffmpeg werden beendet) und als Fehler „Zeitlimit überschritten“ markiert – ohne
        weiteren Versuch. Mit „Nochmal“ lässt er sich neu starten.
      </p>
      <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
        Speichern
      </button>
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{e.text}</p>}
    </form>
  );
}
