"use client";
import { useActionState, useState, useTransition } from "react";
import { abfragenZuruecksetzenAktion, alarmeJetztAktion, alarmeSpeichernAktion, herzschlagSpeichernAktion, sammlerSpeichernAktion } from "./aktionen";

type Regel = { id: string; name: string; hilfe: string; an: boolean; schwelle: number; einheit?: string; schwelleName?: string; min?: number; max?: number; aktiv: string | null };

export function AlarmFormular({ regeln }: { regeln: Regel[] }) {
  const [e, aktion, laeuft] = useActionState(alarmeSpeichernAktion, null);
  return (
    <form action={aktion} className="stapel" style={{ gap: 10 }}>
      <div className="tabelle-wrap">
        <table>
          <thead>
            <tr>
              <th>An</th>
              <th>Regel</th>
              <th>Schwelle</th>
              <th>Jetzt</th>
            </tr>
          </thead>
          <tbody>
            {regeln.map((r) => (
              <tr key={r.id}>
                <td>
                  <input type="checkbox" name={`an-${r.id}`} value="ja" defaultChecked={r.an} aria-label={r.name} />
                </td>
                <td>
                  <b>{r.name}</b>
                  <div className="leise klein">{r.hilfe}</div>
                </td>
                <td style={{ whiteSpace: "nowrap" }}>
                  {r.einheit ? (
                    <span className="klein">
                      {r.schwelleName}{" "}
                      <input className="eingabe" name={`schwelle-${r.id}`} id={`schwelle-${r.id}`} type="number" step="any" min={r.min} max={r.max} defaultValue={r.schwelle} style={{ width: 90 }} /> {r.einheit}
                    </span>
                  ) : (
                    <span className="leise klein">–</span>
                  )}
                </td>
                <td className="klein">{r.aktiv ? <span className="abzeichen">⚠ {r.aktiv}</span> : <span className="leise">✓ in Ordnung</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
        Speichern
      </button>
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{e.text}</p>}
    </form>
  );
}

export function AlarmeJetzt() {
  const [e, setE] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  return (
    <div className="reihe">
      <button type="button" className="knopf geist" disabled={laeuft} onClick={() => starten(async () => setE(await alarmeJetztAktion()))}>
        Jetzt prüfen
      </button>
      {e && <span className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{e.text}</span>}
    </div>
  );
}

export function AbfragenZuruecksetzen() {
  const [e, setE] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  return (
    <div className="reihe">
      <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => starten(async () => setE(await abfragenZuruecksetzenAktion()))}>
        Zähler zurücksetzen
      </button>
      {e && <span className={`klein ${e.ok ? "" : "fehler"}`}>{e.text}</span>}
    </div>
  );
}

export function HerzschlagFormular({ url }: { url: string }) {
  const [e, aktion, laeuft] = useActionState(herzschlagSpeichernAktion, null);
  return (
    <form action={aktion} className="reihe" style={{ gap: 8, flexWrap: "wrap" }}>
      <label className="klein" htmlFor="herzschlag-url">
        Heartbeat-Adresse
      </label>
      <input className="eingabe" id="herzschlag-url" name="url" type="url" placeholder="https://…" defaultValue={url} style={{ minWidth: 280, flex: 1 }} />
      <button className="knopf" type="submit" disabled={laeuft}>
        Übernehmen und testen
      </button>
      {e && <span className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{e.text}</span>}
    </form>
  );
}

export function SammlerFormular({ dsn }: { dsn: string }) {
  const [e, aktion, laeuft] = useActionState(sammlerSpeichernAktion, null);
  return (
    <form action={aktion} className="reihe" style={{ gap: 8, flexWrap: "wrap" }}>
      <label className="klein" htmlFor="sammler-dsn">
        DSN
      </label>
      <input className="eingabe" id="sammler-dsn" name="dsn" type="text" placeholder="https://…@….ingest.de.sentry.io/…" defaultValue={dsn} style={{ minWidth: 280, flex: 1 }} autoComplete="off" />
      <button className="knopf" type="submit" disabled={laeuft}>
        Übernehmen und Testfehler schicken
      </button>
      {e && <span className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{e.text}</span>}
    </form>
  );
}
