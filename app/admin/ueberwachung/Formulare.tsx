"use client";
import { useActionState, useState, useTransition } from "react";
import { abfragenZuruecksetzenAktion, alarmeJetztAktion, alarmeSpeichernAktion, herzschlagSpeichernAktion, sammlerRatenAktion, sammlerSpeichernAktion } from "./aktionen";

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

/** Fehler-Sammler: wie viel Leistungsdaten und Session-Replays (Prozent) */
export function SammlerRatenFormular({ leistung, replay, replayFehler }: { leistung: number; replay: number; replayFehler: number }) {
  const [e, aktion, laeuft] = useActionState(sammlerRatenAktion, null);
  const feld = (id: string, name: string, wert: number, hilfe: string) => (
    <label className="stapel klein" style={{ gap: 4, minWidth: 180, flex: 1 }} htmlFor={id}>
      <span>
        <b>{name}</b> <span className="leise">{hilfe}</span>
      </span>
      <span className="reihe" style={{ gap: 6 }}>
        <input className="eingabe" id={id} name={id} type="number" min={0} max={100} step={0.5} defaultValue={wert} style={{ width: 90 }} />%
      </span>
    </label>
  );
  return (
    <form action={aktion} className="stapel" style={{ gap: 10 }}>
      <div className="reihe" style={{ gap: 12, flexWrap: "wrap", alignItems: "flex-start" }}>
        {feld("sammler-leistung", "Leistungsdaten", leistung, "Anteil der Seitenaufrufe mit Ladezeiten, Web Vitals, Server- und Datenbank-Zeiten")}
        {feld("sammler-replay", "Replay: Sitzungen", replay, "Anteil aller Sitzungen, die ganz aufgenommen werden")}
        {feld("sammler-replay-fehler", "Replay: bei Fehlern", replayFehler, "Anteil der Sitzungen, von denen bei einem Fehler die letzte Minute davor bleibt")}
      </div>
      <div className="reihe" style={{ gap: 8 }}>
        <button className="knopf geist" type="submit" disabled={laeuft}>
          Anteile übernehmen
        </button>
        {e && <span className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{e.text}</span>}
      </div>
    </form>
  );
}
