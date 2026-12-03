"use client";
import Info from "@/components/Info";
import Auswahl from "@/components/Auswahl";
import { AUTO_SPEICHERN } from "@/lib/browser/auto-speichern";
import { useState, useTransition } from "react";
import { kiSpeichern, kiTesten, type Ergebnis } from "../aktionen";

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
  const eigenesModell = !modelle.some((m) => m.id === werte.modell);
  return (
    <form
      className="stapel"
      {...AUTO_SPEICHERN}
      onSubmit={(e) => {
        e.preventDefault();
        const daten = new FormData(e.currentTarget);
        starten(async () => setErgebnis(await kiSpeichern(null, daten)));
      }}
    >
      <h3>Zugang und Modell</h3>
      <p className="leise klein">
        Den API-Key bekommst du unter console.anthropic.com → „API Keys“ (beginnt mit sk-ant-). Er wird verschlüsselt gespeichert und
        verlässt den Server nie. Tipp: Dort ein monatliches Ausgabenlimit setzen.
      </p>
      <div className="feld">
        <label htmlFor="k-key">API-Key</label>
        <input
          className="eingabe mono"
          style={{ maxWidth: 420 }}
          id="k-key"
          name="apiKey"
          type="password"
          autoComplete="off"
          placeholder={werte.apiKeyVorhanden ? "•••••••• (gespeichert, leer lassen = bleibt)" : "sk-ant-…"}
        />
        {werte.apiKeyVorhanden && (
          <label className="haken klein leise">
            <input type="checkbox" name="keyLoeschen" value="ja" data-kein-auto /> gespeicherten Key löschen (Tutor aus)
          </label>
        )}
      </div>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="k-modell">Modell für den Tutor</label>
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
          <label htmlFor="k-tokens">Max. Antwortlänge (Tokens)</label>
          <input className="eingabe mono" id="k-tokens" name="maxTokens" type="number" min={200} max={16000} step={100} defaultValue={werte.maxTokens} />
          <span className="hilfe">1 Token ≈ ¾ Wort. Begrenzt auch die Kosten.</span>
        </div>
        <div className="feld">
          <label htmlFor="k-effort">
            Denk-Aufwand
            <Info>Wie lange die KI nachdenkt, bevor sie antwortet. Höher = gründlicher bei schweren Aufgaben, aber langsamer und teurer. Für den Tutor reicht meist „niedrig“ oder „mittel“.</Info>
          </label>
          <Auswahl className="eingabe" id="k-effort" name="effort" defaultValue={werte.effort}>
            <option value="low">niedrig – schnell, günstig</option>
            <option value="medium">mittel</option>
            <option value="high">hoch – gründlicher, langsamer</option>
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="k-kontext">
            Wie viel Stoff der Tutor mitliest
            <Info>Bei jeder Frage bekommt die KI den passenden Lernstoff mit. Mehr Stoff = genauere Antworten, aber jede Frage kostet mehr. Ab der zweiten Frage zum selben Thema wird der Stoff zwischengespeichert und kostet nur noch einen Bruchteil.</Info>
          </label>
          <Auswahl className="eingabe" id="k-kontext" name="kontextZeichen" defaultValue={String(werte.kontextZeichen)}>
            {[
              [40000, "wenig – ca. 12 Seiten Stoff, am günstigsten"],
              [160000, "normal – ca. 50 Seiten Stoff"],
              [400000, "viel – ca. 120 Seiten Stoff"],
              [600000, "sehr viel – ganzes Thema mit allen Übungen"],
            ]
              .concat([40000, 160000, 400000, 600000].includes(werte.kontextZeichen) ? [] : [[werte.kontextZeichen, `${werte.kontextZeichen} Zeichen`]])
              .map(([w, t]) => (
                <option key={w} value={w}>
                  {t}
                </option>
              ))}
          </Auswahl>
          <span className="hilfe">Das ganze Thema (alle Seiten) geht als Wissen an den Tutor. Wird zwischengespeichert, kostet ab der 2. Frage wenig.</span>
        </div>
        <div className="feld">
          <label htmlFor="k-verlauf">Gesprächsverlauf (Nachrichten)</label>
          <input className="eingabe mono" id="k-verlauf" name="verlauf" type="number" min={2} max={40} defaultValue={werte.verlauf} />
          <span className="hilfe">So viele frühere Nachrichten sieht der Tutor mit. Mehr = er erinnert sich länger.</span>
        </div>
      </div>
      <label className="haken">
        <input type="checkbox" name="websuche" value="ja" defaultChecked={werte.websuche} />
        <span>
          Tutor darf im Internet suchen
          <Info>
            Der Tutor entscheidet selbst, wann eine Suche hilft: bei aktuellen Themen, bei Fakten, die er nicht sicher weiß, wenn jemand Quellen braucht
            oder darum bittet. Höchstens 3 Suchen pro Frage. Die Antwort zeigt die Quellen. Kostet zusätzlich etwa 1 Cent pro Suche; die Frage zählt wie
            jede andere Tutor-Frage.
          </Info>
        </span>
      </label>
      <div className="feld">
        <label htmlFor="k-websuche-tag">Internet-Suchen pro Person und Tag</label>
        <input className="eingabe mono" id="k-websuche-tag" name="websucheProTag" type="number" min={0} max={100} defaultValue={werte.websucheProTag} />
        <span className="hilfe">Danach antwortet der Tutor für den Rest des Tages ohne Internet. 10 Suchen kosten höchstens etwa 10 Cent.</span>
      </div>
      <div className="feld">
        <label htmlFor="k-websuche-seiten">Nur auf diesen Seiten suchen (optional)</label>
        <textarea className="eingabe mono" id="k-websuche-seiten" name="websucheSeiten" rows={2} defaultValue={werte.websucheSeiten.join("\n")} placeholder={"de.wikipedia.org\nwww.statistik.at"} />
        <span className="hilfe">Eine Adresse pro Zeile. Leer = der Tutor darf überall suchen.</span>
      </div>
      <label className="haken">
        <input type="checkbox" name="spracheingabe" value="ja" defaultChecked={werte.spracheingabe} />
        <span>
          Spracheingabe im Tutor
          <Info>
            Schüler:innen können ihre Frage mit 🎙 einsprechen und bei „Mündlich prüfen“ mit Stimme antworten: Die Frage wird vom Gerät vorgelesen, die
            Aufnahme geht zum Abschreiben an ElevenLabs (Key unter „Podcasts“) und wird nicht gespeichert. Kostet etwa 1 Cent pro Minute Ton (Preis wie bei
            „Videos transkribieren“).
          </Info>
        </span>
      </label>
      {werte.spracheingabe && !elevenKey && <p className="hilfe">Ohne ElevenLabs-Key (unten bei „Podcasts“) bleibt die Spracheingabe aus.</p>}
      <label className="haken">
        <input type="checkbox" name="stapel" value="ja" defaultChecked={werte.stapel} />
        <span>
          Nicht eilige Arbeit zum halben Preis
          <Info>
            Mitschriften aus dem Unterricht schreibt die KI über die Batch-Schnittstelle von Anthropic ab: kostet die Hälfte, dauert dafür meist ein
            paar Minuten, selten bis zu einigen Stunden. Seitenbau, Tutor und Übungen bleiben sofort.
          </Info>
        </span>
      </label>
      <h3>Seitenbau mit KI (Lehrkräfte)</h3>
      <p className="leise klein">
        Lehrkräfte lassen sich aus ihrem Material (PDF, Fotos, Word …) Lernseiten bauen und ändern sie mit der KI. Dafür lohnt sich ein
        stärkeres Modell. Das Budget gilt pro Lehrkraft und Kalendermonat (du als Admin hast kein Limit). Eine Seite kostet je nach Material
        etwa 0,05 bis 0,40 $.
      </p>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="k-modell-seiten">Modell für den Seitenbau</label>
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
          <label htmlFor="k-effort-seiten">Denk-Aufwand beim Seitenbau</label>
          <Auswahl className="eingabe" id="k-effort-seiten" name="effortSeiten" defaultValue={werte.effortSeiten}>
            <option value="low">niedrig – schnell, günstig</option>
            <option value="medium">mittel (empfohlen)</option>
            <option value="high">hoch – gründlicher, teurer</option>
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="k-modell-termine">Modell zum Einlesen von Schularbeitsplänen</label>
          <Auswahl className="eingabe" id="k-modell-termine" name="modellTermine" defaultValue={werte.modellTermine}>
            <option value="">wie Seitenbau</option>
            {modelle.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="k-budget">
            Monatsbudget pro Lehrkraft (US-$)
            <Info>Höchstbetrag pro Lehrkraft und Kalendermonat für Seitenbau und Termine einlesen mit KI. Ist er aufgebraucht, geht das erst im nächsten Monat wieder. Für dich als Admin gibt es kein Limit.</Info>
          </label>
          <input className="eingabe mono" id="k-budget" name="budgetLehrkraft" type="number" min={0} max={500} step={0.01} defaultValue={werte.budgetLehrkraft} />
          <span className="hilfe">0 = Seitenbau mit KI für Lehrkräfte aus.</span>
        </div>
        <div className="feld">
          <label htmlFor="k-budget-s">
            Monatsbudget pro Schüler:in (US-$)
            <Info>Gilt für eigene Übungssets und Podcasts, nicht für den Tutor (der hat das Tageslimit). Ein Übungsset kostet je nach Modell etwa 1–5 Cent, ein Podcast etwa 5–20 Cent.</Info>
          </label>
          <input className="eingabe mono" id="k-budget-s" name="budgetSchueler" type="number" min={0} max={50} step={0.01} defaultValue={werte.budgetSchueler} />
          <span className="hilfe">Für eigene Übungssets und Podcasts. 0 = aus. Ein Übungsset kostet je nach Modell etwa 1–5 Cent.</span>
        </div>
      </div>
      <p className="leise klein">Modelle, Grenzen und Budget gelten sofort. Nur einen neuen Key speicherst du mit „Key speichern“.</p>
      {ergebnis && (
        <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`} role="status">
          {ergebnis.text}
        </p>
      )}
      <div className="reihe">
        <button className="knopf" type="submit" disabled={laeuft}>
          Key speichern
        </button>
        <button type="button" className="knopf geist" disabled={laeuft || !werte.apiKeyVorhanden} onClick={() => starten(async () => setTest(await kiTesten()))}>
          KI testen
        </button>
      </div>
      {test && (
        <p className={`meldung ${test.ok ? "ok" : "fehler"} klein`} role="status">
          {test.text}
        </p>
      )}
    </form>
  );
}
