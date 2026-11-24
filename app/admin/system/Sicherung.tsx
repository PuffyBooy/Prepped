"use client";
import { useActionState, useState, useTransition } from "react";
import KopierKnopf from "../einladungen/KopierKnopf";
import { resticJetztAktion, resticPasswortAktion, zurueckAbbrechenAktion, zurueckAktion } from "./sicherung-aktionen";

type Ergebnis = { ok: boolean; text: string };

/** Datenbank auf einen Zeitpunkt zurücksetzen – mit Bestätigung, weil alles danach verloren geht */
export function ZurueckFormular({ frueheste, angefordert }: { frueheste: string | null; angefordert: { zeit: string } | null }) {
  const [e, aktion, laeuft] = useActionState(zurueckAktion, null);
  const [abbrechen, setAbbrechen] = useState<Ergebnis | null>(null);
  const [laeuft2, starten] = useTransition();
  if (angefordert && !abbrechen) {
    return (
      <div className="stapel" style={{ gap: 8 }}>
        <p className="meldung klein">
          Angefordert: zurück auf <span className="mono">{angefordert.zeit}</span> (UTC). Der Server macht es in den nächsten 2 Minuten.
        </p>
        <button type="button" className="knopf geist klein" style={{ justifySelf: "start" }} disabled={laeuft2} onClick={() => starten(async () => setAbbrechen(await zurueckAbbrechenAktion()))}>
          Doch nicht
        </button>
      </div>
    );
  }
  return (
    <form action={aktion} className="stapel" style={{ gap: 10 }}>
      <div className="reihe" style={{ alignItems: "end" }}>
        <label className="stapel" style={{ gap: 4 }}>
          <span className="klein">Zeitpunkt (österreichische Zeit)</span>
          <input className="eingabe" type="datetime-local" name="zeitpunkt" id="zurueck-zeit" required />
        </label>
        <label className="stapel" style={{ gap: 4 }}>
          <span className="klein">
            Zur Bestätigung <b>ZURÜCK</b> eintippen
          </span>
          <input className="eingabe" name="bestaetigung" id="zurueck-bestaetigung" autoComplete="off" required style={{ width: 140 }} />
        </label>
        <button className="knopf" type="submit" disabled={laeuft}>
          Zurücksetzen
        </button>
      </div>
      {frueheste && <p className="leise klein">Möglich ab {frueheste}.</p>}
      {(e ?? abbrechen) && <p className={`meldung ${(e ?? abbrechen)!.ok ? "ok" : "fehler"} klein`}>{(e ?? abbrechen)!.text}</p>}
    </form>
  );
}

/** Verschlüsselte Sicherung: jetzt starten, Passwort zeigen */
export function ResticKnoepfe({ angefordert }: { angefordert: boolean }) {
  const [e, setE] = useState<Ergebnis | null>(null);
  const [pw, setPw] = useState<Ergebnis | null>(null);
  const [laeuft, starten] = useTransition();
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <div className="reihe">
        <button type="button" className="knopf geist" disabled={laeuft || angefordert} onClick={() => starten(async () => setE(await resticJetztAktion()))}>
          {angefordert ? "Ist angefordert …" : "Jetzt sichern"}
        </button>
        <button type="button" className="knopf geist" disabled={laeuft} onClick={() => starten(async () => setPw(await resticPasswortAktion("Admin-Panel")))}>
          Passwort anzeigen
        </button>
      </div>
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{e.text}</p>}
      {pw &&
        (pw.ok ? (
          <div className="stapel" style={{ gap: 6 }}>
            <p className="reihe" style={{ alignItems: "center" }}>
              <span className="mono" id="restic-passwort">
                {pw.text}
              </span>
              <KopierKnopf text={pw.text} />
            </p>
            <p className="leise klein">
              Ohne dieses Passwort lässt sich die verschlüsselte Sicherung nicht öffnen – auch nicht von uns. Schreib es auf und heb es getrennt vom
              Server auf (z. B. im Passwort-Manager der Schule).
            </p>
          </div>
        ) : (
          <p className="meldung fehler klein">{pw.text}</p>
        ))}
    </div>
  );
}
