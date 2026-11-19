"use client";
import Auswahl from "@/components/Auswahl";
import { useActionState, useState, useTransition } from "react";
import { stimmeProbe, stimmeSpeichern, stimmenAbrufen, type Ergebnis } from "../aktionen";

type Werte = { aktiv: boolean; keyVorhanden: boolean; modell: string; stimmeA: string; stimmeAName: string; stimmeB: string; stimmeBName: string; preisProTausend: number; ausdruck: string };
type Stimme = { id: string; name: string; info: string };

/** Podcasts: ElevenLabs-Key, zwei Stimmen (aus dem eigenen Konto geladen), Modell, Preis – alles im Admin. */
export default function StimmeFormular({ werte, modelle, ausdruecke }: { werte: Werte; modelle: { id: string; name: string }[]; ausdruecke: { id: string; name: string }[] }) {
  const [ergebnis, aktion, speichert] = useActionState<Ergebnis | null, FormData>(stimmeSpeichern, null);
  const [key, setKey] = useState("");
  const [stimmen, setStimmen] = useState<Stimme[]>([]);
  const [laden, setLaden] = useState<string | null>(null);
  const [laeuft, starten] = useTransition();
  const [a, setA] = useState(werte.stimmeA);
  const [b, setB] = useState(werte.stimmeB);
  const [modell, setModell] = useState(werte.modell);
  const [ausdruck, setAusdruck] = useState(werte.ausdruck);
  const [probe, setProbe] = useState<{ text: string; audio?: string } | null>(null);
  const [probeLaeuft, probeStarten] = useTransition();
  const name = (id: string, alt: string) => stimmen.find((s) => s.id === id)?.name ?? alt;
  // gespeicherte Stimmen anzeigen, auch bevor die Liste geladen ist
  const liste = (id: string, n: string) => (id && !stimmen.some((s) => s.id === id) ? [{ id, name: n || id, info: "gespeichert" }, ...stimmen] : stimmen);

  return (
    <form className="stapel" action={aktion}>
      <h2>Podcasts (Sprachausgabe)</h2>
      <p className="leise klein" style={{ margin: 0 }}>
        Schüler:innen und Lehrkräfte können pro Thema einen kurzen Podcast erstellen lassen: Die KI schreibt ein Gespräch aus dem Lernstoff,{" "}
        <a href="https://elevenlabs.io" target="_blank" rel="noopener noreferrer">
          ElevenLabs
        </a>{" "}
        spricht es. Einmal erstellt, hören ihn alle mit Zugang zum Thema. An ElevenLabs geht nur das Skript, keine Namen oder Daten von Schüler:innen.
      </p>
      <label className="haken">
        <input type="checkbox" name="aktiv" value="ja" defaultChecked={werte.aktiv} /> Podcasts einschalten
      </label>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="t-key">ElevenLabs-API-Key {werte.keyVorhanden && <span className="abzeichen gruen">gespeichert</span>}</label>
          <input className="eingabe mono" id="t-key" name="apiKey" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder={werte.keyVorhanden ? "leer lassen = bleibt" : "aus elevenlabs.io → API Keys"} />
          {werte.keyVorhanden && (
            <label className="haken klein">
              <input type="checkbox" name="keyLoeschen" value="ja" /> Key löschen
            </label>
          )}
        </div>
        <div className="feld">
          <label htmlFor="t-modell">Modell</label>
          <Auswahl className="eingabe" id="t-modell" name="modell" value={modell} onChange={(e) => setModell(e.target.value)}>
            {modelle.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </Auswahl>
        </div>
      </div>
      <div className="reihe" style={{ gap: 8 }}>
        <button
          type="button"
          className="knopf geist klein"
          disabled={laeuft || (!key && !werte.keyVorhanden)}
          onClick={() =>
            starten(async () => {
              const r = await stimmenAbrufen(key);
              setLaden(r.text);
              if (r.ok && r.stimmen) setStimmen(r.stimmen);
            })
          }
        >
          {laeuft ? "Lädt …" : "Stimmen laden"}
        </button>
        {laden && <span className="klein">{laden}</span>}
      </div>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="t-a">Stimme A – erklärt (Lehrerin)</label>
          <Auswahl className="eingabe" id="t-a" name="stimmeA" value={a} onChange={(e) => setA(e.target.value)}>
            <option value="">– wählen –</option>
            {liste(werte.stimmeA, werte.stimmeAName).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.info ? ` (${s.info})` : ""}
              </option>
            ))}
          </Auswahl>
          <input type="hidden" name="stimmeAName" value={name(a, werte.stimmeAName)} />
        </div>
        <div className="feld">
          <label htmlFor="t-b">Stimme B – fragt nach (Schüler)</label>
          <Auswahl className="eingabe" id="t-b" name="stimmeB" value={b} onChange={(e) => setB(e.target.value)}>
            <option value="">– wählen –</option>
            {liste(werte.stimmeB, werte.stimmeBName).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.info ? ` (${s.info})` : ""}
              </option>
            ))}
          </Auswahl>
          <input type="hidden" name="stimmeBName" value={name(b, werte.stimmeBName)} />
        </div>
        <div className="feld">
          <label htmlFor="t-ausdruck">Ausdruck</label>
          <Auswahl className="eingabe" id="t-ausdruck" name="ausdruck" value={ausdruck} onChange={(e) => setAusdruck(e.target.value)}>
            {ausdruecke.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </Auswahl>
          <span className="hilfe">Lebendig klingt mehr nach echtem Gespräch, kann aber manchmal übertreiben.</span>
        </div>
        <div className="feld">
          <label htmlFor="t-preis">Preis pro 1000 Zeichen (US-$)</label>
          <input className="eingabe mono" id="t-preis" name="preisProTausend" type="number" min={0} max={5} step={0.01} defaultValue={werte.preisProTausend} />
          <span className="hilfe">Laut deinem ElevenLabs-Tarif – zählt zum KI-Budget und zur Kosten-Übersicht. Ein Podcast hat ca. 5000–7000 Zeichen.</span>
        </div>
      </div>
      <div className="reihe" style={{ gap: 8 }}>
        <button
          type="button"
          className="knopf geist klein"
          disabled={probeLaeuft || !a || !b || !werte.keyVorhanden}
          onClick={() =>
            probeStarten(async () => {
              setProbe(null);
              setProbe(await stimmeProbe({ modell, ausdruck, stimmeA: a, stimmeB: b }));
            })
          }
          title={werte.keyVorhanden ? "Ein kurzes Gespräch mit diesen Einstellungen (kostet ein paar Cent)" : "Zuerst den Key speichern"}
        >
          {probeLaeuft ? "Wird gesprochen …" : "▶ Probe anhören"}
        </button>
        {probe && !probe.audio && <span className="meldung fehler klein">{probe.text}</span>}
        {probe?.audio && (
          <audio controls autoPlay src={probe.audio} className="stimm-probe" />
        )}
      </div>
      {ergebnis && (
        <p className={`meldung ${ergebnis.ok ? "ok" : "fehler"} klein`} role="status">
          {ergebnis.text}
        </p>
      )}
      <button className="knopf" type="submit" disabled={speichert} style={{ justifySelf: "start" }}>
        Speichern
      </button>
    </form>
  );
}
