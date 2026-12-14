"use client";
import Auswahl from "@/components/Auswahl";
import { useActionState, useState } from "react";
import { einladungErstellen, type EinladungErgebnis } from "../aktionen";
import KopierKnopf from "./KopierKnopf";
import { useGrosseAktion } from "@/components/GrosseAktion";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

type Props = {
  klassen: { id: number; name: string }[];
  mailAn: boolean;
  /** andere Server-Funktion (z. B. für Lehrkräfte); Standard: Admin */
  aktion?: (v: EinladungErgebnis | null, f: FormData) => Promise<EinladungErgebnis>;
  /** nur Schüler-Einladungen (Lehrkräfte): die Rolle Lehrkraft vergibt nur der Admin (Audit K3/SEC-02) */
  nurSchueler?: boolean;
};

/** Neuen Einladungslink erstellen (und auf Wunsch gleich per Mail verschicken). */
export default function EinladungFormular({ klassen, mailAn, aktion: eigeneAktion, nurSchueler = false }: Props) {
  // Admin lädt als Lehrkraft ein = große Aktion (Pflicht-2FA, lib/grosse-aktion.ts); Schüler-Einladungen nicht
  const bestaetigt = useGrosseAktion();
  const [ergebnis, aktion, laeuft] = useActionState<EinladungErgebnis | null, FormData>(
    eigeneAktion ?? (async (v, f) => (f.get("rolle") === "lehrkraft" ? ((await bestaetigt(() => einladungErstellen(v, f))) ?? v) : einladungErstellen(v, f))),
    null,
  );
  const [rolle, setRolle] = useState(nurSchueler ? "mitglied" : "lehrkraft");
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <form className="panel" action={aktion}>
      <h2>{t.titel}</h2>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="rolle">{t.einladenAls}</label>
          <Auswahl className="eingabe" id="rolle" name="rolle" value={rolle} onChange={(e) => setRolle(e.target.value)}>
            {!nurSchueler && <option value="lehrkraft">{t.rolle.lehrkraft}</option>}
            <option value="mitglied">{t.rolle.mitglied}</option>
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="klasseId">{t.inKlasse}</label>
          <Auswahl className="eingabe" id="klasseId" name="klasseId" defaultValue="0">
            {!eigeneAktion && <option value="0">{t.keine}</option>}
            {klassen.map((k) => (
              <option key={k.id} value={k.id}>
                {k.name}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="tage">{t.gueltigFuer}</label>
          <Auswahl className="eingabe" id="tage" name="tage" defaultValue="14">
            {[1, 7, 14, 30, 90].map((n) => (
              <option key={n} value={String(n)}>
                {t.tage(n)}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="maxNutzungen">{t.wieOft}</label>
          <Auswahl className="eingabe" id="maxNutzungen" name="maxNutzungen" defaultValue={rolle === "lehrkraft" ? "1" : "0"} key={rolle}>
            <option value="1">{t.einePerson}</option>
            <option value="5">{t.bisPersonen(5)}</option>
            <option value="30">{t.bisPersonen(30)}</option>
            <option value="0">{t.beliebig}</option>
          </Auswahl>
        </div>
      </div>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="email">{t.email}</label>
          <input className="eingabe" id="email" name="email" type="email" placeholder={t.emailBsp} maxLength={200} disabled={!mailAn} />
          <span className="hilfe">
            {mailAn ? t.mailAn : t.mailAus}
          </span>
        </div>
        <div className="feld">
          <label htmlFor="notiz">{t.notiz}</label>
          <input className="eingabe" id="notiz" name="notiz" placeholder={t.notizBsp} maxLength={120} />
        </div>
        <div className="feld">
          <label htmlFor="code">{t.code}</label>
          <input
            className="eingabe mono"
            id="code"
            name="code"
            placeholder={t.codeLeer}
            maxLength={24}
            autoComplete="off"
            style={{ textTransform: "uppercase" }}
          />
          <span className="hilfe">
            {t.codeHilfe}
            {rolle === "lehrkraft" ? t.codeLehrkraft : ""}
          </span>
        </div>
      </div>
      {ergebnis && (
        <div className={`meldung ${ergebnis.ok ? "ok" : "fehler"} stapel`} role="status" style={{ gap: 8 }}>
          <span>{m(ergebnis.text)}</span>
          {ergebnis.link && (
            <span className="reihe" style={{ gap: 8 }}>
              <code className="link-kasten">{ergebnis.link}</code>
              <KopierKnopf text={ergebnis.link} />
            </span>
          )}
          {ergebnis.code && (
            <span className="reihe" style={{ gap: 8 }}>
              <span>{t.codeLabel}</span>
              <code className="link-kasten code-gross-klein">{ergebnis.code}</code>
              <KopierKnopf text={ergebnis.code} beschriftung={t.codeKopieren} />
            </span>
          )}
        </div>
      )}
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft}>
          {t.erstellen}
        </button>
      </div>
    </form>
  );
}
