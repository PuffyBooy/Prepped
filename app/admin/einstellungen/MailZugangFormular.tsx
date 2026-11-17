"use client";
import Auswahl from "@/components/Auswahl";
import { useState, useTransition } from "react";
import { mailZugangSpeichern, type Ergebnis } from "../aktionen";

export type ZugangWerte = {
  aktiv: boolean;
  host: string;
  port: number;
  verschluesselung: "starttls" | "ssl" | "keine";
  benutzer: string;
  passwortGesetzt: boolean;
  absender: string;
  absenderName: string;
  antwortAn: string;
  adresse: string;
};

/** E-Mail-Zugang (SMTP) – alles hier im Admin, nichts in der .env. Felder bleiben bei Fehlern erhalten. */
export default function MailZugangFormular({ werte }: { werte: ZugangWerte }) {
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const [laeuft, starten] = useTransition();
  const [verschl, setVerschl] = useState(werte.verschluesselung);
  return (
    <form
      className="stapel"
      onSubmit={(e) => {
        e.preventDefault();
        const daten = new FormData(e.currentTarget);
        starten(async () => setErgebnis(await mailZugangSpeichern(null, daten)));
      }}
    >
      <h3>Zugang zum Postfach</h3>
      <p className="leise klein">
        Prepped verschickt über ein ganz normales Postfach, z. B. deine eigene Adresse bei World4You. Die Angaben stehen in den
        E-Mail-Einstellungen deines Anbieters (Postausgangsserver / SMTP). Das Passwort wird verschlüsselt gespeichert.
      </p>
      <label className="haken">
        <input type="checkbox" name="aktiv" value="ja" defaultChecked={werte.aktiv} />
        <b>E-Mail-Versand eingeschaltet</b>
      </label>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="m-host">Postausgangsserver (SMTP)</label>
          <input className="eingabe mono" id="m-host" name="host" defaultValue={werte.host} placeholder="smtp.world4you.com" maxLength={200} />
        </div>
        <div className="feld">
          <label htmlFor="m-verschl">Verschlüsselung</label>
          <Auswahl
            className="eingabe"
            id="m-verschl"
            name="verschluesselung"
            value={verschl}
            onChange={(e) => setVerschl(e.target.value as ZugangWerte["verschluesselung"])}
          >
            <option value="starttls">STARTTLS (Port 587, üblich)</option>
            <option value="ssl">SSL/TLS (Port 465)</option>
            <option value="keine">keine (nur zum Testen)</option>
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="m-port">Port</label>
          <input className="eingabe mono" id="m-port" name="port" type="number" min={1} max={65535} defaultValue={werte.port} key={verschl} />
        </div>
      </div>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="m-benutzer">Benutzername</label>
          <input className="eingabe" id="m-benutzer" name="benutzer" defaultValue={werte.benutzer} placeholder="meist die volle E-Mail-Adresse" autoComplete="off" maxLength={200} />
        </div>
        <div className="feld">
          <label htmlFor="m-pw">Passwort</label>
          <input
            className="eingabe"
            id="m-pw"
            name="passwort"
            type="password"
            autoComplete="new-password"
            placeholder={werte.passwortGesetzt ? "•••••••• (gespeichert, leer lassen = bleibt)" : "Passwort des Postfachs"}
          />
          {werte.passwortGesetzt && (
            <label className="haken klein leise">
              <input type="checkbox" name="passwortLoeschen" value="ja" /> gespeichertes Passwort löschen
            </label>
          )}
        </div>
      </div>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="m-absender">Absender-Adresse</label>
          <input className="eingabe" id="m-absender" name="absender" type="email" defaultValue={werte.absender} placeholder="du@prepped.at" maxLength={200} />
        </div>
        <div className="feld">
          <label htmlFor="m-name">Absender-Name</label>
          <input className="eingabe" id="m-name" name="absenderName" defaultValue={werte.absenderName} placeholder="Prepped" maxLength={80} />
        </div>
        <div className="feld">
          <label htmlFor="m-antwort">Antworten gehen an (optional)</label>
          <input className="eingabe" id="m-antwort" name="antwortAn" type="email" defaultValue={werte.antwortAn} placeholder="leer = an die Absender-Adresse" maxLength={200} />
        </div>
      </div>
      <div className="feld">
        <label htmlFor="m-adresse">Adresse der Seite (für Links in Mails)</label>
        <input className="eingabe mono" style={{ maxWidth: 360 }} id="m-adresse" name="adresse" defaultValue={werte.adresse} placeholder="https://prepped.at" maxLength={200} />
      </div>
      {ergebnis && (
        <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`} role="status">
          {ergebnis.text}
        </p>
      )}
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft}>
          {laeuft ? "Speichere …" : "Zugang speichern"}
        </button>
      </div>
    </form>
  );
}
