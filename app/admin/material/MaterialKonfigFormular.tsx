"use client";
import Link from "next/link";
import { useActionState } from "react";
import Auswahl from "@/components/Auswahl";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { materialKonfigSpeichern, type Ergebnis } from "../aktionen";
import { TEXTE } from "./texte";

type Werte = {
  videoMaxMb: number;
  mbSchueler: number;
  mbLehrkraft: number;
  transkript: boolean;
  sprache: string;
  modell: string;
  preisProStunde: number;
  verkleinernVideo: string;
  verkleinernBilder: boolean;
  verkleinernPdf: boolean;
  maxSeiten: number;
};
type Wahl = { id: string; name: string };

/** Video-Grenze und automatische Transkription (ElevenLabs Speech-to-Text) */
export default function MaterialKonfigFormular({
  werte,
  grenzen,
  sprachen,
  modelle,
  elevenKey,
}: {
  werte: Werte;
  grenzen: { min: number; max: number; dateiMin: number; dateiMax: number; schueler: number; lehrkraft: number; seitenMin: number; seitenMax: number };
  sprachen: Wahl[];
  modelle: Wahl[];
  elevenKey: boolean;
}) {
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  const [ergebnis, aktion, speichert] = useActionState<Ergebnis | null, FormData>(materialKonfigSpeichern, null);
  return (
    <form className="stapel" action={aktion}>
      <h2>{t.groessteDateien}</h2>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="m-video-mb">{t.groesstesVideo}</label>
          <input className="eingabe" id="m-video-mb" name="videoMaxMb" type="number" min={grenzen.min} max={grenzen.max} step={10} defaultValue={werte.videoMaxMb} required />
          <span className="hilfe">{t.videoHilfe(grenzen.min, grenzen.max)}</span>
        </div>
        <div className="feld">
          <label htmlFor="m-mb-schueler">{t.dateiSchueler}</label>
          <input className="eingabe" id="m-mb-schueler" name="mbSchueler" type="number" min={grenzen.dateiMin} max={grenzen.dateiMax} step={5} defaultValue={werte.mbSchueler} required />
          <span className="hilfe">{t.dateiSchuelerHilfe(grenzen.dateiMin, grenzen.dateiMax, grenzen.schueler)}</span>
        </div>
        <div className="feld">
          <label htmlFor="m-mb-lehrkraft">{t.dateiLehrkraft}</label>
          <input className="eingabe" id="m-mb-lehrkraft" name="mbLehrkraft" type="number" min={grenzen.dateiMin} max={grenzen.dateiMax} step={5} defaultValue={werte.mbLehrkraft} required />
          <span className="hilfe">{t.dateiLehrkraftHilfe(grenzen.dateiMin, grenzen.dateiMax, grenzen.lehrkraft)}</span>
        </div>
        <div className="feld">
          <label htmlFor="m-max-seiten">{t.maxSeiten}</label>
          <input className="eingabe" id="m-max-seiten" name="maxSeiten" type="number" min={grenzen.seitenMin} max={grenzen.seitenMax} step={10} defaultValue={werte.maxSeiten} required />
          <span className="hilfe">{t.maxSeitenHilfe(grenzen.seitenMin, grenzen.seitenMax)}</span>
        </div>
      </div>

      <h2 style={{ marginTop: 8 }} id="verkleinern">
        {t.verkleinern}
      </h2>
      <p className="leise klein" style={{ margin: 0 }}>
        {t.verkleinernHinweis}
      </p>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="m-vk-video">{t.videos}</label>
          <Auswahl className="eingabe" id="m-vk-video" name="verkleinernVideo" defaultValue={werte.verkleinernVideo}>
            <option value="720">{t.auf720}</option>
            <option value="1080">{t.auf1080}</option>
            <option value="aus">{t.nicht}</option>
          </Auswahl>
          <span className="hilfe">{t.videosHilfe}</span>
        </div>
      </div>
      <label className="haken">
        <input type="checkbox" name="verkleinernBilder" value="ja" defaultChecked={werte.verkleinernBilder} /> {t.fotos}
      </label>
      <label className="haken">
        <input type="checkbox" name="verkleinernPdf" value="ja" defaultChecked={werte.verkleinernPdf} /> {t.pdfs}
      </label>

      <h2 style={{ marginTop: 8 }}>{t.transkriptionTitel}</h2>
      <p className="leise klein" style={{ margin: 0 }}>
        {t.transkriptionHinweis}
      </p>
      {!elevenKey && (
        <p className="meldung fehler klein">
          {t.keinKey} <Link href="/admin/ki#podcasts">{t.keinKeyLink}</Link>.
        </p>
      )}
      <label className="haken">
        <input type="checkbox" name="transkript" value="ja" defaultChecked={werte.transkript} /> {t.automatisch}
      </label>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="m-sprache">{t.sprache}</label>
          <Auswahl className="eingabe" id="m-sprache" name="sprache" defaultValue={werte.sprache}>
            {sprachen.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="m-modell">{t.modell}</label>
          <Auswahl className="eingabe" id="m-modell" name="modell" defaultValue={werte.modell}>
            {modelle.map((mo) => (
              <option key={mo.id} value={mo.id}>
                {mo.name}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="m-preis">{t.preis}</label>
          <input className="eingabe" id="m-preis" name="preisProStunde" inputMode="decimal" defaultValue={t.preisWert(werte.preisProStunde)} />
          <span className="hilfe">{t.preisHilfe}</span>
        </div>
      </div>
      {ergebnis && <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`}>{m(ergebnis.text)}</p>}
      <button className="knopf" type="submit" disabled={speichert} style={{ justifySelf: "start" }}>
        {t.speichern}
      </button>
    </form>
  );
}
