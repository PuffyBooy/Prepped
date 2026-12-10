"use client";
import { useEffect, useRef, useState } from "react";
import type { KlaerAntwort, KlaerNachricht, VorschlagSeite } from "@/lib/ki-klaeren";

/** Gleiche Werte wie lib/ki-klaeren.ts (das ist „server-only“) */
const RUNDEN = 6;
const MAX_TEXT = 2000;

type Antwort = { ok: true; antwort: KlaerAntwort & { seiten?: VorschlagSeite[] } } | { ok: false; text: string };
type Zeile = VorschlagSeite & { an: boolean };

/**
 * Kleiner Chat „Mit der KI besprechen“: Die KI sagt, was sie sieht und bauen würde, und fragt nach; die Lehrkraft
 * antwortet frei, der präzisierte Auftrag ändert sich mit. „Jetzt bauen“ übergibt ihn an den normalen Bau.
 * Startet beim Einblenden mit der ersten Runde (ohne Nachricht der Lehrkraft).
 * Liefert die KI zusätzlich `seiten` („KI schlägt vor“), erscheint der Vorschlag als Liste zum An-/Abhaken (Schwerpunkt
 * änderbar); „Jetzt bauen“ übergibt dann auch die angehakten Seiten.
 */
export default function KiKlaeren({
  fragen,
  onBauen,
  onAbbrechen,
  bauenText = "Jetzt bauen",
  platzhalter = "z. B. 7. Klasse, eher kurz, mit Übungen zum Rechnen",
}: {
  fragen: (verlauf: KlaerNachricht[]) => Promise<Antwort>;
  onBauen: (auftrag: string, seiten?: VorschlagSeite[]) => void;
  onAbbrechen: () => void;
  bauenText?: string;
  platzhalter?: string;
}) {
  const [verlauf, setVerlauf] = useState<KlaerNachricht[]>([]);
  const [auftrag, setAuftrag] = useState("");
  const [bereit, setBereit] = useState(false);
  // Vorschlag (nur bei „KI schlägt vor“): null = kein Vorschlag-Modus
  const [seiten, setSeiten] = useState<Zeile[] | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const [fehler, setFehler] = useState("");
  const [text, setText] = useState("");
  const gestartet = useRef(false);
  const ende = useRef<HTMLDivElement>(null);
  const runden = verlauf.filter((n) => n.von === "ki").length;
  const fertig = runden >= RUNDEN;

  const runde = async (neu: KlaerNachricht[]) => {
    setLaeuft(true);
    setFehler("");
    const r = await fragen(neu).catch((): Antwort => ({ ok: false, text: "Keine Verbindung zum Server." }));
    setLaeuft(false);
    if (!r.ok) {
      setFehler(r.text);
      return false;
    }
    setVerlauf([...neu, { von: "ki", text: r.antwort.nachricht, fragen: r.antwort.fragen }]);
    if (r.antwort.auftrag) setAuftrag(r.antwort.auftrag);
    if (r.antwort.seiten) {
      // neuer Vorschlag: was die Lehrkraft schon abgehakt hatte (gleiche Art und Schwerpunkt), bleibt abgehakt
      const aus = new Set((seiten ?? []).filter((z) => !z.an).map((z) => `${z.vorlage}|${z.schwerpunkt}`));
      setSeiten(r.antwort.seiten.map((z) => ({ ...z, an: !aus.has(`${z.vorlage}|${z.schwerpunkt}`) })));
    }
    setBereit(r.antwort.bereit);
    return true;
  };

  useEffect(() => {
    if (gestartet.current) return;
    gestartet.current = true;
    void runde([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- nur beim Einblenden
  }, []);

  useEffect(() => {
    ende.current?.scrollIntoView({ block: "nearest" });
  }, [verlauf.length, laeuft]);

  const senden = async () => {
    const t = text.trim();
    if (!t || laeuft || fertig) return;
    const neu: KlaerNachricht[] = [...verlauf, { von: "ich", text: t.slice(0, MAX_TEXT) }];
    setVerlauf(neu);
    setText("");
    if (!(await runde(neu))) {
      // nicht verlieren: Text zurück ins Feld
      setVerlauf(verlauf);
      setText(t);
    }
  };

  return (
    <div className="ki-klaeren" aria-label="Mit der KI besprechen">
      <div className="ki-klaeren-verlauf" aria-live="polite">
        {verlauf.map((n, i) => (
          <div key={i} className={`ki-klaeren-nachricht ${n.von}`}>
            <span className="ki-klaeren-wer">{n.von === "ki" ? "KI" : "Du"}</span>
            <p>{n.text}</p>
            {n.fragen && n.fragen.length > 0 && (
              <ul className="ki-klaeren-fragen">
                {n.fragen.map((f, j) => (
                  <li key={j}>{f}</li>
                ))}
              </ul>
            )}
          </div>
        ))}
        {laeuft && <p className="ki-klaeren-denkt leise klein">Die KI liest und denkt …</p>}
        <div ref={ende} />
      </div>
      {fehler && <p className="meldung fehler klein">{fehler}</p>}
      {seiten && seiten.length > 0 && (
        <fieldset className="ki-vorschlag">
          <legend>{bereit ? "Bereit – diese Seiten baut die KI:" : "Vorschlag – diese Seiten würde die KI bauen:"}</legend>
          {seiten.map((z, i) => (
            <div key={i} className="ki-vorschlag-seite" data-vorlage={z.vorlage}>
              <label className="haken klein">
                <input
                  type="checkbox"
                  name="vorschlag"
                  value={z.vorlage}
                  checked={z.an}
                  onChange={(e) => setSeiten(seiten.map((y, j) => (j === i ? { ...y, an: e.target.checked } : y)))}
                />
                <b>{z.name}</b>
              </label>
              <input
                className="eingabe klein"
                aria-label={`Schwerpunkt: ${z.name}`}
                maxLength={600}
                value={z.schwerpunkt}
                disabled={!z.an}
                placeholder="Schwerpunkt (optional)"
                // im Formular „Neue Seite“ soll Enter nichts absenden
                onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
                onChange={(e) => setSeiten(seiten.map((y, j) => (j === i ? { ...y, schwerpunkt: e.target.value } : y)))}
              />
            </div>
          ))}
          <span className="hilfe">Hak ab, was du nicht brauchst, oder schreib der KI, was anders sein soll. Alles bleibt Entwurf – danach verbesserst du es im Editor.</span>
        </fieldset>
      )}
      {auftrag && (
        <details className="ki-klaeren-auftrag" open={bereit && !seiten}>
          <summary>{seiten ? "Gilt für alle Seiten:" : bereit ? "Bereit – so baut die KI:" : "So würde die KI bauen:"}</summary>
          <p>{auftrag}</p>
        </details>
      )}
      {fertig ? (
        <p className="leise klein">Genug besprochen – jetzt bauen.</p>
      ) : (
        <div className="feld">
          <label htmlFor="ki-klaeren-text" className="klein">
            Deine Antwort
          </label>
          <textarea
            className="eingabe"
            id="ki-klaeren-text"
            name="klaeren"
            rows={2}
            maxLength={MAX_TEXT}
            value={text}
            disabled={laeuft && !verlauf.length}
            placeholder={platzhalter}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                void senden();
              }
            }}
          />
        </div>
      )}
      <div className="reihe ki-klaeren-knoepfe">
        {!fertig && (
          <button type="button" className="knopf geist klein" disabled={laeuft || !text.trim()} onClick={() => void senden()}>
            Senden
          </button>
        )}
        {fehler && !verlauf.length && !laeuft && (
          <button type="button" className="knopf geist klein" onClick={() => void runde([])}>
            Nochmal versuchen
          </button>
        )}
        <button
          type="button"
          className="knopf klein"
          disabled={laeuft || (seiten ? !seiten.some((z) => z.an) : !auftrag)}
          onClick={() => onBauen(auftrag, seiten?.filter((z) => z.an).map(({ vorlage, name, schwerpunkt }) => ({ vorlage, name, schwerpunkt: schwerpunkt.trim() })))}
        >
          ✨ {bauenText}
        </button>
        <button type="button" className="knopf geist klein" disabled={laeuft} onClick={onAbbrechen}>
          Abbrechen
        </button>
        <span className="leise klein">
          Runde {Math.min(runden + (laeuft ? 1 : 0), RUNDEN)} von {RUNDEN}
        </span>
      </div>
    </div>
  );
}
