"use client";
import Auswahl from "@/components/Auswahl";
import { useActionState, useState } from "react";
import { einladungErstellen, type EinladungErgebnis } from "../aktionen";
import KopierKnopf from "./KopierKnopf";

type Props = {
  klassen: { id: number; name: string }[];
  mailAn: boolean;
  /** andere Server-Funktion (z. B. für Lehrkräfte); Standard: Admin */
  aktion?: (v: EinladungErgebnis | null, f: FormData) => Promise<EinladungErgebnis>;
};

/** Neuen Einladungslink erstellen (und auf Wunsch gleich per Mail verschicken). */
export default function EinladungFormular({ klassen, mailAn, aktion: eigeneAktion }: Props) {
  const [ergebnis, aktion, laeuft] = useActionState<EinladungErgebnis | null, FormData>(eigeneAktion ?? einladungErstellen, null);
  const [rolle, setRolle] = useState("lehrkraft");
  return (
    <form className="panel" action={aktion}>
      <h2>Neue Einladung oder neuer Code</h2>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="rolle">Einladen als</label>
          <Auswahl className="eingabe" id="rolle" name="rolle" value={rolle} onChange={(e) => setRolle(e.target.value)}>
            <option value="lehrkraft">Lehrkraft</option>
            <option value="mitglied">Schüler:in</option>
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="klasseId">In Klasse (optional)</label>
          <Auswahl className="eingabe" id="klasseId" name="klasseId" defaultValue="0">
            {!eigeneAktion && <option value="0">– keine –</option>}
            {klassen.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="tage">Gültig für</label>
          <Auswahl className="eingabe" id="tage" name="tage" defaultValue="14">
            <option value="1">1 Tag</option>
            <option value="7">7 Tage</option>
            <option value="14">14 Tage</option>
            <option value="30">30 Tage</option>
            <option value="90">90 Tage</option>
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="maxNutzungen">Wie oft nutzbar</label>
          <Auswahl className="eingabe" id="maxNutzungen" name="maxNutzungen" defaultValue={rolle === "lehrkraft" ? "1" : "0"} key={rolle}>
            <option value="1">1 Person</option>
            <option value="5">bis 5 Personen</option>
            <option value="30">bis 30 Personen</option>
            <option value="0">beliebig oft</option>
          </Auswahl>
        </div>
      </div>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="email">E-Mail (optional)</label>
          <input className="eingabe" id="email" name="email" type="email" placeholder="lehrerin@schule.at" maxLength={200} disabled={!mailAn} />
          <span className="hilfe">
            {mailAn ? "Wenn ausgefüllt, geht der Link gleich per Mail raus. Die Adresse wird nur bei der Einladung gespeichert." : "E-Mail ist noch nicht eingerichtet (siehe Admin → System → E-Mail). Link einfach selbst weitergeben."}
          </span>
        </div>
        <div className="feld">
          <label htmlFor="notiz">Notiz für dich (optional)</label>
          <input className="eingabe" id="notiz" name="notiz" placeholder="z. B. Frau Huber, Mathe 7B" maxLength={120} />
        </div>
        <div className="feld">
          <label htmlFor="code">Code zum Eintippen</label>
          <input
            className="eingabe mono"
            id="code"
            name="code"
            placeholder="leer = automatisch"
            maxLength={24}
            autoComplete="off"
            style={{ textTransform: "uppercase" }}
          />
          <span className="hilfe">
            Eigener Code z. B. MATHE8A (mind. 6 Zeichen). {rolle === "lehrkraft" ? "Für Lehrkraft-Codes lieber automatisch – Wörter lassen sich erraten." : ""}
          </span>
        </div>
      </div>
      {ergebnis && (
        <div className={`meldung ${ergebnis.ok ? "ok" : "fehler"} stapel`} role="status" style={{ gap: 8 }}>
          <span>{ergebnis.text}</span>
          {ergebnis.link && (
            <span className="reihe" style={{ gap: 8 }}>
              <code className="link-kasten">{ergebnis.link}</code>
              <KopierKnopf text={ergebnis.link} />
            </span>
          )}
          {ergebnis.code && (
            <span className="reihe" style={{ gap: 8 }}>
              <span>Code:</span>
              <code className="link-kasten code-gross-klein">{ergebnis.code}</code>
              <KopierKnopf text={ergebnis.code} beschriftung="Code kopieren" />
            </span>
          )}
        </div>
      )}
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft}>
          Einladung erstellen
        </button>
      </div>
    </form>
  );
}
