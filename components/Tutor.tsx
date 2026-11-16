"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { chatOeffnen, chatsZumThema } from "@/app/chats/aktionen";
import { lehrerFrageAusChat } from "@/app/fragen/aktionen";

type Nachricht = { rolle: "user" | "assistant"; text: string; mitFoto?: boolean; vorschau?: string };
type ChatEintrag = { id: number; titel: string; aktualisiertAm: string; anzahl: number };
type Foto = { typ: "image/jpeg"; daten: string; vorschau: string };

type Props = {
  /** "fach/thema/bereich" */
  bereichId: string;
  /** Titel des Themas, z. B. "Kohlenwasserstoffe" */
  titel: string;
  uebrigStart: number;
  limit: number;
  eingerichtet: boolean;
  /** Gespräch, das gleich geöffnet werden soll (von der Seite „Meine Tutor-Chats“) */
  startChat?: number | null;
};

const MAX_LAENGE = 2000;
const FOTO_MAX_PIXEL = 1568; // längere Seite; größer bringt der KI nichts, kostet nur mehr
const NUR_FOTO = "Schau dir bitte mein Foto an und hilf mir dabei.";
const UEBUNGSFRAGEN = "Stell mir bitte 5 Übungsfragen zu diesem Thema, von leicht bis schwer, ohne die Lösungen. Ich antworte dann und du korrigierst.";

/** Foto im Browser verkleinern und als JPEG (base64) zurückgeben. Das Original verlässt das Gerät nie. */
async function fotoVerkleinern(datei: File): Promise<Foto> {
  const bild = await createImageBitmap(datei);
  const faktor = Math.min(1, FOTO_MAX_PIXEL / Math.max(bild.width, bild.height));
  const b = Math.max(1, Math.round(bild.width * faktor));
  const h = Math.max(1, Math.round(bild.height * faktor));
  const leinwand = document.createElement("canvas");
  leinwand.width = b;
  leinwand.height = h;
  const ctx = leinwand.getContext("2d");
  if (!ctx) throw new Error("kein Canvas");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, b, h);
  ctx.drawImage(bild, 0, 0, b, h);
  bild.close();
  const url = leinwand.toDataURL("image/jpeg", 0.85);
  return { typ: "image/jpeg", daten: url.slice(url.indexOf(",") + 1), vorschau: url };
}

/**
 * Chatfenster für den KI-Tutor (rechts unten).
 * Fragen gehen an /api/tutor, die Antwort kommt Stück für Stück zurück.
 * Gespräche werden am Server gespeichert (nur für dich sichtbar) und lassen sich später weiterführen.
 * Seiten im Rahmen (z. B. der Probetest) können per postMessage eine Frage schicken („Erklär mir den Fehler“).
 */
export default function Tutor({ bereichId, titel, uebrigStart, limit, eingerichtet, startChat = null }: Props) {
  const themaId = bereichId.split("/").slice(0, 2).join("/");
  const sitzungsSchluessel = `tutor-chat:${bereichId}`;
  const [offen, setOffen] = useState(false);
  const [chatId, setChatId] = useState<number | null>(null);
  const [verlauf, setVerlauf] = useState<Nachricht[]>([]);
  const [eingabe, setEingabe] = useState("");
  const [foto, setFoto] = useState<Foto | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const [uebrig, setUebrig] = useState(uebrigStart);
  const [fehler, setFehler] = useState<string | null>(null);
  const [liste, setListe] = useState<ChatEintrag[] | null>(null);
  const [gemerkt, setGemerkt] = useState<Record<number, string>>({});
  const verlaufRef = useRef<HTMLDivElement>(null);
  const eingabeRef = useRef<HTMLTextAreaElement>(null);
  const dateiRef = useRef<HTMLInputElement>(null);
  const abbruchRef = useRef<AbortController | null>(null);
  const geladenRef = useRef(false);
  // aktuelle Werte für den postMessage-Empfänger
  const zustandRef = useRef({ verlauf, chatId, laeuft, uebrig });
  useEffect(() => {
    zustandRef.current = { verlauf, chatId, laeuft, uebrig };
  });

  const chatLaden = useCallback(
    async (id: number) => {
      const c = await chatOeffnen(id).catch(() => null);
      if (!c) return false;
      setChatId(c.id);
      setVerlauf(c.nachrichten);
      setListe(null);
      setFehler(null);
      try {
        sessionStorage.setItem(sitzungsSchluessel, String(c.id));
      } catch {}
      return true;
    },
    [sitzungsSchluessel],
  );

  // Beim ersten Öffnen: das zuletzt offene Gespräch in diesem Tab weiterführen
  const oeffnen = useCallback(async () => {
    setOffen(true);
    if (geladenRef.current) return;
    geladenRef.current = true;
    let id = startChat;
    if (!id) {
      try {
        id = Number(sessionStorage.getItem(sitzungsSchluessel)) || null;
      } catch {}
    }
    if (id) await chatLaden(id);
  }, [startChat, sitzungsSchluessel, chatLaden]);

  // Von der Seite „Meine Tutor-Chats“ kommend: gleich öffnen
  useEffect(() => {
    if (!startChat) return;
    const t = setTimeout(() => void oeffnen(), 0);
    return () => clearTimeout(t);
  }, [startChat, oeffnen]);

  useEffect(() => {
    verlaufRef.current?.scrollTo({ top: verlaufRef.current.scrollHeight });
  }, [verlauf, offen, liste]);

  useEffect(() => {
    if (offen) eingabeRef.current?.focus();
  }, [offen]);

  useEffect(() => () => abbruchRef.current?.abort(), []);

  const fragen = useCallback(
    async (text?: string) => {
      const { verlauf: v, chatId: id, laeuft: l, uebrig: u } = zustandRef.current;
      const frage = (text ?? eingabe).trim() || (foto && text === undefined ? NUR_FOTO : "");
      if (!frage || l || u <= 0) return;
      const mitFoto = text === undefined ? foto : null;

      const neu: Nachricht = { rolle: "user", text: frage, mitFoto: Boolean(mitFoto), vorschau: mitFoto?.vorschau };
      const neuerVerlauf: Nachricht[] = [...v, neu];
      setVerlauf([...neuerVerlauf, { rolle: "assistant", text: "" }]);
      if (text === undefined) {
        setEingabe("");
        setFoto(null);
      }
      setFehler(null);
      setLaeuft(true);
      setListe(null);

      const abbruch = new AbortController();
      abbruchRef.current = abbruch;
      try {
        const antwort = await fetch("/api/tutor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bereich: bereichId,
            chatId: id,
            verlauf: neuerVerlauf.filter((n) => n.text.trim()).map((n) => ({ rolle: n.rolle, text: n.text })),
            bild: mitFoto ? { typ: mitFoto.typ, daten: mitFoto.daten } : null,
          }),
          signal: abbruch.signal,
        });

        if (!antwort.ok || !antwort.body) {
          const daten = await antwort.json().catch(() => ({}));
          if (typeof daten.uebrig === "number") setUebrig(daten.uebrig);
          setFehler(daten.fehler ?? "Das hat leider nicht geklappt.");
          setVerlauf(v);
          if (text === undefined) {
            setEingabe(frage === NUR_FOTO ? "" : frage);
            setFoto(mitFoto);
          }
          return;
        }

        const rest = antwort.headers.get("X-Fragen-Uebrig");
        if (rest !== null) setUebrig(Number(rest));
        const neueId = Number(antwort.headers.get("X-Chat-Id"));
        if (neueId) {
          setChatId(neueId);
          try {
            sessionStorage.setItem(sitzungsSchluessel, String(neueId));
          } catch {}
        }

        const leser = antwort.body.getReader();
        const decoder = new TextDecoder();
        let stueck = "";
        while (true) {
          const { done, value } = await leser.read();
          if (done) break;
          stueck += decoder.decode(value, { stream: true });
          setVerlauf([...neuerVerlauf, { rolle: "assistant", text: stueck }]);
        }
        if (!stueck.trim()) setVerlauf([...neuerVerlauf, { rolle: "assistant", text: "(Keine Antwort erhalten.)" }]);
      } catch (err) {
        if ((err as Error).name !== "AbortError") setFehler("Keine Verbindung zum Server.");
        setVerlauf((x) => (x.at(-1)?.rolle === "assistant" && !x.at(-1)?.text ? x.slice(0, -1) : x));
      } finally {
        setLaeuft(false);
        abbruchRef.current = null;
      }
    },
    [bereichId, eingabe, foto, sitzungsSchluessel],
  );

  // Fragen aus der Seite im Rahmen (z. B. Probetest: „Erklär mir den Fehler“)
  useEffect(() => {
    function empfangen(e: MessageEvent) {
      if (e.origin !== window.location.origin) return;
      const rahmen = document.querySelector<HTMLIFrameElement>("iframe.thema-rahmen");
      if (!rahmen || e.source !== rahmen.contentWindow) return;
      const d = e.data as { typ?: string; text?: unknown };
      if (d?.typ !== "ace-it-tutor" || typeof d.text !== "string" || !d.text.trim()) return;
      void oeffnen().then(() => fragen(d.text!.toString().slice(0, MAX_LAENGE)));
    }
    window.addEventListener("message", empfangen);
    return () => window.removeEventListener("message", empfangen);
  }, [oeffnen, fragen]);

  function neuesGespraech() {
    abbruchRef.current?.abort();
    setVerlauf([]);
    setChatId(null);
    setFehler(null);
    setListe(null);
    try {
      sessionStorage.removeItem(sitzungsSchluessel);
    } catch {}
  }

  async function listeZeigen() {
    if (liste) return setListe(null);
    setListe(await chatsZumThema(themaId).catch(() => []));
  }

  async function fotoGewaehlt(e: React.ChangeEvent<HTMLInputElement>) {
    const datei = e.target.files?.[0];
    e.target.value = "";
    if (!datei) return;
    if (!datei.type.startsWith("image/")) return setFehler("Bitte ein Foto auswählen (JPG, PNG, HEIC …).");
    try {
      setFoto(await fotoVerkleinern(datei));
      setFehler(null);
      eingabeRef.current?.focus();
    } catch {
      setFehler("Dieses Foto kann dein Browser nicht öffnen. Versuch ein JPG oder PNG.");
    }
  }

  async function fuerLehrer(i: number, text: string) {
    const e = await lehrerFrageAusChat(bereichId, text).catch(() => ({ ok: false, text: "Hat nicht geklappt." }));
    setGemerkt((g) => ({ ...g, [i]: e.ok ? "✓ für den Lehrer gemerkt" : e.text }));
  }

  if (!offen) {
    return (
      <button type="button" className="knopf tutor-knopf" onClick={oeffnen} aria-haspopup="dialog">
        💬 <span className="ausblenden-mobil">Frag den </span>Tutor
      </button>
    );
  }

  const kannFragen = eingerichtet && uebrig > 0;

  return (
    <section className="tutor-fenster" role="dialog" aria-label="KI-Tutor">
      <div className="tutor-kopf">
        <div style={{ flex: 1, minWidth: 0, display: "grid" }}>
          <b>KI-Tutor</b>
          <span className="leise" style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {titel}
          </span>
        </div>
        <button type="button" className="rund" onClick={listeZeigen} aria-label="Frühere Gespräche" title="Frühere Gespräche" aria-pressed={Boolean(liste)}>
          🕘
        </button>
        {(verlauf.length > 0 || chatId) && (
          <button type="button" className="knopf geist klein" onClick={neuesGespraech}>
            Neu
          </button>
        )}
        <button type="button" className="rund" onClick={() => setOffen(false)} aria-label="Tutor schließen">
          ✕
        </button>
      </div>

      <div className="tutor-verlauf" ref={verlaufRef} aria-live="polite">
        {liste ? (
          <div className="tutor-liste">
            <b>Frühere Gespräche zu „{titel}“</b>
            {liste.length === 0 && <p className="leise klein">Noch keine.</p>}
            {liste.map((c) => (
              <button key={c.id} type="button" className={`tutor-liste-eintrag${c.id === chatId ? " aktiv" : ""}`} onClick={() => chatLaden(c.id)}>
                <span>{c.titel}</span>
                <small className="leise">
                  {new Date(c.aktualisiertAm).toLocaleDateString("de-AT", { day: "numeric", month: "short" })} · {c.anzahl} {c.anzahl === 1 ? "Nachricht" : "Nachrichten"}
                </small>
              </button>
            ))}
            <Link href="/chats" className="klein">
              Alle meine Chats ansehen →
            </Link>
          </div>
        ) : (
          <>
            <div className="hinweis blase system">
              <b>Bitte keine persönlichen Daten eingeben</b> (Name, Adresse, Telefonnummer …), auch nicht auf Fotos. Deine Fragen gehen an
              einen KI-Anbieter (Anthropic). Das Gespräch wird für dich gespeichert (nur du siehst es, nach 6 Monaten wird es gelöscht).
              Die KI kann Fehler machen.
            </div>
            {verlauf.length === 0 && (
              <div className="blase assistant">
                Hallo! Ich helfe dir bei „{titel}“. Frag mich, was du nicht verstehst, schick ein Foto von deiner Rechnung oder lass dir
                Übungsfragen stellen.
                {kannFragen && (
                  <div className="tutor-schnell">
                    <button type="button" className="knopf geist klein" onClick={() => fragen(UEBUNGSFRAGEN)} disabled={laeuft}>
                      🎯 Übungsfragen stellen
                    </button>
                  </div>
                )}
              </div>
            )}
            {verlauf.map((n, i) => (
              <div key={i} className={`blase ${n.rolle}`}>
                {n.vorschau && (
                  // eslint-disable-next-line @next/next/no-img-element -- lokale Vorschau (data:-URL), nichts zu optimieren
                  <img src={n.vorschau} alt="Dein Foto" className="tutor-foto" />
                )}
                {n.mitFoto && !n.vorschau && <span className="leise klein">📷 mit Foto (nicht gespeichert)</span>}
                {n.text || (laeuft && i === verlauf.length - 1 ? "denkt nach …" : "")}
                {n.rolle === "user" && n.text && n.text !== UEBUNGSFRAGEN && !n.text.startsWith("Probetest ") && (
                  <div className="tutor-merken">
                    {gemerkt[i] ? (
                      <small>{gemerkt[i]}</small>
                    ) : (
                      <button type="button" onClick={() => fuerLehrer(i, n.text)} title="Diese Frage auf die Liste für die nächste Stunde setzen">
                        🧑‍🏫 Für den Lehrer merken
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
            {fehler && (
              <p className="meldung fehler blase system" role="alert">
                {fehler}
              </p>
            )}
          </>
        )}
      </div>

      <form
        className="tutor-eingabe"
        onSubmit={(e) => {
          e.preventDefault();
          void fragen();
        }}
      >
        {!eingerichtet ? (
          <p className="meldung fehler">Der Tutor ist noch nicht eingerichtet.</p>
        ) : uebrig <= 0 ? (
          <p className="meldung fehler">Du hast heute alle {limit} Fragen verbraucht. Morgen geht es weiter!</p>
        ) : (
          <>
            {foto && (
              <div className="tutor-foto-vorschau">
                {/* eslint-disable-next-line @next/next/no-img-element -- lokale Vorschau */}
                <img src={foto.vorschau} alt="Ausgewähltes Foto" />
                <span className="klein leise">Foto wird mit der nächsten Frage geschickt.</span>
                <button type="button" className="rund" onClick={() => setFoto(null)} aria-label="Foto entfernen">
                  ✕
                </button>
              </div>
            )}
            <textarea
              ref={eingabeRef}
              className="eingabe"
              value={eingabe}
              onChange={(e) => setEingabe(e.target.value.slice(0, MAX_LAENGE))}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  void fragen();
                }
              }}
              placeholder={foto ? "Was soll ich mir am Foto anschauen?" : "Deine Frage …"}
              rows={2}
              aria-label="Deine Frage an den Tutor"
              disabled={laeuft}
            />
            <div className="tutor-fuss">
              <span>
                Noch {uebrig} von {limit} Fragen heute
              </span>
              <span className="reihe" style={{ gap: 6, flexWrap: "nowrap" }}>
                <input ref={dateiRef} type="file" accept="image/*" hidden onChange={fotoGewaehlt} />
                <button type="button" className="rund" onClick={() => dateiRef.current?.click()} aria-label="Foto anhängen" title="Foto vom Heft anhängen" disabled={laeuft}>
                  📷
                </button>
                <button type="submit" className="knopf klein" disabled={laeuft || (!eingabe.trim() && !foto)}>
                  {laeuft ? "…" : "Senden"}
                </button>
              </span>
            </div>
          </>
        )}
      </form>
    </section>
  );
}
