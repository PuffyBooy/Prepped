"use client";
import Auswahl from "@/components/Auswahl";
import { useState, useTransition } from "react";
import { mailZugangSpeichern, type Ergebnis } from "../aktionen";
import { useGrosseAktion } from "@/components/GrosseAktion";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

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
  // Pflicht-2FA (lib/grosse-aktion.ts): erst bestätigen, dann speichern
  const bestaetigt = useGrosseAktion();
  const [verschl, setVerschl] = useState(werte.verschluesselung);
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <form
      className="stapel"
      onSubmit={(e) => {
        e.preventDefault();
        const daten = new FormData(e.currentTarget);
        starten(async () => {
          const r = await bestaetigt(() => mailZugangSpeichern(null, daten));
          if (r) setErgebnis(r);
        });
      }}
    >
      <h3>{t.zugangTitel}</h3>
      <p className="leise klein">{t.zugangHilfe}</p>
      <label className="haken">
        <input type="checkbox" name="aktiv" value="ja" defaultChecked={werte.aktiv} />
        <b>{t.versandAn}</b>
      </label>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="m-host">{t.host}</label>
          <input className="eingabe mono" id="m-host" name="host" defaultValue={werte.host} placeholder="smtp.world4you.com" maxLength={200} />
        </div>
        <div className="feld">
          <label htmlFor="m-verschl">{t.verschl}</label>
          <Auswahl
            className="eingabe"
            id="m-verschl"
            name="verschluesselung"
            value={verschl}
            onChange={(e) => setVerschl(e.target.value as ZugangWerte["verschluesselung"])}
          >
            <option value="starttls">{t.verschlStarttls}</option>
            <option value="ssl">{t.verschlSsl}</option>
            <option value="keine">{t.verschlKeine}</option>
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="m-port">{t.port}</label>
          <input className="eingabe mono" id="m-port" name="port" type="number" min={1} max={65535} defaultValue={werte.port} key={verschl} />
        </div>
      </div>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="m-benutzer">{t.benutzer}</label>
          <input className="eingabe" id="m-benutzer" name="benutzer" defaultValue={werte.benutzer} placeholder={t.benutzerPlatz} autoComplete="off" maxLength={200} />
        </div>
        <div className="feld">
          <label htmlFor="m-pw">{t.passwort}</label>
          <input
            className="eingabe"
            id="m-pw"
            name="passwort"
            type="password"
            autoComplete="new-password"
            placeholder={werte.passwortGesetzt ? t.pwGespeichert : t.pwPlatz}
          />
          {werte.passwortGesetzt && (
            <label className="haken klein leise">
              <input type="checkbox" name="passwortLoeschen" value="ja" /> {t.pwLoeschen}
            </label>
          )}
        </div>
      </div>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="m-absender">{t.absender}</label>
          <input className="eingabe" id="m-absender" name="absender" type="email" defaultValue={werte.absender} placeholder="du@prepped.at" maxLength={200} />
        </div>
        <div className="feld">
          <label htmlFor="m-name">{t.absenderName}</label>
          <input className="eingabe" id="m-name" name="absenderName" defaultValue={werte.absenderName} placeholder="Prepped" maxLength={80} />
        </div>
        <div className="feld">
          <label htmlFor="m-antwort">{t.antwortAn}</label>
          <input className="eingabe" id="m-antwort" name="antwortAn" type="email" defaultValue={werte.antwortAn} placeholder={t.antwortAnPlatz} maxLength={200} />
        </div>
      </div>
      <div className="feld">
        <label htmlFor="m-adresse">{t.adresse}</label>
        <input className="eingabe mono" style={{ maxWidth: 360 }} id="m-adresse" name="adresse" defaultValue={werte.adresse} placeholder="https://prepped.at" maxLength={200} />
      </div>
      {ergebnis && (
        <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`} role="status">
          {m(ergebnis.text)}
        </p>
      )}
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft}>
          {laeuft ? t.speichere : t.zugangSpeichern}
        </button>
      </div>
    </form>
  );
}
