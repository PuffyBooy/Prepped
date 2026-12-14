"use client";
import Info from "@/components/Info";
import Auswahl from "@/components/Auswahl";
import { AUTO_SPEICHERN } from "@/lib/browser/auto-speichern";
import { useState, useTransition } from "react";
import { kiSpeichern, kiTesten, type Ergebnis } from "../aktionen";
import { useGrosseAktion } from "@/components/GrosseAktion";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

type Props = {
  werte: {
    apiKeyVorhanden: boolean;
    modell: string;
    maxTokens: number;
    effort: string;
    modellSeiten: string;
    budgetLehrkraft: number;
    budgetSchueler: number;
    effortSeiten: string;
    modellTermine: string;
    kontextZeichen: number;
    verlauf: number;
    websuche: boolean;
    websucheProTag: number;
    websucheSeiten: string[];
    stapel: boolean;
    spracheingabe: boolean;
  };
  /** ElevenLabs-Key eingetragen? (Spracheingabe braucht ihn) */
  elevenKey?: boolean;
  modelle: { id: string; name: string; hilfe: string }[];
};

/** KI-Zugang (Anthropic) und Tutor-Modell – alles im Admin, nichts in der .env. */
export default function KiFormular({ werte, modelle, elevenKey = false }: Props) {
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const [test, setTest] = useState<Ergebnis | null>(null);
  const [laeuft, starten] = useTransition();
  // Pflicht-2FA (lib/grosse-aktion.ts): nur ein neuer oder gelöschter API-Key braucht die Bestätigung
  const bestaetigt = useGrosseAktion();
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const eigenesModell = !modelle.some((m) => m.id === werte.modell);
  return (
    <form
      className="stapel"
      {...AUTO_SPEICHERN}
      onSubmit={(e) => {
        e.preventDefault();
        const daten = new FormData(e.currentTarget);
        const keyAenderung = String(daten.get("apiKey") ?? "").trim() !== "" || daten.get("keyLoeschen") === "ja";
        starten(async () => {
          const r = keyAenderung ? await bestaetigt(() => kiSpeichern(null, daten)) : await kiSpeichern(null, daten);
          if (r) setErgebnis(r);
        });
      }}
    >
      <h3>{t.kiTitel}</h3>
      <p className="leise klein">{t.kiHilfe}</p>
      <div className="feld">
        <label htmlFor="k-key">{t.apiKey}</label>
        <input
          className="eingabe mono"
          style={{ maxWidth: 420 }}
          id="k-key"
          name="apiKey"
          type="password"
          autoComplete="off"
          placeholder={werte.apiKeyVorhanden ? t.keyGespeichert : "sk-ant-…"}
        />
        {werte.apiKeyVorhanden && (
          <label className="haken klein leise">
            <input type="checkbox" name="keyLoeschen" value="ja" data-kein-auto /> {t.keyLoeschen}
          </label>
        )}
      </div>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="k-modell">{t.modellTutor}</label>
          <Auswahl className="eingabe" id="k-modell" name="modell" defaultValue={werte.modell}>
            {modelle.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} – {m.hilfe}
              </option>
            ))}
            {eigenesModell && <option value={werte.modell}>{werte.modell}</option>}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="k-tokens">{t.maxTokens}</label>
          <input className="eingabe mono" id="k-tokens" name="maxTokens" type="number" min={200} max={16000} step={100} defaultValue={werte.maxTokens} />
          <span className="hilfe">{t.maxTokensHilfe}</span>
        </div>
        <div className="feld">
          <label htmlFor="k-effort">
            {t.effort}
            <Info>{t.effortInfo}</Info>
          </label>
          <Auswahl className="eingabe" id="k-effort" name="effort" defaultValue={werte.effort}>
            <option value="low">{t.effortNiedrig}</option>
            <option value="medium">{t.effortMittel}</option>
            <option value="high">{t.effortHoch}</option>
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="k-kontext">
            {t.kontext}
            <Info>{t.kontextInfo}</Info>
          </label>
          <Auswahl className="eingabe" id="k-kontext" name="kontextZeichen" defaultValue={String(werte.kontextZeichen)}>
            {[
              [40000, t.kontextWenig],
              [160000, t.kontextNormal],
              [400000, t.kontextViel],
              [600000, t.kontextSehrViel],
            ]
              .concat([40000, 160000, 400000, 600000].includes(werte.kontextZeichen) ? [] : [[werte.kontextZeichen, t.zeichen(werte.kontextZeichen)]])
              .map(([w, t]) => (
                <option key={w} value={w}>
                  {t}
                </option>
              ))}
          </Auswahl>
          <span className="hilfe">{t.kontextHilfe}</span>
        </div>
        <div className="feld">
          <label htmlFor="k-verlauf">{t.verlauf}</label>
          <input className="eingabe mono" id="k-verlauf" name="verlauf" type="number" min={2} max={40} defaultValue={werte.verlauf} />
          <span className="hilfe">{t.verlaufHilfe}</span>
        </div>
      </div>
      <label className="haken">
        <input type="checkbox" name="websuche" value="ja" defaultChecked={werte.websuche} />
        <span>
          {t.websuche}
          <Info>{t.websucheInfo}</Info>
        </span>
      </label>
      <div className="feld">
        <label htmlFor="k-websuche-tag">{t.websucheTag}</label>
        <input className="eingabe mono" id="k-websuche-tag" name="websucheProTag" type="number" min={0} max={100} defaultValue={werte.websucheProTag} />
        <span className="hilfe">{t.websucheTagHilfe}</span>
      </div>
      <div className="feld">
        <label htmlFor="k-websuche-seiten">{t.websucheSeiten}</label>
        <textarea className="eingabe mono" id="k-websuche-seiten" name="websucheSeiten" rows={2} defaultValue={werte.websucheSeiten.join("\n")} placeholder={"de.wikipedia.org\nwww.statistik.at"} />
        <span className="hilfe">{t.websucheSeitenHilfe}</span>
      </div>
      <label className="haken">
        <input type="checkbox" name="spracheingabe" value="ja" defaultChecked={werte.spracheingabe} />
        <span>
          {t.sprache}
          <Info>{t.spracheInfo}</Info>
        </span>
      </label>
      {werte.spracheingabe && !elevenKey && <p className="hilfe">{t.spracheOhneKey}</p>}
      <label className="haken">
        <input type="checkbox" name="stapel" value="ja" defaultChecked={werte.stapel} />
        <span>
          {t.stapel}
          <Info>{t.stapelInfo}</Info>
        </span>
      </label>
      <h3>{t.seitenbauTitel}</h3>
      <p className="leise klein">{t.seitenbauHilfe}</p>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="k-modell-seiten">{t.modellSeiten}</label>
          <Auswahl className="eingabe" id="k-modell-seiten" name="modellSeiten" defaultValue={werte.modellSeiten}>
            {modelle.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} – {m.hilfe}
              </option>
            ))}
            {!modelle.some((m) => m.id === werte.modellSeiten) && <option value={werte.modellSeiten}>{werte.modellSeiten}</option>}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="k-effort-seiten">{t.effortSeiten}</label>
          <Auswahl className="eingabe" id="k-effort-seiten" name="effortSeiten" defaultValue={werte.effortSeiten}>
            <option value="low">{t.effortNiedrig}</option>
            <option value="medium">{t.effortMittelEmpfohlen}</option>
            <option value="high">{t.effortHochTeurer}</option>
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="k-modell-termine">{t.modellTermine}</label>
          <Auswahl className="eingabe" id="k-modell-termine" name="modellTermine" defaultValue={werte.modellTermine}>
            <option value="">{t.wieSeitenbau}</option>
            {modelle.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="k-budget">
            {t.budgetLehrkraft}
            <Info>{t.budgetLehrkraftInfo}</Info>
          </label>
          <input className="eingabe mono" id="k-budget" name="budgetLehrkraft" type="number" min={0} max={500} step={0.01} defaultValue={werte.budgetLehrkraft} />
          <span className="hilfe">{t.budgetLehrkraftHilfe}</span>
        </div>
        <div className="feld">
          <label htmlFor="k-budget-s">
            {t.budgetSchueler}
            <Info>{t.budgetSchuelerInfo}</Info>
          </label>
          <input className="eingabe mono" id="k-budget-s" name="budgetSchueler" type="number" min={0} max={50} step={0.01} defaultValue={werte.budgetSchueler} />
          <span className="hilfe">{t.budgetSchuelerHilfe}</span>
        </div>
      </div>
      <p className="leise klein">{t.kiSofort}</p>
      {ergebnis && (
        <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`} role="status">
          {m(ergebnis.text)}
        </p>
      )}
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft}>
          {t.keySpeichern}
        </button>
        <button type="button" className="knopf geist" disabled={laeuft || !werte.apiKeyVorhanden} onClick={() => starten(async () => setTest(await kiTesten()))}>
          {t.kiTesten}
        </button>
      </div>
      {test && (
        <p className={`meldung ${test.ok ? "ok" : "fehler"} klein`} role="status">
          {m(test.text)}
        </p>
      )}
    </form>
  );
}
