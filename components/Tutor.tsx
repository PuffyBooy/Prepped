"use client";
import { useEffect, useRef, useState } from "react";

type Nachricht = { rolle: "user" | "assistant"; text: string };

type Props = {
  /** "fach/thema/bereich" */
  bereichId: string;
  /** Titel des Themas, z. B. "Kohlenwasserstoffe" */
  titel: string;
  uebrigStart: number;
  limit: number;
  eingerichtet: boolean;
};

const MAX_LAENGE = 2000;

/**
 * Chatfenster für den KI-Tutor (rechts unten).
 * Die Fragen gehen an unsere Server-Route /api/tutor, die Antwort kommt Stück für Stück zurück.
 * Das Gespräch bleibt nur in diesem Browser-Tab, bis man es schließt.
 */
export default function Tutor({ bereichId, titel, uebrigStart, limit, eingerichtet }: Props) {
  const speicherSchluessel = `tutor:${bereichId}`;
  const [offen, setOffen] = useState(false);
  const [verlauf, setVerlauf] = useState<Nachricht[]>([]);
  const [eingabe, setEingabe] = useState("");
  const [laeuft, setLaeuft] = useState(false);
  const [uebrig, setUebrig] = useState(uebrigStart);
  const [fehler, setFehler] = useState<string | null>(null);
  const verlaufRef = useRef<HTMLDivElement>(null);
  const eingabeRef = useRef<HTMLTextAreaElement>(null);
  const abbruchRef = useRef<AbortController | null>(null);

  const geladenRef = useRef(false);

  // Beim ersten Öffnen: Gespräch aus dem Tab-Speicher holen (falls man die Seite neu geladen hat)
  function oeffnen() {
    if (!geladenRef.current) {
      geladenRef.current = true;
      try {
        const gespeichert = sessionStorage.getItem(speicherSchluessel);
        if (gespeichert) setVerlauf(JSON.parse(gespeichert));
      } catch {
        /* ohne Speicher geht es auch */
      }
    }
    setOffen(true);
  }

  useEffect(() => {
    if (!geladenRef.current) return; // erst speichern, nachdem geladen wurde
    try {
      sessionStorage.setItem(speicherSchluessel, JSON.stringify(verlauf.slice(-20)));
    } catch {
      /* egal */
    }
    verlaufRef.current?.scrollTo({ top: verlaufRef.current.scrollHeight });
  }, [verlauf, speicherSchluessel, offen]);

  useEffect(() => {
    if (offen) eingabeRef.current?.focus();
  }, [offen]);

  useEffect(() => () => abbruchRef.current?.abort(), []);

  async function fragen(e?: React.FormEvent) {
    e?.preventDefault();
    const frage = eingabe.trim();
    if (!frage || laeuft || uebrig <= 0) return;

    const neuerVerlauf: Nachricht[] = [...verlauf, { rolle: "user", text: frage }];
    setVerlauf([...neuerVerlauf, { rolle: "assistant", text: "" }]);
    setEingabe("");
    setFehler(null);
    setLaeuft(true);

    const abbruch = new AbortController();
    abbruchRef.current = abbruch;
    try {
      const antwort = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bereich: bereichId, verlauf: neuerVerlauf }),
        signal: abbruch.signal,
      });

      if (!antwort.ok || !antwort.body) {
        const daten = await antwort.json().catch(() => ({}));
        if (typeof daten.uebrig === "number") setUebrig(daten.uebrig);
        setFehler(daten.fehler ?? "Das hat leider nicht geklappt.");
        setVerlauf(neuerVerlauf.slice(0, -1)); // Frage zurück ins Eingabefeld
        setEingabe(frage);
        return;
      }

      const rest = antwort.headers.get("X-Fragen-Uebrig");
      if (rest !== null) setUebrig(Number(rest));

      const leser = antwort.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      while (true) {
        const { done, value } = await leser.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        setVerlauf([...neuerVerlauf, { rolle: "assistant", text }]);
      }
      if (!text.trim()) setVerlauf([...neuerVerlauf, { rolle: "assistant", text: "(Keine Antwort erhalten.)" }]);
    } catch (err) {
      if ((err as Error).name !== "AbortError") setFehler("Keine Verbindung zum Server.");
      setVerlauf((v) => (v.at(-1)?.rolle === "assistant" && !v.at(-1)?.text ? v.slice(0, -1) : v));
    } finally {
      setLaeuft(false);
      abbruchRef.current = null;
    }
  }

  function neuesGespraech() {
    abbruchRef.current?.abort();
    setVerlauf([]);
    setFehler(null);
  }

  if (!offen) {
    return (
      <button type="button" className="knopf tutor-knopf" onClick={oeffnen} aria-haspopup="dialog">
        💬 <span className="ausblenden-mobil">Frag den </span>Tutor
      </button>
    );
  }

  return (
    <section className="tutor-fenster" role="dialog" aria-label="KI-Tutor">
      <div className="tutor-kopf">
        <div style={{ flex: 1, minWidth: 0, display: "grid" }}>
          <b>KI-Tutor</b>
          <span className="leise" style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {titel}
          </span>
        </div>
        {verlauf.length > 0 && (
          <button type="button" className="knopf geist klein" onClick={neuesGespraech}>
            Neu
          </button>
        )}
        <button type="button" className="rund" onClick={() => setOffen(false)} aria-label="Tutor schließen">
          ✕
        </button>
      </div>

      <div className="tutor-verlauf" ref={verlaufRef} aria-live="polite">
        <div className="hinweis blase system">
          <b>Bitte keine persönlichen Daten eingeben</b> (Name, Adresse, Telefonnummer …). Deine Fragen werden an einen
          KI-Anbieter (Anthropic) geschickt. Die KI kann Fehler machen, prüf wichtige Dinge im Lernmaterial nach.
        </div>
        {verlauf.length === 0 && (
          <div className="blase assistant">
            Hallo! Ich helfe dir bei „{titel}“. Frag mich, was du nicht verstehst, oder schick mir eine Aufgabe, bei der
            du festhängst. Ich gebe dir dann zuerst einen Tipp.
          </div>
        )}
        {verlauf.map((n, i) => (
          <div key={i} className={`blase ${n.rolle}`}>
            {n.text || (laeuft && i === verlauf.length - 1 ? "denkt nach …" : "")}
          </div>
        ))}
        {fehler && (
          <p className="meldung fehler blase system" role="alert">
            {fehler}
          </p>
        )}
      </div>

      <form className="tutor-eingabe" onSubmit={fragen}>
        {!eingerichtet ? (
          <p className="meldung fehler">Der Tutor ist noch nicht eingerichtet.</p>
        ) : uebrig <= 0 ? (
          <p className="meldung fehler">Du hast heute alle {limit} Fragen verbraucht. Morgen geht es weiter!</p>
        ) : (
          <>
            <textarea
              ref={eingabeRef}
              className="eingabe"
              value={eingabe}
              onChange={(e) => setEingabe(e.target.value.slice(0, MAX_LAENGE))}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  fragen();
                }
              }}
              placeholder="Deine Frage …"
              rows={2}
              aria-label="Deine Frage an den Tutor"
              disabled={laeuft}
            />
            <div className="tutor-fuss">
              <span>
                Noch {uebrig} von {limit} Fragen heute
              </span>
              <button type="submit" className="knopf klein" disabled={laeuft || !eingabe.trim()}>
                {laeuft ? "…" : "Senden"}
              </button>
            </div>
          </>
        )}
      </form>
    </section>
  );
}
