"use client";
import "./baukasten-start.css";
import Auswahl from "@/components/Auswahl";
import Ikon from "@/components/Ikon";
import { useActionState, useRef, useState, useTransition } from "react";
import type { VorschlagSeite } from "@/lib/ki-klaeren";
import { kiSeiteNeuAktion, kiSeitenBauenAktion, seiteNeuAktion, type Ergebnis } from "./aktionen";
import KiKlaeren from "./KiKlaeren";
import { seiteVorschlagAktion } from "./klaeren-aktionen";

type Props = {
  themaId: string;
  vorlagen: { id: string; name: string }[];
  material: { id: number; titel: string; kiLesbar: boolean; art: string; video?: boolean; mitschrift?: boolean }[];
  ordner: string[];
  ki: { aktiv: boolean; grund: string; stand: string };
  /** ElevenLabs eingerichtet → Hörfassung/Podcast anbieten */
  stimme?: boolean;
};

/** „Gleich dazu erstellen“ (bei „Nur eine bestimmte Art bauen …“) – läuft nach der Seite automatisch, aus demselben Material */
const DAZU = [
  { id: "lernkarten", name: "Lernkarten", info: "zum Wiederholen", stimme: false },
  { id: "uebungen", name: "Übungen", info: "mit Lösungen, interaktiv", stimme: false },
  { id: "hoerfassung", name: "Hörfassung", info: "die Seite zum Anhören (ElevenLabs)", stimme: true },
  { id: "podcast", name: "Podcast fürs Thema", info: "Gespräch Lehrerin/Schüler", stimme: true },
] as const;

/** Höchstlänge für „Stoff als Text einfügen“ (wie MATERIAL_TEXT_MAX in lib/material.ts, das ist „server-only“) */
const TEXT_MAX = 100_000;

/**
 * Neue Seite: von der KI aus Material bauen lassen oder selbst bauen (öffnet den Baukasten /baukasten/<id>).
 * Mit KI: Material wählen und/oder Stoff als Text einfügen, optional einen Wunsch – „KI schlägt vor“ öffnet ein kurzes
 * Gespräch, in dem die KI vorschlägt, welche Seiten sie baut (Zusammenfassung, Übungen, Lernkarten …); die Lehrkraft
 * hakt an/ab und baut. „Ohne Vorschlag gleich bauen“ baut gleich Zusammenfassung, Lernkarten und Übungen.
 * Wer genau eine Art will (z. B. offizielle Matura-Aufgaben), nimmt „Nur eine bestimmte Art bauen …“.
 */
export default function NeueSeite({ themaId, vorlagen, material, ordner, ki, stimme = false }: Props) {
  const [art, setArt] = useState<"ki" | "leer">("ki");
  const [vorlage, setVorlage] = useState("stoff");
  const dazu = DAZU.filter((d) => (!d.stimme || stimme) && d.id !== vorlage);
  const [leer, leerAktion, leerLaeuft] = useActionState<Ergebnis | null, FormData>(seiteNeuAktion, null);
  const [kiErg, kiAktion, kiLaeuft] = useActionState<Ergebnis | null, FormData>(kiSeiteNeuAktion, null);
  const [auftrag, setAuftrag] = useState("");
  const [text, setText] = useState("");
  const [gleich, setGleich] = useState(false);
  // „KI schlägt vor“: Gespräch im Formular; die Eingaben werden beim Öffnen festgehalten
  const [vorschlag, setVorschlag] = useState<{ materialIds: number[]; text: string; wunsch: string } | null>(null);
  const [bauErg, setBauErg] = useState<Ergebnis | null>(null);
  const [baut, bauen] = useTransition();
  const laeuft = kiLaeuft || baut;
  const formRef = useRef<HTMLFormElement>(null);
  // nach dem Start sind Wunsch und Text wieder leer (der Text liegt jetzt als Material im Thema)
  const [gesehen, setGesehen] = useState(kiErg);
  if (kiErg !== gesehen) {
    setGesehen(kiErg);
    if (kiErg?.ok) {
      setAuftrag("");
      setText("");
    }
  }
  const gewaehlt = () => {
    const f = formRef.current;
    return f ? new FormData(f).getAll("material").map(Number).filter((n) => n > 0) : [];
  };
  const fehlt = (ids: number[]) => !ids.length && text.trim().length < 20 && auftrag.trim().length < 5;
  const losBauen = (d: { materialIds: number[]; text: string; auftrag: string; seiten: VorschlagSeite[] }) => {
    const ordnerWert = String(new FormData(formRef.current ?? undefined).get("ordner") ?? "");
    setBauErg(null);
    bauen(async () => {
      const r = await kiSeitenBauenAktion({
        themaId,
        materialIds: d.materialIds,
        text: d.text,
        auftrag: d.auftrag,
        ordner: ordnerWert,
        seiten: d.seiten.map((x) => ({ vorlage: x.vorlage, schwerpunkt: x.schwerpunkt })),
      }).catch((): Ergebnis => ({ ok: false, text: "Keine Verbindung zum Server." }));
      setBauErg(r);
      if (r.ok) {
        setVorschlag(null);
        setAuftrag("");
        setText("");
      }
    });
  };
  const vorschlagen = () => {
    const ids = gewaehlt();
    if (fehlt(ids)) {
      setBauErg({ ok: false, text: "Bitte Material auswählen, Stoff als Text einfügen oder kurz beschreiben, was du willst." });
      return;
    }
    setBauErg(null);
    if (gleich) losBauen({ materialIds: ids, text: text.trim(), auftrag: auftrag.trim(), seiten: [] });
    else setVorschlag({ materialIds: ids, text: text.trim(), wunsch: auftrag.trim() });
  };
  // Videos (auch YouTube-Links) über ihr Transkript; sonstige Links nicht
  const lesbar = material.filter((m) => (m.art !== "link" && m.art !== "video") || m.video);

  return (
    <div className="stapel">
      <div className="ns-wahl" role="radiogroup" aria-label="Wie entsteht die Seite?">
        {(
          [
            ["ki", "kamera", "Mit KI aus Material", "Foto, PDF, Folien oder Text – die KI schlägt Seiten vor und baut Entwürfe."],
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
          <div className="feld">
            <label>Material, aus dem die KI baut</label>
            {lesbar.length === 0 ? (
              <span className="hilfe">Noch kein Material in diesem Thema – lade unten welches hoch, füg den Stoff als Text ein oder beschreib, was du willst.</span>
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
            <label htmlFor="ki-text">
              Stoff als Text einfügen <span className="leise">(optional)</span>
            </label>
            <textarea
              className="eingabe"
              id="ki-text"
              name="text"
              rows={4}
              maxLength={TEXT_MAX}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="z. B. Stoff aus dem Skript, einer Mail oder einer Website hier hineinkopieren"
            />
            <span className="hilfe">Wird beim Bauen als Text-Material in diesem Thema gespeichert{text.length > 0 ? ` (${text.length.toLocaleString("de-AT")} Zeichen)` : ""}.</span>
          </div>
          <div className="formular-raster">
            <div className="feld">
              <label htmlFor="ki-auftrag">
                Wunsch an die KI <span className="leise">(optional)</span>
              </label>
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
            <div className="feld">
              <label htmlFor="ki-ordner">
                Unterpunkt <span className="leise">(optional)</span>
              </label>
              <input
                className="eingabe"
                id="ki-ordner"
                name="ordner"
                list="ordner-liste"
                maxLength={40}
                placeholder="z. B. Übungen"
                // Enter soll nicht „Nur eine bestimmte Art bauen“ absenden
                onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
              />
              <span className="hilfe">Fasst mehrere Seiten im Thema zusammen.</span>
            </div>
          </div>
          {vorschlag && (
            <KiKlaeren
              fragen={(verlauf) => seiteVorschlagAktion({ themaId, ...vorschlag, verlauf })}
              onBauen={(gesamt, seiten) => losBauen({ materialIds: vorschlag.materialIds, text: vorschlag.text, auftrag: gesamt || vorschlag.wunsch, seiten: seiten ?? [] })}
              onAbbrechen={() => setVorschlag(null)}
              platzhalter="z. B. Für die 6. Klasse, kein Probetest, dafür mehr Übungen"
            />
          )}
          {bauErg && <p className={`meldung ${bauErg.ok ? "ok" : "fehler"} klein`}>{bauErg.text}</p>}
          {!vorschlag && (
            <>
              <div className="reihe">
                <button className="knopf" type="button" id="ki-vorschlagen" disabled={laeuft} onClick={vorschlagen}>
                  ✨ {gleich ? "Gleich bauen" : "KI schlägt vor"}
                </button>
                <label className="haken klein">
                  <input type="checkbox" id="ki-gleich" checked={gleich} onChange={(e) => setGleich(e.target.checked)} />
                  <span>Ohne Vorschlag gleich bauen</span>
                </label>
                <span className="leise klein">{ki.stand}</span>
              </div>
              <p className="leise klein">
                {gleich
                  ? "Baut gleich eine Zusammenfassung, Lernkarten und Übungen aus dem Material."
                  : "Die KI schaut sich das Material an und schlägt vor, welche Seiten sie baut – du hakst an, was du willst, und kannst ihr antworten. Gebaut wird erst mit „Jetzt bauen“."}
              </p>
            </>
          )}

          <details className="ns-genau">
            <summary>Nur eine bestimmte Art bauen …</summary>
            <div className="stapel" style={{ gap: 10 }}>
              <div className="feld">
                <label htmlFor="ki-vorlage">Was soll entstehen?</label>
                <Auswahl className="eingabe" id="ki-vorlage" name="vorlage" value={vorlage} onChange={(e) => setVorlage(e.target.value)}>
                  {vorlagen.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </Auswahl>
                <span className="hilfe">Genau eine Seite dieser Art, ohne Vorschlag – z. B. für offizielle Matura-Aufgaben. Material, Text und Wunsch von oben gelten auch hier.</span>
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
              <button className="knopf geist" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
                ✨ Seite bauen lassen
              </button>
            </div>
          </details>
          <p className="leise klein">Neue Seiten sind zuerst Entwürfe: Schüler sehen sie erst, wenn du sie im Editor freigibst.</p>
        </form>
      )}
    </div>
  );
}
