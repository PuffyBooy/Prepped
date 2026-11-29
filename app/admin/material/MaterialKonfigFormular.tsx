"use client";
import Link from "next/link";
import { useActionState } from "react";
import Auswahl from "@/components/Auswahl";
import { materialKonfigSpeichern, type Ergebnis } from "../aktionen";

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
  const [ergebnis, aktion, speichert] = useActionState<Ergebnis | null, FormData>(materialKonfigSpeichern, null);
  return (
    <form className="stapel" action={aktion}>
      <h2>Größte Dateien</h2>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="m-video-mb">Größtes Video (MB)</label>
          <input className="eingabe" id="m-video-mb" name="videoMaxMb" type="number" min={grenzen.min} max={grenzen.max} step={10} defaultValue={werte.videoMaxMb} required />
          <span className="hilfe">
            Erlaubt {grenzen.min}–{grenzen.max} MB, Standard 500 MB.
          </span>
        </div>
        <div className="feld">
          <label htmlFor="m-mb-schueler">Größte andere Datei – Schüler (MB)</label>
          <input className="eingabe" id="m-mb-schueler" name="mbSchueler" type="number" min={grenzen.dateiMin} max={grenzen.dateiMax} step={5} defaultValue={werte.mbSchueler} required />
          <span className="hilfe">
            Mitschriften und Abgaben (PDF, Fotos, Word …). Erlaubt {grenzen.dateiMin}–{grenzen.dateiMax} MB, Standard {grenzen.schueler} MB.
          </span>
        </div>
        <div className="feld">
          <label htmlFor="m-mb-lehrkraft">Größte andere Datei – Lehrkräfte (MB)</label>
          <input className="eingabe" id="m-mb-lehrkraft" name="mbLehrkraft" type="number" min={grenzen.dateiMin} max={grenzen.dateiMax} step={5} defaultValue={werte.mbLehrkraft} required />
          <span className="hilfe">
            Material, Mitschriften. Erlaubt {grenzen.dateiMin}–{grenzen.dateiMax} MB, Standard {grenzen.lehrkraft} MB. Du als Admin darfst immer bis{" "}
            {grenzen.dateiMax} MB. Große Dateien kommen in Teilen (geht nach einem Abbruch weiter) und landen nie ganz im Arbeitsspeicher. PDFs
            über 20 MB oder 100 Seiten bereitet die KI einmal in Teilen auf, damit beim Seitenbau nichts wegfällt.
          </span>
        </div>
        <div className="feld">
          <label htmlFor="m-max-seiten">Größtes PDF für die KI (Seiten)</label>
          <input className="eingabe" id="m-max-seiten" name="maxSeiten" type="number" min={grenzen.seitenMin} max={grenzen.seitenMax} step={10} defaultValue={werte.maxSeiten} required />
          <span className="hilfe">
            Längere PDFs werden gespeichert, aber nicht an die KI geschickt (Kosten, Dauer). Erlaubt {grenzen.seitenMin}–{grenzen.seitenMax}, Standard 600.
          </span>
        </div>
      </div>

      <h2 style={{ marginTop: 8 }} id="verkleinern">Verkleinern</h2>
      <p className="leise klein" style={{ margin: 0 }}>
        Spart Platz auf dem Server: Videos werden nach dem Hochladen im Hintergrund als MP4 neu gespeichert (spielt überall, startet sofort), Fotos
        verkleinert und richtig gedreht – dabei fallen Standort- und Kamera-Daten weg. PDFs werden neu gespeichert, ohne am Inhalt etwas zu ändern. Ersetzt wird nur, wenn es mindestens 10 % kleiner ist. Für
        Tafelbilder, Mitschriften und Erklärvideos reicht das locker.
      </p>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="m-vk-video">Videos</label>
          <Auswahl className="eingabe" id="m-vk-video" name="verkleinernVideo" defaultValue={werte.verkleinernVideo}>
            <option value="720">auf 720p verkleinern (empfohlen)</option>
            <option value="1080">auf 1080p verkleinern</option>
            <option value="aus">nicht verkleinern</option>
          </Auswahl>
          <span className="hilfe">720p braucht meist nur ein Fünftel bis ein Drittel des Platzes eines Handy-Videos.</span>
        </div>
      </div>
      <label className="haken">
        <input type="checkbox" name="verkleinernBilder" value="ja" defaultChecked={werte.verkleinernBilder} /> Fotos verkleinern (längste Seite höchstens 2400
        Pixel – Handschrift bleibt gut lesbar)
      </label>
      <label className="haken">
        <input type="checkbox" name="verkleinernPdf" value="ja" defaultChecked={werte.verkleinernPdf} /> PDFs verkleinern (Seiten, Text und Schrift bleiben
        unverändert; nur sehr hoch aufgelöste Scans darin kommen auf 200 dpi – eingescannte Mitschriften werden oft viel kleiner)
      </label>

      <h2 style={{ marginTop: 8 }}>Transkription</h2>
      <p className="leise klein" style={{ margin: 0 }}>
        Beim Hochladen eines Videos schreibt ElevenLabs (Speech-to-Text) den Ton mit Zeitmarken ab. Mit dem Transkript kann die KI Lernseiten aus dem
        Video bauen und auf Stellen verweisen („ab 12:34“), und der Tutor kennt den Inhalt. Dafür geht nur die Tonspur (komprimiert) an ElevenLabs – also
        auch die Stimme der Lehrkraft. Das steht in der Datenschutzerklärung.
      </p>
      {!elevenKey && (
        <p className="meldung fehler klein">
          Noch kein ElevenLabs-Key eingetragen – den gibt es unter <Link href="/admin/ki#podcasts">Admin → KI → Podcasts</Link>.
        </p>
      )}
      <label className="haken">
        <input type="checkbox" name="transkript" value="ja" defaultChecked={werte.transkript} /> Videos automatisch transkribieren
      </label>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="m-sprache">Sprache</label>
          <Auswahl className="eingabe" id="m-sprache" name="sprache" defaultValue={werte.sprache}>
            {sprachen.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="m-modell">Modell</label>
          <Auswahl className="eingabe" id="m-modell" name="modell" defaultValue={werte.modell}>
            {modelle.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="m-preis">Preis pro Stunde Ton (US-$)</label>
          <input className="eingabe" id="m-preis" name="preisProStunde" inputMode="decimal" defaultValue={String(werte.preisProStunde).replace(".", ",")} />
          <span className="hilfe">Laut ElevenLabs-Tarif (derzeit etwa 0,20 $). Zählt zum KI-Budget.</span>
        </div>
      </div>
      {ergebnis && <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`}>{ergebnis.text}</p>}
      <button className="knopf" type="submit" disabled={speichert} style={{ justifySelf: "start" }}>
        Speichern
      </button>
    </form>
  );
}
