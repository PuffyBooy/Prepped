"use client";
import Auswahl from "@/components/Auswahl";
import { useActionState, useState } from "react";
import { kiSeiteNeuAktion, seiteNeuAktion, type Ergebnis } from "./aktionen";

type Props = {
  themaId: string;
  vorlagen: { id: string; name: string }[];
  material: { id: number; titel: string; kiLesbar: boolean; art: string; video?: boolean; mitschrift?: boolean }[];
  ordner: string[];
  ki: { aktiv: boolean; grund: string; stand: string };
  /** ElevenLabs eingerichtet → Hörfassung/Podcast anbieten */
  stimme?: boolean;
};

/** „Gleich dazu erstellen“ – läuft nach der Seite automatisch, aus demselben Material */
const DAZU = [
  { id: "lernkarten", name: "Lernkarten", info: "zum Wiederholen", stimme: false },
  { id: "uebungen", name: "Übungen", info: "mit Lösungen, interaktiv", stimme: false },
  { id: "hoerfassung", name: "Hörfassung", info: "die Seite zum Anhören (ElevenLabs)", stimme: true },
  { id: "podcast", name: "Podcast fürs Thema", info: "Gespräch Lehrerin/Schüler", stimme: true },
] as const;

/** Neue Seite: leer (selbst bauen) oder von der KI aus Material bauen lassen */
export default function NeueSeite({ themaId, vorlagen, material, ordner, ki, stimme = false }: Props) {
  const [art, setArt] = useState<"ki" | "leer">("ki");
  const [vorlage, setVorlage] = useState("stoff");
  const dazu = DAZU.filter((d) => (!d.stimme || stimme) && d.id !== vorlage);
  const [leer, leerAktion, leerLaeuft] = useActionState<Ergebnis | null, FormData>(seiteNeuAktion, null);
  const [kiErg, kiAktion, kiLaeuft] = useActionState<Ergebnis | null, FormData>(kiSeiteNeuAktion, null);
  // Videos (auch YouTube-Links) über ihr Transkript; sonstige Links nicht
  const lesbar = material.filter((m) => (m.art !== "link" && m.art !== "video") || m.video);

  return (
    <div className="stapel">
      <div className="reihe" role="tablist" style={{ gap: 6 }}>
        <button type="button" role="tab" aria-selected={art === "ki"} className={`knopf klein${art === "ki" ? "" : " geist"}`} onClick={() => setArt("ki")}>
          ✨ Mit KI aus Material
        </button>
        <button type="button" role="tab" aria-selected={art === "leer"} className={`knopf klein${art === "leer" ? "" : " geist"}`} onClick={() => setArt("leer")}>
          Leere Seite
        </button>
      </div>

      <datalist id="ordner-liste">
        {ordner.map((o) => (
          <option key={o} value={o} />
        ))}
      </datalist>

      {art === "leer" ? (
        <form action={leerAktion} className="stapel" style={{ gap: 10 }}>
          <input type="hidden" name="themaId" value={themaId} />
          <div className="formular-raster">
            <div className="feld">
              <label htmlFor="ns-titel">Titel</label>
              <input className="eingabe" id="ns-titel" name="titel" required maxLength={120} placeholder="z. B. Übungen zu Kapitel 3" />
            </div>
            <div className="feld">
              <label htmlFor="ns-ordner">Ordner (optional)</label>
              <input className="eingabe" id="ns-ordner" name="ordner" list="ordner-liste" maxLength={40} placeholder="z. B. Übungen" />
            </div>
          </div>
          {leer && !leer.ok && <p className="meldung fehler klein">{leer.text}</p>}
          <button className="knopf" type="submit" disabled={leerLaeuft} style={{ justifySelf: "start" }}>
            Seite anlegen und bearbeiten
          </button>
        </form>
      ) : !ki.aktiv ? (
        <p className="meldung fehler klein">{ki.grund}</p>
      ) : (
        <form action={kiAktion} className="stapel" style={{ gap: 10 }}>
          <input type="hidden" name="themaId" value={themaId} />
          <div className="formular-raster">
            <div className="feld">
              <label htmlFor="ki-vorlage">Was soll entstehen?</label>
              <Auswahl className="eingabe" id="ki-vorlage" name="vorlage" value={vorlage} onChange={(e) => setVorlage(e.target.value)}>
                {vorlagen.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </Auswahl>
            </div>
            <div className="feld">
              <label htmlFor="ki-ordner">Ordner (optional)</label>
              <input className="eingabe" id="ki-ordner" name="ordner" list="ordner-liste" maxLength={40} placeholder="z. B. Übungen" />
            </div>
          </div>
          <div className="feld">
            <label>Material, aus dem die KI die Seite baut</label>
            {lesbar.length === 0 ? (
              <span className="hilfe">Noch kein Material in diesem Thema – lade unten welches hoch, oder beschreibe die Seite im Auftrag.</span>
            ) : (
              <div className="material-wahl">
                {lesbar.map((m) => (
                  <label key={m.id} className="haken klein">
                    <input type="checkbox" name="material" value={m.id} defaultChecked={m.kiLesbar && lesbar.length <= 5} disabled={!m.kiLesbar} />
                    <span>
                      {m.video ? "🎬 " : m.mitschrift ? "✍️ " : ""}
                      {m.titel}
                      {m.mitschrift && <span className="leise"> (Mitschrift – hat Vorrang)</span>}
                      {!m.kiLesbar && <span className="leise">{m.video ? " (noch kein Transkript)" : " (kann die KI nicht lesen)"}</span>}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>
          <div className="feld">
            <label htmlFor="ki-auftrag">Auftrag an die KI (optional)</label>
            <textarea
              className="eingabe"
              id="ki-auftrag"
              name="auftrag"
              rows={3}
              maxLength={4000}
              placeholder="z. B. Nur Kapitel 2 und 3. Viele Beispiele mit Rechenweg. Niveau: 6. Klasse."
            />
          </div>
          {(vorlage === "stoff" || vorlage === "eigen") && dazu.length > 0 && (
            <fieldset className="feld dazu-wahl">
              <legend>Gleich dazu erstellen</legend>
              <div className="material-wahl">
                {dazu.map((d) => (
                  <label key={d.id} className="haken klein">
                    <input type="checkbox" name="dazu" value={d.id} defaultChecked={d.id === "lernkarten" || d.id === "hoerfassung"} />
                    <span>
                      {d.name} <span className="leise">– {d.info}</span>
                    </span>
                  </label>
                ))}
              </div>
              <span className="hilfe">Läuft nach der Seite automatisch weiter und zählt zum KI-Budget. Alles bleibt Entwurf, bis du es freigibst.</span>
            </fieldset>
          )}
          {kiErg && <p className={`meldung ${kiErg.ok ? "ok" : "fehler"} klein`}>{kiErg.text}</p>}
          <div className="reihe">
            <button className="knopf" type="submit" disabled={kiLaeuft}>
              ✨ Seite bauen lassen
            </button>
            <span className="leise klein">{ki.stand}</span>
          </div>
          <p className="leise klein">Die neue Seite ist zuerst ein Entwurf: Schüler sehen sie erst, wenn du sie im Editor freigibst.</p>
        </form>
      )}
    </div>
  );
}
