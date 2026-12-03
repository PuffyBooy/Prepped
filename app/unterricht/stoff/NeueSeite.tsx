"use client";
import "./baukasten-start.css";
import Auswahl from "@/components/Auswahl";
import Ikon from "@/components/Ikon";
import { startTransition, useActionState, useRef, useState } from "react";
import type { Vorlage } from "@/lib/ki-bau";
import { kiSeiteNeuAktion, seiteNeuAktion, type Ergebnis } from "./aktionen";
import KiKlaeren from "./KiKlaeren";
import { seiteKlaerenAktion } from "./klaeren-aktionen";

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

/** Neue Seite: von der KI aus Material bauen lassen oder selbst bauen (öffnet den Baukasten /baukasten/<id>) */
export default function NeueSeite({ themaId, vorlagen, material, ordner, ki, stimme = false }: Props) {
  const [art, setArt] = useState<"ki" | "leer">("ki");
  const [vorlage, setVorlage] = useState("stoff");
  const dazu = DAZU.filter((d) => (!d.stimme || stimme) && d.id !== vorlage);
  const [leer, leerAktion, leerLaeuft] = useActionState<Ergebnis | null, FormData>(seiteNeuAktion, null);
  const [kiErg, kiAktion, kiLaeuft] = useActionState<Ergebnis | null, FormData>(kiSeiteNeuAktion, null);
  // „Mit der KI besprechen“: kleiner Chat im Formular, danach „Jetzt bauen“ mit dem präzisierten Auftrag
  const [auftrag, setAuftrag] = useState("");
  const [klaeren, setKlaeren] = useState<{ vorlage: string; auftrag: string; materialIds: number[] } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  // wie vorher (unkontrolliertes Feld, das React nach dem Absenden leert): nach dem Start ist der Auftrag wieder leer
  const [gesehen, setGesehen] = useState(kiErg);
  if (kiErg !== gesehen) {
    setGesehen(kiErg);
    if (kiErg?.ok) setAuftrag("");
  }
  const besprechen = () => {
    const f = formRef.current;
    if (!f) return;
    const fd = new FormData(f);
    setKlaeren({ vorlage, auftrag: auftrag.trim(), materialIds: fd.getAll("material").map(Number).filter((n) => n > 0) });
  };
  const jetztBauen = (praezise: string) => {
    const f = formRef.current;
    if (!f) return;
    setAuftrag(praezise);
    setKlaeren(null);
    const fd = new FormData(f);
    fd.set("auftrag", praezise);
    fd.delete("klaeren");
    startTransition(() => kiAktion(fd));
  };
  // Videos (auch YouTube-Links) über ihr Transkript; sonstige Links nicht
  const lesbar = material.filter((m) => (m.art !== "link" && m.art !== "video") || m.video);

  return (
    <div className="stapel">
      <div className="ns-wahl" role="radiogroup" aria-label="Wie entsteht die Seite?">
        {(
          [
            ["ki", "kamera", "Mit KI aus Material", "Foto, PDF oder Folien – die KI baut einen Entwurf."],
            ["leer", "stift", "Selbst bauen", "Öffnet den Baukasten. Dort wählst du eine Vorlage oder startest leer."],
          ] as const
        ).map(([id, ikon, titel, text]) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={art === id}
            className={`ns-karte${art === id ? " sticker gerade an" : ""}`}
            data-art={id}
            onClick={() => setArt(id)}
          >
            <span className="ns-punkt" aria-hidden />
            <span className={`ikon-kachel${art === id ? " lime" : ""}`}>
              <Ikon name={ikon} />
            </span>
            <span>
              <b>{titel}</b>
              <span className="leise">{text}</span>
            </span>
          </button>
        ))}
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
              <label htmlFor="ns-titel">Wie heißt die Seite?</label>
              <input className="eingabe" id="ns-titel" name="titel" required maxLength={120} placeholder="z. B. Lichtreaktion" />
            </div>
            <div className="feld">
              <label htmlFor="ns-ordner">
                Unterpunkt <span className="leise">(optional)</span>
              </label>
              <input className="eingabe" id="ns-ordner" name="ordner" list="ordner-liste" maxLength={40} placeholder="z. B. Übungen" />
              <span className="hilfe">Fasst mehrere Seiten im Thema zusammen.</span>
            </div>
          </div>
          {leer && !leer.ok && <p className="meldung fehler klein">{leer.text}</p>}
          <button className="knopf lime" type="submit" disabled={leerLaeuft} style={{ justifySelf: "start" }}>
            <Ikon name="pfeil" groesse={18} />
            Seite anlegen und im Baukasten öffnen
          </button>
          <p className="leise klein">Bleibt ein Entwurf, bis du sie veröffentlichst.</p>
        </form>
      ) : !ki.aktiv ? (
        <p className="meldung fehler klein">{ki.grund}</p>
      ) : (
        <form ref={formRef} action={kiAktion} className="stapel" style={{ gap: 10 }}>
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
              <label htmlFor="ki-ordner">
                Unterpunkt <span className="leise">(optional)</span>
              </label>
              <input className="eingabe" id="ki-ordner" name="ordner" list="ordner-liste" maxLength={40} placeholder="z. B. Übungen" />
              <span className="hilfe">Fasst mehrere Seiten im Thema zusammen.</span>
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
              value={auftrag}
              onChange={(e) => setAuftrag(e.target.value)}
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
          {klaeren && (
            <KiKlaeren
              fragen={(verlauf) => seiteKlaerenAktion(themaId, klaeren.vorlage as Vorlage, klaeren.auftrag, klaeren.materialIds, verlauf)}
              onBauen={jetztBauen}
              onAbbrechen={() => setKlaeren(null)}
            />
          )}
          {kiErg && <p className={`meldung ${kiErg.ok ? "ok" : "fehler"} klein`}>{kiErg.text}</p>}
          {!klaeren && (
            <div className="reihe">
              <button className="knopf" type="button" disabled={kiLaeuft} onClick={besprechen}>
                💬 Mit der KI besprechen
              </button>
              <button className="knopf geist" type="submit" disabled={kiLaeuft}>
                ✨ Seite bauen lassen <span className="leise klein">(Gleich bauen, ohne Rückfragen)</span>
              </button>
              <span className="leise klein">{ki.stand}</span>
            </div>
          )}
          {!klaeren && <p className="leise klein">Besprechen: Die KI sagt kurz, was sie bauen würde, und fragt nach – gebaut wird erst mit „Jetzt bauen“.</p>}
          <p className="leise klein">Die neue Seite ist zuerst ein Entwurf: Schüler sehen sie erst, wenn du sie im Editor freigibst.</p>
        </form>
      )}
    </div>
  );
}
