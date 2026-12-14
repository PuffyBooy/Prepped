"use client";
import { useActionState, useState, useTransition } from "react";
import { abfragenZuruecksetzenAktion, alarmeJetztAktion, alarmeSpeichernAktion, herzschlagSpeichernAktion, sammlerRatenAktion, sammlerSpeichernAktion } from "./aktionen";
import { useGrosseAktion } from "@/components/GrosseAktion";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

type Regel = { id: string; name: string; hilfe: string; an: boolean; schwelle: number; einheit?: string; schwelleName?: string; min?: number; max?: number; aktiv: string | null };

export function AlarmFormular({ regeln }: { regeln: Regel[] }) {
  const [e, aktion, laeuft] = useActionState(alarmeSpeichernAktion, null);
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <form action={aktion} className="stapel" style={{ gap: 10 }}>
      <div className="tabelle-wrap">
        <table>
          <thead>
            <tr>
              <th>{t.an}</th>
              <th>{t.regel}</th>
              <th>{t.schwelle}</th>
              <th>{t.jetzt}</th>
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
                <td className="klein">{r.aktiv ? <span className="abzeichen">⚠ {r.aktiv}</span> : <span className="leise">{t.inOrdnung}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
        {t.speichern}
      </button>
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{m(e.text)}</p>}
    </form>
  );
}

export function AlarmeJetzt() {
  const [e, setE] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <div className="reihe">
      <button type="button" className="knopf geist" disabled={laeuft} onClick={() => starten(async () => setE(await alarmeJetztAktion()))}>
        {t.jetztPruefen}
      </button>
      {e && <span className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{m(e.text)}</span>}
    </div>
  );
}

export function AbfragenZuruecksetzen() {
  const [e, setE] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <div className="reihe">
      <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => starten(async () => setE(await abfragenZuruecksetzenAktion()))}>
        {t.zaehlerZurueck}
      </button>
      {e && <span className={`klein ${e.ok ? "" : "fehler"}`}>{m(e.text)}</span>}
    </div>
  );
}

export function HerzschlagFormular({ url }: { url: string }) {
  const [e, aktion, laeuft] = useActionState(herzschlagSpeichernAktion, null);
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <form action={aktion} className="reihe" style={{ gap: 8, flexWrap: "wrap" }}>
      <label className="klein" htmlFor="herzschlag-url">
        {t.heartbeat}
      </label>
      <input className="eingabe" id="herzschlag-url" name="url" type="url" placeholder="https://…" defaultValue={url} style={{ minWidth: 280, flex: 1 }} />
      <button className="knopf" type="submit" disabled={laeuft}>
        {t.uebernehmenTesten}
      </button>
      {e && <span className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{m(e.text)}</span>}
    </form>
  );
}

export function SammlerFormular({ dsn }: { dsn: string }) {
  // Pflicht-2FA (lib/grosse-aktion.ts): erst bestätigen, dann speichern
  const bestaetigt = useGrosseAktion();
  const [e, aktion, laeuft] = useActionState<Awaited<ReturnType<typeof sammlerSpeichernAktion>> | null, FormData>(
    async (v, f) => (await bestaetigt(() => sammlerSpeichernAktion(v, f))) ?? v,
    null,
  );
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <form action={aktion} className="reihe" style={{ gap: 8, flexWrap: "wrap" }}>
      <label className="klein" htmlFor="sammler-dsn">
        DSN
      </label>
      <input className="eingabe" id="sammler-dsn" name="dsn" type="text" placeholder="https://…@….ingest.de.sentry.io/…" defaultValue={dsn} style={{ minWidth: 280, flex: 1 }} autoComplete="off" />
      <button className="knopf" type="submit" disabled={laeuft}>
        {t.uebernehmenTestfehler}
      </button>
      {e && <span className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{m(e.text)}</span>}
    </form>
  );
}

/** Fehler-Sammler: wie viel Leistungsdaten und Session-Replays (Prozent) */
export function SammlerRatenFormular({ leistung, replay, replayFehler }: { leistung: number; replay: number; replayFehler: number }) {
  const [e, aktion, laeuft] = useActionState(sammlerRatenAktion, null);
  const t = TEXTE[useSprache()];
  const m = useMeldung();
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
        {feld("sammler-leistung", t.rLeistung, leistung, t.rLeistungHilfe)}
        {feld("sammler-replay", t.rReplay, replay, t.rReplayHilfe)}
        {feld("sammler-replay-fehler", t.rReplayFehler, replayFehler, t.rReplayFehlerHilfe)}
      </div>
      <div className="reihe" style={{ gap: 8 }}>
        <button className="knopf geist" type="submit" disabled={laeuft}>
          {t.anteile}
        </button>
        {e && <span className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{m(e.text)}</span>}
      </div>
    </form>
  );
}
