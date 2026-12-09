"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useId, useRef, useState } from "react";
import Md, { mdVorladen } from "@/components/bloecke/Md";
import { quellenHost, quellenLesen, websucheAngebot, WEBSUCHE_FRAGE } from "@/lib/websuche";
import {
  ERKLAER_ENDE,
  ERKLAER_PLAN,
  erklaerLaeuft,
  erklaerStart,
  frageAmEnde,
  MUENDLICH,
  MUENDLICH_ALLGEMEIN,
  MUENDLICH_FRAGEN,
  MUENDLICH_STIMME,
  MUENDLICH_STIMME_ALLGEMEIN,
  muendlichStimmeStand,
  SEITENCHAT_FRAGE,
  type SeitenchatFrage,
  START_FRAGE,
  UEBUNGSFRAGEN,
  UEBUNGSFRAGEN_ALLGEMEIN,
} from "@/lib/tutor-start";
import { chatOeffnen, chatsZumThema } from "@/app/chats/aktionen";
import { kiEinwilligen } from "@/app/konto/aktionen";
import { hinweisGesehen } from "@/app/tour/aktionen";
import { KarteAnsicht, WerkzeugZeile } from "@/components/TutorKarten";
import { Anhoeren, AufnahmeLeiste, mikroGrund, StimmKarte, useAufnahme } from "@/components/TutorStimme";
import { vorlesenFreischalten } from "@/lib/browser/vorlesen";
import { teilAnhaengen, type AbhakenKarte, type Ereignis, type Teil } from "@/lib/tutor-teile";
import Ikon from "@/components/Ikon";
import PlusAbzeichen from "@/components/PlusAbzeichen";
import { PlusKarte } from "@/components/PlusSperre";
import type { Funktion, PlusAnzeige } from "@/lib/plaene-katalog";
import ElternBereich from "@/components/ElternBereich";
import Kaestchen from "@/components/wow/Kaestchen";
import WartenShow from "@/components/wow/WartenShow";
import { useWow } from "@/components/wow/useWow";
import "@/components/wow/tutor.css";
import FormelVorschau from "@/components/mitdenken/FormelVorschau";
import type { ElternAnzeige } from "@/lib/eltern";
import TutorDaumen from "@/components/umfrage/TutorDaumen";
import { umfragePost } from "@/components/umfrage/umfrage-client";

/** teile: Antwort mit Werkzeugen (Text, ✓-Zeilen, Karten), sonst nur text */
type Nachricht = { rolle: "user" | "assistant"; text: string; mitFoto?: boolean; vorschau?: string; teile?: Teil[] | null };

/** Text einer Antwort aus ihren Teilen (für Verlauf und Prüfungen wie „Erklär's mir läuft“) */
const textAus = (teile: Teil[]) =>
  teile
    .filter((t) => t.typ === "text")
    .map((t) => t.text)
    .join("\n\n");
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
  /** Hat die Person der Übermittlung an den KI-Anbieter zugestimmt? Sonst erst den Hinweis zeigen. */
  einwilligung: boolean;
  /** z. B. „Anthropic PBC, San Francisco, USA …“ (aus lib/rechtliches) */
  kiAnbieter: string;
  /** Nach so vielen Tagen werden Gespräche gelöscht */
  chatTage: number;
  /** Eigene Tutor-Seite (/tutor): immer offen, füllt den Platz, ohne Schließen und Größe */
  seite?: boolean;
  /** Seite: neues Gespräch statt das zuletzt offene weiterzuführen */
  frisch?: boolean;
  /** Lernseite: einmalig eine Sprechblase neben dem Knopf (lib/start.ts hinweisOffen, id „tutor-knopf“) */
  knopfHinweis?: boolean;
  /** Spracheingabe an (ElevenLabs-Key da, Admin hat sie nicht ausgeschaltet): 🎙 im Eingabefeld, „Mündlich prüfen“ mit Stimme */
  stimme?: boolean;
  /** Etappe 3: was die Person darf und was Plus ist (Foto, Mündlich) – ohne Angabe ist alles frei */
  plus?: PlusAnzeige | null;
  /** Etappe 4 (lib/eltern.ts): KI gesperrt – erst „Bist du mindestens 14?“ beantworten bzw. die Eltern zustimmen lassen */
  kiSperre?: ElternAnzeige | null;
  /** Etappe 15 (Schalter baukasten_modi): Zähler als „heute noch X von Y“ (data-ki-zaehler), sonst wie bisher */
  kiZaehler?: boolean;
};

/** Beispiel-Fragen unter den Kacheln: Tipp füllt das Eingabefeld vor, man schreibt selbst weiter */
const BEISPIELE = [
  { text: "Erklär mir einfacher, was … ist", vorlage: "Erklär mir bitte einfacher, was " },
  { text: "Prüf meine Übersetzung", vorlage: "Prüf bitte meine Übersetzung: " },
  { text: "Wo im Video wird … erklärt?", vorlage: "Wo im Video wird erklärt, " },
];
const NICHT_WEITER = "Ich komm hier nicht weiter: ";

/** Kachel in der Begrüßung: Name ist nur der Titel (z. B. „Mündlich prüfen“), die Zeile darunter ist die Beschreibung */
function Kachel({ sym, titel, text, haupt = false, onClick, disabled, plus }: { sym: React.ReactNode; titel: string; text: string; haupt?: boolean; onClick: () => void; disabled: boolean; plus?: string | null }) {
  const id = useId();
  return (
    <button type="button" className={haupt ? "tutor-kachel haupt" : "tutor-kachel"} onClick={onClick} disabled={disabled} aria-labelledby={id + "t"} aria-describedby={id + "b"}>
      <span className="sym" aria-hidden="true">
        {sym}
      </span>
      <b id={id + "t"}>
        {titel}
        {plus && (
          <>
            {" "}
            <PlusAbzeichen titel={plus} still />
          </>
        )}
      </b>
      <span id={id + "b"}>
        {text}
        {plus && <span className="sr-only"> – {plus.startsWith("Startphase") ? `Plus, ${plus}` : "Plus"}</span>}
      </span>
    </button>
  );
}

const MAX_LAENGE = 2000;
/** Seitenchat: ab so vielen Nachrichten (Fragen + Antworten) „Auf der Tutor-Seite weitermachen?“ vorschlagen */
const GROSS_AB = 6;
const FOTO_MAX_PIXEL = 1568; // längere Seite; größer bringt der KI nichts, kostet nur mehr
const NUR_FOTO = "Schau dir bitte mein Foto an und hilf mir dabei.";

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
export default function Tutor({ bereichId, titel, uebrigStart, limit, eingerichtet, startChat = null, einwilligung, kiAnbieter, chatTage, seite = false, frisch = false, knopfHinweis = false, stimme: stimmeAn = false, plus = null, kiSperre = null, kiZaehler = false }: Props) {
  // Etappe 3: Foto und Mündlich (mit Stimme) sind Plus – gesperrt zeigt der Tutor „Das kann Plus“ statt der Funktion
  const fotoFrei = plus?.frei.tutor_foto ?? true;
  const muendlichFrei = plus?.frei.tutor_muendlich ?? true;
  const stimme = stimmeAn && muendlichFrei;
  const plusTitel = (f: Funktion) => (plus?.plus[f] ? plus.titel : null);
  const [sperre, setSperre] = useState<Funktion | null>(null);
  const router = useRouter();
  const allgemein = bereichId.startsWith("allgemein/");
  // Seitenchat außerhalb der Lernseiten (Fach-Übersicht, Übungen): allgemeiner Tutor, schwebend – mit „Groß öffnen“ zur Tutor-Seite
  const seitenchat = allgemein && !seite;
  const fachSlug = allgemein ? bereichId.split("/")[1] : bereichId.split("/")[0];
  const themaId = bereichId.split("/").slice(0, 2).join("/");
  const sitzungsSchluessel = `tutor-chat:${bereichId}`;
  const [offen, setOffen] = useState(seite);
  const [chatId, setChatId] = useState<number | null>(null);
  const [verlauf, setVerlauf] = useState<Nachricht[]>([]);
  const [eingabe, setEingabe] = useState("");
  const [foto, setFoto] = useState<Foto | null>(null);
  const [laeuft, setLaeuft] = useState(false);
  const [uebrig, setUebrig] = useState(uebrigStart);
  const [fehler, setFehler] = useState<string | null>(null);
  const [liste, setListe] = useState<ChatEintrag[] | null>(null);
  const [zugestimmt, setZugestimmt] = useState(einwilligung);
  // Seitenchat: Hinweis „Das wird größer …“ weggeklickt (gilt für dieses Gespräch)
  const [grossWeg, setGrossWeg] = useState<number | null>(null);
  // Etappe 4: Alter/Eltern-Zustimmung fehlt (kommt von der Seite oder als Antwort der API, z. B. auf Lernseiten)
  const [elternSperre, setElternSperre] = useState<ElternAnzeige | null>(kiSperre);
  const [alterBestaetigt, setAlterBestaetigt] = useState(false);
  const [stimmeZu, setStimmeZu] = useState(false);
  // „Was kann der Tutor?“ im laufenden Gespräch: Kacheln unten im Verlauf nochmal zeigen
  const [ueberblick, setUeberblick] = useState(false);
  // „Mündlich prüfen“: erst fragen, ob mit Stimme oder getippt; „Lieber tippen“ blendet die Stimm-Karte aus
  const [muendlichWahl, setMuendlichWahl] = useState(false);
  const [tippen, setTippen] = useState(false);
  // Einmalige Sprechblase neben dem Knopf (Lernseite)
  const blaseStart = knopfHinweis && eingerichtet && uebrigStart > 0;
  const [blase, setBlase] = useState(blaseStart);
  const blaseRef = useRef(blaseStart);
  // Schließen oder Tutor öffnen: gesehen, nicht mehr zeigen
  const blaseWeg = useCallback(() => {
    if (!blaseRef.current) return;
    blaseRef.current = false;
    setBlase(false);
    void hinweisGesehen("tutor-knopf").catch(() => {});
  }, []);
  // Größe des Fensters: normal (rechts unten), breit, Vollbild – wird im Browser gemerkt
  const [groesse, setGroesse] = useState<"normal" | "breit" | "voll">("normal");
  // Idee 3: die Figur in der Begrüßung denkt, solange getippt wird, und wird nach kurzer Pause wieder ruhig;
  // der Tutor-Knopf auf der Lernseite denkt bei Hover/Fokus
  const [tipptGerade, setTipptGerade] = useState(false);
  const tippZeit = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(tippZeit.current), []);
  const getippt = () => {
    setTipptGerade(true);
    clearTimeout(tippZeit.current);
    tippZeit.current = setTimeout(() => setTipptGerade(false), 1200);
  };
  const [knopfDenkt, setKnopfDenkt] = useState(false);
  // Idee 9: was der Tutor gerade tut, solange noch kein Text da ist (nur Tätigkeiten, die wirklich passieren)
  const wow = useWow();
  const fotoDabei = verlauf.at(-2)?.mitFoto ?? false;
  const wartenSchritte = [
    fotoDabei ? "Schau mir dein Foto an" : "Lese deine Frage",
    allgemein ? `Schau in ${titel} nach` : `Schau in „${titel}“ nach`,
    "Formuliere die Antwort",
  ];
  useEffect(() => {
    try {
      const g = localStorage.getItem("tutor-groesse");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- gespeicherte Wahl erst im Browser bekannt
      if (g === "breit" || g === "voll") setGroesse(g);
    } catch {}
  }, []);
  const groesseWechseln = () => {
    const neu = groesse === "normal" ? "breit" : groesse === "breit" ? "voll" : "normal";
    setGroesse(neu);
    try {
      localStorage.setItem("tutor-groesse", neu);
    } catch {}
  };
  // Frage, die vor der Zustimmung kam (z. B. „Erklär mir den Fehler“ aus dem Probetest) – wird danach gestellt
  const ausstehendRef = useRef<string | null>(null);
  // fürs Abschicken der Startseiten-Frage aus einem früheren Effekt heraus
  const fragenRef = useRef<((text?: string) => Promise<void>) | null>(null);
  const verlaufRef = useRef<HTMLDivElement>(null);
  const eingabeRef = useRef<HTMLTextAreaElement>(null);
  const dateiRef = useRef<HTMLInputElement>(null);
  const abbruchRef = useRef<AbortController | null>(null);
  // Klick auf einen Link in einer Antwort: dann die Adresse nicht mehr umschreiben (das würde die Navigation abbrechen)
  const verlassenRef = useRef(false);
  const geladenRef = useRef(false);
  // aktuelle Werte für den postMessage-Empfänger
  const zustandRef = useRef({ verlauf, chatId, laeuft, uebrig, zugestimmt });
  useEffect(() => {
    zustandRef.current = { verlauf, chatId, laeuft, uebrig, zugestimmt };
  });
  // Aktives Feedback (lib/umfragen.ts): 👍/👎 unter fertigen Antworten – nur, wenn die Stelle „tutor“ für die Person an ist.
  // Einmal nachfragen, sobald es die erste fertige Antwort gibt (nicht schon beim Laden jeder Lernseite).
  const [daumen, setDaumen] = useState<{ an: boolean; freitext: boolean } | null>(null);
  const daumenGefragtRef = useRef(false);
  const fertigeAntwortDa = !laeuft && verlauf.some((n) => n.rolle === "assistant" && n.text);
  useEffect(() => {
    if (!fertigeAntwortDa || daumenGefragtRef.current) return;
    daumenGefragtRef.current = true;
    void umfragePost({ aktion: "info", stelle: "tutor" }).then((d) => setDaumen({ an: d?.an === true, freitext: d?.freitext === true }));
  }, [fertigeAntwortDa]);
  const daumenFach = bereichId.startsWith("allgemein/") ? (bereichId.split("/")[1] === "alle" ? undefined : bereichId.split("/")[1]) : bereichId.split("/")[0];
  // 🎙 im Eingabefeld: abgeschriebener Text kommt ins Feld (zum Nachbessern), abgeschickt wird wie getippt
  const sprache = useAufnahme((t) => {
    setEingabe((alt) => (alt.trim() ? `${alt.trimEnd()} ${t}` : t).slice(0, MAX_LAENGE));
    requestAnimationFrame(() => {
      const feld = eingabeRef.current;
      if (!feld) return;
      feld.focus();
      feld.setSelectionRange(feld.value.length, feld.value.length);
    });
  });

  const chatLaden = useCallback(
    async (id: number) => {
      const c = await chatOeffnen(id).catch(() => null);
      if (!c) return false;
      setChatId(c.id);
      setVerlauf(c.nachrichten);
      setListe(null);
      setFehler(null);
      setTippen(false);
      setMuendlichWahl(false);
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
    blaseWeg();
    // Antworten kommen als Markdown mit Formeln: das Programm dafür jetzt schon holen
    mdVorladen();
    if (geladenRef.current) return;
    geladenRef.current = true;
    let id = startChat;
    if (!id && !frisch) {
      try {
        id = Number(sessionStorage.getItem(sitzungsSchluessel)) || null;
      } catch {}
    }
    if (id) await chatLaden(id);
  }, [startChat, frisch, sitzungsSchluessel, chatLaden, blaseWeg]);

  // Von der Seite „Meine Tutor-Chats“ kommend: gleich öffnen
  useEffect(() => {
    if (!startChat && !seite) return;
    const t = setTimeout(() => void oeffnen(), 0);
    return () => clearTimeout(t);
  }, [startChat, seite, oeffnen]);

  useEffect(() => {
    if (!seite || startChat === zustandRef.current.chatId) return;
    // „Neues Gespräch“ (kein Gespräch in der Adresse) oder ein anderes aus der Liste
    const t = setTimeout(() => {
      if (startChat) void chatLaden(startChat);
      else if (!zustandRef.current.laeuft) {
        setVerlauf([]);
        setChatId(null);
        setFehler(null);
      }
    }, 0);
    return () => clearTimeout(t);
  }, [seite, startChat, chatLaden]);

  const anzahlRef = useRef(0);
  useEffect(() => {
    const v = verlaufRef.current;
    if (!v) return;
    // leeres Gespräch: oben bleiben, damit Begrüßung und erste Kacheln sichtbar sind (nicht ans Ende springen)
    const leer = verlauf.length === 0 && !liste;
    // Neue Nachricht (oder Gespräch geladen): ans Ende. Läuft nur die Antwort weiter, nur mitscrollen, wenn man schon unten ist –
    // sonst kann man während der Antwort nicht hoch- und wieder runterscrollen.
    const neu = verlauf.length !== anzahlRef.current;
    anzahlRef.current = verlauf.length;
    if (getComputedStyle(v).overflowY !== "visible") {
      if (leer) v.scrollTo({ top: 0 });
      else if (neu || v.scrollHeight - v.scrollTop - v.clientHeight < 160) v.scrollTo({ top: v.scrollHeight });
      return;
    }
    // Tutor-Seite am Handy: die Seite selbst scrollt, das Fragefeld steht unten (globals.css) – Ende des Verlaufs darüber zeigen
    if (leer) return;
    const feld = v.nextElementSibling instanceof HTMLElement ? v.nextElementSibling.offsetHeight : 0;
    const unten = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--unten-hoehe")) || 0;
    const abstand = v.getBoundingClientRect().bottom - (window.innerHeight - unten - feld);
    if (abstand > 0 && (neu || abstand < 160)) window.scrollTo({ top: window.scrollY + abstand });
  }, [verlauf, offen, liste, ueberblick]);

  useEffect(() => {
    if (offen) eingabeRef.current?.focus();
  }, [offen]);

  useEffect(() => () => abbruchRef.current?.abort(), []);

  // Frage von der Startseite: einmal abschicken (ohne Zustimmung wartet sie, bis zugestimmt ist)
  useEffect(() => {
    if (!seite) return;
    let frage: string | null = null;
    try {
      frage = sessionStorage.getItem(START_FRAGE);
      sessionStorage.removeItem(START_FRAGE);
    } catch {}
    if (!frage) return;
    const t = setTimeout(() => void fragenRef.current?.(frage), 50);
    return () => clearTimeout(t);
  }, [seite]);

  const fragen = useCallback(
    /** wieGetippt: Text aus der Spracheingabe – geht etwas schief, landet er im Eingabefeld (nicht verloren) */
    async (text?: string, wieGetippt = false) => {
      const { verlauf: v, chatId: id, laeuft: l, uebrig: u, zugestimmt: ok } = zustandRef.current;
      const frage = (text ?? eingabe).trim() || (foto && text === undefined ? NUR_FOTO : "");
      if (!ok) {
        // Erst zustimmen; eine Frage von der Lernseite merken wir uns so lange
        if (text !== undefined && frage) ausstehendRef.current = frage;
        return;
      }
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
      setUeberblick(false);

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
          // Plus-Funktion gesperrt: Karte „Das kann Plus“ statt einer Fehlermeldung
          if (daten.plus === "tutor_foto" || daten.plus === "tutor_muendlich") setSperre(daten.plus);
          else if (daten.kiSperre && daten.eltern) setElternSperre(daten.eltern);
          else setFehler(daten.fehler ?? "Das hat leider nicht geklappt.");
          setVerlauf(v);
          if (text === undefined) {
            setEingabe(frage === NUR_FOTO ? "" : frage);
            setFoto(mitFoto);
          } else if (wieGetippt) setEingabe(frage);
          return;
        }

        const rest = antwort.headers.get("X-Fragen-Uebrig");
        if (rest !== null) setUebrig(Number(rest));
        const neueId = Number(antwort.headers.get("X-Chat-Id"));
        const neuesGespraechAngelegt = seite && neueId && neueId !== id;
        if (neueId) {
          setChatId(neueId);
          try {
            sessionStorage.setItem(sitzungsSchluessel, String(neueId));
          } catch {}
        }

        // eine JSON-Zeile je Ereignis: Text, „Schaut … nach“ / „✓ Hat … nachgeschaut“, Karte (lib/tutor-teile.ts)
        const leser = antwort.body.getReader();
        const decoder = new TextDecoder();
        let rest2 = "";
        let teile: Teil[] = [];
        const zeilenLesen = (alles: boolean) => {
          const zeilen = rest2.split("\n");
          rest2 = alles ? "" : (zeilen.pop() ?? "");
          for (const z of zeilen) {
            if (!z.trim()) continue;
            try {
              teile = teilAnhaengen(teile, JSON.parse(z) as Ereignis);
            } catch {}
          }
        };
        while (true) {
          const { done, value } = await leser.read();
          if (done) break;
          rest2 += decoder.decode(value, { stream: true });
          zeilenLesen(false);
          setVerlauf([...neuerVerlauf, { rolle: "assistant", text: textAus(teile), teile }]);
        }
        rest2 += decoder.decode();
        zeilenLesen(true);
        setVerlauf([...neuerVerlauf, teile.length ? { rolle: "assistant", text: textAus(teile), teile } : { rolle: "assistant", text: "(Keine Antwort erhalten.)" }]);
        // Tutor-Seite: erst wenn die Antwort fertig ist, das neue Gespräch in Adresse und Liste links zeigen
        if (neuesGespraechAngelegt) {
          zustandRef.current = { ...zustandRef.current, chatId: neueId };
          if (!verlassenRef.current) {
            window.history.replaceState(null, "", `/tutor?chat=${neueId}`);
            router.refresh();
          }
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") setFehler("Keine Verbindung zum Server.");
        if (wieGetippt && text) setEingabe(text);
        setVerlauf((x) => (x.at(-1)?.rolle === "assistant" && !x.at(-1)?.text ? x.slice(0, -1) : x));
      } finally {
        setLaeuft(false);
        abbruchRef.current = null;
      }
    },
    [bereichId, eingabe, foto, sitzungsSchluessel, seite, router],
  );
  useEffect(() => {
    fragenRef.current = fragen;
  }, [fragen]);

  // Fragen aus der Seite im Rahmen (z. B. Probetest: „Erklär mir den Fehler“)
  useEffect(() => {
    function empfangen(e: MessageEvent) {
      if (e.origin !== window.location.origin) return;
      const rahmen = document.querySelector<HTMLIFrameElement>("iframe.thema-rahmen");
      if (!rahmen || e.source !== rahmen.contentWindow) return;
      const d = e.data as { typ?: string; text?: unknown };
      // Karte „Frag den Tutor“ auf der Lernseite: nur öffnen, nichts fragen
      if (d?.typ === "prepped-tutor-oeffnen") return void oeffnen();
      if (d?.typ !== "ace-it-tutor" || typeof d.text !== "string" || !d.text.trim()) return;
      void oeffnen().then(() => fragen(d.text!.toString().slice(0, MAX_LAENGE)));
    }
    // dieselbe Karte auf Seiten aus dem Baukasten (ohne iframe)
    const direkt = () => void oeffnen();
    // Seitenchat: Frage von einem Knopf der Seite (z. B. „Erklär's mir“ auf /uebungen) – lib/tutor-start.ts anSeitenchat.
    // Nur übernehmen, wenn das Fach passt (allgemein/alle passt immer) und gerade keine Antwort läuft; sonst bleibt der Knopf
    // beim bisherigen Weg (große Tutor-Seite).
    const seitenFrage = (e: Event) => {
      const d = (e as CustomEvent<SeitenchatFrage>).detail;
      if (seite || !d || d.angenommen || typeof d.text !== "string" || !d.text.trim()) return;
      if (d.fach && fachSlug !== "alle" && d.fach !== fachSlug) return;
      if (zustandRef.current.laeuft || document.querySelector("[data-tutor-pause]")) return;
      d.angenommen = true;
      const text = d.text.slice(0, MAX_LAENGE);
      void oeffnen().then(() => {
        if (d.neu) {
          // als neues Gespräch (wie /tutor?neu=1): das offene Gespräch bleibt gespeichert, nur nicht mehr angezeigt
          setVerlauf([]);
          setChatId(null);
          setFehler(null);
          setListe(null);
          setUeberblick(false);
          setTippen(false);
          setMuendlichWahl(false);
          try {
            sessionStorage.removeItem(sitzungsSchluessel);
          } catch {}
          zustandRef.current = { ...zustandRef.current, verlauf: [], chatId: null };
        }
        return fragenRef.current?.(text);
      });
    };
    window.addEventListener("message", empfangen);
    window.addEventListener("prepped-tutor-oeffnen", direkt);
    window.addEventListener(SEITENCHAT_FRAGE, seitenFrage);
    return () => {
      window.removeEventListener("message", empfangen);
      window.removeEventListener("prepped-tutor-oeffnen", direkt);
      window.removeEventListener(SEITENCHAT_FRAGE, seitenFrage);
    };
  }, [oeffnen, fragen, seite, fachSlug, sitzungsSchluessel]);

  function neuesGespraech() {
    abbruchRef.current?.abort();
    if (seite) window.history.replaceState(null, "", `/${bereichId === "allgemein/alle" ? "" : `?fach=${bereichId.split("/")[1]}`}`);
    setVerlauf([]);
    setChatId(null);
    setFehler(null);
    setListe(null);
    setUeberblick(false);
    setTippen(false);
    setMuendlichWahl(false);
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

  if (!offen) {
    return (
      <>
        {blase && (
          <div className="tutor-knopf-blase" role="note">
            <button type="button" className="tutor-knopf-blase-zu" onClick={blaseWeg} aria-label="Hinweis schließen">
              ✕
            </button>
            <b>Hängst du irgendwo?</b>
            Ich kenne diese Seite und geb dir Tipps oder stell dir Fragen dazu.
          </div>
        )}
        <button
          type="button"
          className={`knopf tutor-knopf${seitenchat ? " seitenchat" : ""}`}
          onClick={oeffnen}
          aria-haspopup="dialog"
          onPointerEnter={() => setKnopfDenkt(true)}
          onPointerLeave={() => setKnopfDenkt(false)}
          onFocus={() => setKnopfDenkt(true)}
          onBlur={() => setKnopfDenkt(false)}
        >
          <Ikon name="tutor" groesse={18} className="ohne-wow" />
          <Kaestchen zustand={knopfDenkt ? "denkt" : "ruhig"} groesse={26} className="nur-wow" /> <span className="ausblenden-mobil">Frag den </span>Tutor
        </button>
      </>
    );
  }

  const kannFragen = eingerichtet && uebrig > 0 && zugestimmt && !elternSperre;

  /** Text ins Eingabefeld schreiben (nicht abschicken), Cursor ans Ende */
  function vorbefuellen(text: string) {
    setEingabe(text);
    setUeberblick(false);
    requestAnimationFrame(() => {
      const feld = eingabeRef.current;
      if (!feld) return;
      feld.focus();
      feld.setSelectionRange(text.length, text.length);
    });
  }

  /** Was der Tutor kann – als Kacheln (Begrüßung und „Was kann der Tutor?“). Nur echte Funktionen. */
  const kacheln = (
    <div className="tutor-start">
      <div className="tutor-kacheln tutor-schnell">
        {allgemein ? (
          <Kachel haupt sym={<Ikon name="kalender" />} titel="Was kommt als Nächstes?" text="Deine nächste Prüfung und wo du anfängst" onClick={() => fragen(ERKLAER_PLAN)} disabled={laeuft} />
        ) : (
          <Kachel haupt sym={<Ikon name="tutor" />} titel="Erklär's mir" text="Du erklärst, Mia fragt nach" onClick={() => fragen(erklaerStart(titel))} disabled={laeuft} />
        )}
        <Kachel sym={<Ikon name="ziel" />} titel="Übungsfragen" text="5 Fragen, leicht bis schwer" onClick={() => fragen(allgemein ? UEBUNGSFRAGEN_ALLGEMEIN : UEBUNGSFRAGEN)} disabled={laeuft} />
        <Kachel
          sym={<Ikon name="mikrofon" />}
          titel="Mündlich prüfen"
          text="Eine Frage nach der anderen, wie bei der Prüfung"
          plus={plusTitel("tutor_muendlich")}
          onClick={() => {
            if (!muendlichFrei) return setSperre("tutor_muendlich");
            // mit Stimme nur, wenn der Browser aufnehmen kann – sonst gleich wie bisher getippt
            if (stimme && !mikroGrund()) setMuendlichWahl(true);
            else void fragen(allgemein ? MUENDLICH_ALLGEMEIN : MUENDLICH);
          }}
          disabled={laeuft}
        />
        <Kachel
          sym={<Ikon name="kamera" />}
          titel="Foto schicken"
          text="Heft fotografieren, ich schau es mir an"
          plus={plusTitel("tutor_foto")}
          onClick={() => {
            if (!fotoFrei) return setSperre("tutor_foto");
            setUeberblick(false);
            dateiRef.current?.click();
          }}
          disabled={laeuft}
        />
        <Kachel sym={<Ikon name="licht" />} titel="Ich komm nicht weiter" text="Tipps statt fertiger Lösung" onClick={() => vorbefuellen(NICHT_WEITER)} disabled={laeuft} />
      </div>
      <div className="tutor-beispiele">
        <span className="leise klein">Oder frag einfach, zum Beispiel</span>
        <div>
          {BEISPIELE.map((b) => (
            <button key={b.text} type="button" className="tutor-beispiel" onClick={() => vorbefuellen(b.vorlage)} disabled={laeuft}>
              {b.text}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  /** „Mündlich prüfen“ gewählt: mit Stimme oder tippen? */
  const muendlichFrage = (
    <div className="tutor-ueberblick ts-wahl" role="group" aria-label="Mündlich prüfen">
      <div className="tutor-ueberblick-kopf">
        <b>Mündlich prüfen: Wie willst du antworten?</b>
        <button type="button" className="rund" onClick={() => setMuendlichWahl(false)} aria-label="Zurück">
          ✕
        </button>
      </div>
      <p className="leise klein" style={{ margin: 0 }}>
        Mit Stimme liest dir der Tutor jede Frage vor und du antwortest ins Mikrofon. Deine Aufnahme wird zum Abschreiben an ElevenLabs geschickt und nicht
        gespeichert. Jede Antwort zählt als 1 Frage.
      </p>
      <div className="reihe" style={{ gap: 8 }}>
        <button
          type="button"
          className="knopf"
          disabled={laeuft}
          onClick={() => {
            vorlesenFreischalten();
            setMuendlichWahl(false);
            setTippen(false);
            void fragen(allgemein ? MUENDLICH_STIMME_ALLGEMEIN : MUENDLICH_STIMME);
          }}
        >
          <Ikon name="mikrofon" groesse={16} /> Mit Stimme
        </button>
        <button
          type="button"
          className="knopf geist"
          disabled={laeuft}
          onClick={() => {
            setMuendlichWahl(false);
            void fragen(allgemein ? MUENDLICH_ALLGEMEIN : MUENDLICH);
          }}
        >
          ⌨️ Lieber tippen
        </button>
      </div>
    </div>
  );

  // „Mündlich prüfen“ mit Stimme läuft: Frage am Ende der letzten Antwort groß zeigen und vorlesen
  const userTexte = verlauf.filter((n) => n.rolle === "user").map((n) => n.text);
  const stimmGespraech = stimme && userTexte.some((t) => t === MUENDLICH_STIMME || t === MUENDLICH_STIMME_ALLGEMEIN);
  const stimmStand = stimme && !tippen && !laeuft ? muendlichStimmeStand(userTexte) : null;
  const letzteAntwort = verlauf.at(-1);
  const stimmFrage = stimmStand && letzteAntwort?.rolle === "assistant" ? frageAmEnde(letzteAntwort.text) : null;

  // Seitenchat: „Groß öffnen“ führt das Gespräch auf der Tutor-Seite weiter (oder beginnt dort ein neues zum Fach)
  const grossHref = chatId ? `/tutor?chat=${chatId}` : `/tutor?neu=1${fachSlug !== "alle" ? `&fach=${fachSlug}` : ""}`;
  // … und wenn es größer wird, schlägt der Seitenchat das selbst vor (nie automatisch): langes Gespräch, große Karten
  // (Übungsset, Zeichnung, typische Fehler), „Mündlich prüfen“ oder Foto – das geht auf der Tutor-Seite bequemer
  const grossGrund: string | null =
    !seitenchat || laeuft || !chatId || grossWeg === chatId || liste
      ? null
      : verlauf.some((n) => n.teile?.some((t) => t.typ === "karte" && (t.karte.art === "set" || t.karte.art === "zeichnung" || t.karte.art === "fehler")))
        ? "Für Übungen und Karten ist dort mehr Platz."
        : userTexte.some((t) => t === MUENDLICH || t === MUENDLICH_ALLGEMEIN || t === MUENDLICH_STIMME || t === MUENDLICH_STIMME_ALLGEMEIN)
          ? "Mündlich prüfen geht dort bequemer."
          : verlauf.some((n) => n.mitFoto)
            ? "Fotos und Rechnungen siehst du dort größer."
            : verlauf.length >= GROSS_AB
              ? "Dort hast du mehr Platz und alle Gespräche im Blick."
              : null;

  async function zustimmen() {
    setStimmeZu(true);
    try {
      await kiEinwilligen();
      zustandRef.current = { ...zustandRef.current, zugestimmt: true };
      setZugestimmt(true);
      const offen = ausstehendRef.current;
      ausstehendRef.current = null;
      if (offen) void fragen(offen);
    } catch {
      setFehler("Das hat nicht geklappt. Bitte versuch es nochmal.");
    } finally {
      setStimmeZu(false);
    }
  }

  return (
    <section className={`tutor-fenster ${seite ? "seite" : seitenchat ? "normal seitenchat" : groesse}`} role={seite ? "region" : "dialog"} aria-label="KI-Tutor">
      <div className="tutor-kopf">
        <div style={{ flex: 1, minWidth: 0, display: "grid" }}>
          <b>KI-Tutor</b>
          <span className="leise" style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {allgemein ? (titel.startsWith("deinem Stoff in ") ? titel.slice("deinem Stoff in ".length) : "Alle Fächer") : titel}
          </span>
        </div>
        {!seite && (
          <button type="button" className="rund" onClick={listeZeigen} aria-label="Frühere Gespräche" title="Frühere Gespräche" aria-pressed={Boolean(liste)}>
            <Ikon name="uhr" groesse={18} />
          </button>
        )}
        {kannFragen && verlauf.length > 0 && !liste && (
          <button
            type="button"
            className="knopf geist klein tutor-kann"
            onClick={() => setUeberblick((u) => !u)}
            aria-pressed={ueberblick}
            aria-label="Was kann der Tutor?"
            title="Was kann der Tutor?"
          >
            <Ikon name="funken" groesse={16} />
            <span className="tutor-kann-text">Was kann der Tutor?</span>
          </button>
        )}
        {(verlauf.length > 0 || chatId) && (
          <button type="button" className="knopf geist klein" onClick={neuesGespraech}>
            Neu
          </button>
        )}
        {seitenchat && (
          <Link
            href={grossHref}
            className="knopf geist klein tutor-gross"
            data-test="tutor-gross"
            aria-disabled={laeuft || undefined}
            onClick={(e) => {
              // nicht mitten in einer Antwort wegspringen (das würde sie abbrechen)
              if (zustandRef.current.laeuft) e.preventDefault();
            }}
            title="Auf der Tutor-Seite weitermachen – mehr Platz, alle Gespräche"
          >
            <span aria-hidden="true">⤢</span> Groß öffnen
          </Link>
        )}
        {!seite && !seitenchat && (
        <button
          type="button"
          className="rund ausblenden-mobil"
          onClick={groesseWechseln}
          aria-label={groesse === "normal" ? "Breiter" : groesse === "breit" ? "Vollbild" : "Klein"}
          title={groesse === "normal" ? "Breiter" : groesse === "breit" ? "Vollbild" : "Wieder klein"}
        >
          {groesse === "voll" ? "⤡" : "⤢"}
        </button>
        )}
        {!seite && (
          <button type="button" className="rund" onClick={() => setOffen(false)} aria-label="Tutor schließen">
            ✕
          </button>
        )}
      </div>

      <div
        className="tutor-verlauf"
        ref={verlaufRef}
        aria-live="polite"
        onClickCapture={(e) => {
          if ((e.target as HTMLElement).closest('a[href^="/"]')) verlassenRef.current = true;
        }}
      >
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
              <b>Du schreibst mit einer KI, nicht mit einem Menschen.</b> Sie kann Fehler machen. Bitte keine persönlichen Daten eingeben
              (Name, Adresse, Telefonnummer …), auch nicht auf Fotos. Das Gespräch wird für dich gespeichert (nur du siehst es) und nach{" "}
              {chatTage} Tagen ohne neue Nachricht gelöscht.
            </div>
            {verlauf.length === 0 && (
              <div className="tutor-gruss">
                <Kaestchen zustand={tipptGerade ? "denkt" : "ruhig"} groesse={80} className="nur-wow" />
                <h3>Hallo! Womit fangen wir an?</h3>
                <p className="leise">
                  {allgemein ? (
                    <>Frag mich zu {titel} – ich kenne den Stoff deiner Kurse und deine nächsten Prüfungen.</>
                  ) : (
                    <>Ich helfe dir bei „{titel}“: Frag, was du nicht verstehst, schick ein Foto von deiner Rechnung oder lass dich abfragen.</>
                  )}
                </p>
              </div>
            )}
            {verlauf.length === 0 && kannFragen && (muendlichWahl ? muendlichFrage : kacheln)}
            {verlauf.map((n, i) => (
              <Fragment key={i}>
              {// Stimm-Karte zeigt die Frage: steht in der Antwort sonst nichts, keine leere Sprechblase
              stimmFrage && i === verlauf.length - 1 && !stimmFrage.vorher.trim() && !n.teile?.some((t) => t.typ !== "text") ? null : n.rolle === "assistant" && n.teile?.some((t) => t.typ !== "text") ? (
                <AntwortMitTeilen
                  key={i}
                  text={n.text}
                  teile={n.teile}
                  letzte={i === verlauf.length - 1}
                  laeuft={laeuft}
                  suchen={(begriff) => fragen(WEBSUCHE_FRAGE + begriff)}
                  chatId={chatId}
                  aktiv={!(laeuft && i === verlauf.length - 1)}
                  wow={wow}
                  karteGeaendert={(k) =>
                    setVerlauf((alt) =>
                      alt.map((m, j) => (j === i && m.teile ? { ...m, teile: m.teile.map((t) => (t.typ === "karte" && t.karte.art === "abhaken" && t.karte.id === k.id ? { ...t, karte: k } : t)) } : m)),
                    )
                  }
                />
              ) : wow && n.rolle === "assistant" && !n.text && laeuft && i === verlauf.length - 1 ? (
                <WartenShow key={i} titel="Der Tutor arbeitet" schritte={wartenSchritte} kompakt />
              ) : (
              <div key={i} className={`blase ${n.rolle}`}>
                {n.vorschau && (
                  // eslint-disable-next-line @next/next/no-img-element -- lokale Vorschau (data:-URL), nichts zu optimieren
                  <img src={n.vorschau} alt="Dein Foto" className="tutor-foto" />
                )}
                {n.mitFoto && !n.vorschau && <span className="leise klein">mit Foto (nicht gespeichert)</span>}
                {n.rolle === "assistant" && n.text ? (
                  <>
                    <AntwortMitQuellen
                      text={stimmFrage && i === verlauf.length - 1 ? stimmFrage.vorher : n.text}
                      letzte={i === verlauf.length - 1}
                      laeuft={laeuft}
                      suchen={(begriff) => fragen(WEBSUCHE_FRAGE + begriff)}
                    />
                    {stimmGespraech && !(laeuft && i === verlauf.length - 1) && (
                      <div className="ts-unter">
                        <Anhoeren text={stimmFrage && i === verlauf.length - 1 ? stimmFrage.vorher : n.text} />
                      </div>
                    )}
                  </>
                ) : (
                  n.text || (laeuft && i === verlauf.length - 1 ? "denkt nach …" : "")
                )}
              </div>
              )}
              {/* Aktives Feedback: Daumen nur unter fertigen Antworten (nicht während sie läuft, nicht unter Fragen) */}
              {daumen?.an && chatId && n.rolle === "assistant" && n.text && n.text !== "(Keine Antwort erhalten.)" && !(laeuft && i === verlauf.length - 1) && (
                <TutorDaumen key={`${chatId}:${i}`} bezug={`${chatId}:${i}`} fach={daumenFach} freitext={daumen.freitext} />
              )}
              </Fragment>
            ))}
            {stimmFrage && stimmStand && kannFragen && (
              <StimmKarte
                frage={stimmFrage.frage}
                nummer={stimmStand.frage}
                von={MUENDLICH_FRAGEN}
                gesperrt={laeuft}
                antworten={(t) => void fragen(t, true)}
                tippen={() => {
                  setTippen(true);
                  requestAnimationFrame(() => eingabeRef.current?.focus());
                }}
              />
            )}
            {ueberblick && kannFragen && verlauf.length > 0 && muendlichWahl && muendlichFrage}
            {ueberblick && kannFragen && verlauf.length > 0 && !muendlichWahl && (
              <div className="tutor-ueberblick" role="group" aria-label="Was kann der Tutor?">
                <div className="tutor-ueberblick-kopf">
                  <b>Was kann der Tutor?</b>
                  <button type="button" className="rund" onClick={() => setUeberblick(false)} aria-label="Übersicht schließen">
                    ✕
                  </button>
                </div>
                {kacheln}
              </div>
            )}
            {fehler && (
              <p className="meldung fehler blase system" role="alert">
                {fehler}
              </p>
            )}
            {grossGrund && (
              <div className="tutor-gross-hinweis" role="note" data-test="tutor-gross-hinweis">
                <span className="klein">
                  <b>Das wird größer – auf der Tutor-Seite weitermachen?</b> {grossGrund}
                </span>
                <span className="reihe" style={{ gap: 6 }}>
                  <Link href={grossHref} className="knopf klein">
                    Auf der Tutor-Seite weiter
                  </Link>
                  <button type="button" className="knopf geist klein" onClick={() => setGrossWeg(chatId)}>
                    Hier bleiben
                  </button>
                </span>
              </div>
            )}
            {/* „Erklär's mir“ läuft: jederzeit beenden und Rückmeldung holen */}
            {!laeuft && kannFragen && verlauf.length > 2 && erklaerLaeuft(verlauf.filter((n) => n.rolle === "user").map((n) => n.text)) && (
              <div className="tutor-erklaer-ende">
                <span className="leise klein">Du erklärst gerade Mia. Wenn du fertig bist:</span>
                <button type="button" className="knopf klein" onClick={() => fragen(ERKLAER_ENDE)}>
                  <Ikon name="haken" groesse={16} /> Fertig – wie war ich?
                </button>
              </div>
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
        ) : elternSperre ? (
          <div className="tutor-einwilligung tutor-ki-sperre">
            <b>Kurz noch, bevor du loslegst</b>
            <ElternBereich start={elternSperre} imTutor frei={() => setElternSperre(null)} />
          </div>
        ) : !zugestimmt ? (
          <div className="tutor-einwilligung">
            <b>Bevor du loslegst</b>
            <p className="klein">
              Deine Fragen, der Gesprächsverlauf, mitgeschickte Fotos, deine Antworten bei Übungen „In eigenen Worten“ und {allgemein ? "passende Ausschnitte aus deinem Lernstoff" : "der Text dieser Lernseite"} gehen an <b>{kiAnbieter}</b>, damit die KI
              antworten kann. Fragst du nach deinen Abgaben, Fehlern oder Prüfungen, schaut der Tutor dort nach und schickt auch diesen Stand mit
              (z. B. abgehakte Beispiele, Einträge aus dem Fehlerheft). Dein Name wird nicht mitgeschickt.
              {stimme
                ? " Sprichst du mit 🎙, geht deine Aufnahme zum Abschreiben an ElevenLabs Inc. (USA); Prepped speichert die Aufnahme nicht, nur den abgeschriebenen Text im Gespräch."
                : ""}
              {kiAnbieter.includes("USA")
                ? " Die Daten werden in den USA verarbeitet, wo der Datenschutz nicht so streng ist wie in der EU (abgesichert mit EU-Standardvertragsklauseln). Laut Anbieter werden sie nicht zum Trainieren verwendet und nach spätestens 30 Tagen gelöscht."
                : ""}{" "}
              Du kannst die Zustimmung jederzeit unter „Mein Konto“ widerrufen.{" "}
              <a href="/datenschutz" target="_blank" rel="noopener">
                Mehr in der Datenschutzerklärung
              </a>
            </p>
            <label className="haken klein">
              <input type="checkbox" checked={alterBestaetigt} onChange={(e) => setAlterBestaetigt(e.target.checked)} />
              Ich bin mindestens 14 Jahre alt, oder meine Eltern sind einverstanden.
            </label>
            <button type="button" className="knopf" disabled={!alterBestaetigt || stimmeZu} onClick={zustimmen}>
              {stimmeZu ? "…" : "Einverstanden, Tutor nutzen"}
            </button>
          </div>
        ) : uebrig <= 0 ? (
          <p className="meldung fehler">Du hast heute alle {limit} Fragen verbraucht. Morgen geht es weiter!</p>
        ) : (
          <>
            {/* Etappe 3: gesperrte Plus-Funktion (Foto, Mündlich) – statt einer Fehlermeldung „Das kann Plus“ */}
            {sperre && <PlusKarte funktion={sperre} titel={plus?.titel} schliessen={() => setSperre(null)} />}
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
            <AufnahmeLeiste a={sprache} />
            {sprache.fehler && (
              <p className="meldung fehler klein ts-fehler" role="alert">
                {sprache.fehler}
                <button type="button" className="rund" onClick={sprache.fehlerWeg} aria-label="Hinweis schließen">
                  ✕
                </button>
              </p>
            )}
            <textarea
              // während der Aufnahme die Leiste statt des Felds; bei „Mündlich prüfen“ mit Stimme antwortet man in der Karte („Lieber tippen“ holt das Feld zurück)
              hidden={sprache.zustand !== "aus" || Boolean(stimmFrage && stimmStand && kannFragen)}
              ref={eingabeRef}
              className="eingabe"
              value={eingabe}
              onChange={(e) => {
                setEingabe(e.target.value.slice(0, MAX_LAENGE));
                getippt();
              }}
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
            {/* Schalter „mitdenken“: so sieht die getippte Mathe aus */}
            {sprache.zustand === "aus" && !(stimmFrage && stimmStand && kannFragen) && <FormelVorschau text={eingabe} />}
            <div className="tutor-fuss">
              {kiZaehler ? (
                <span className="ki-zaehler" data-ki-zaehler={uebrig} title="KI-Fragen heute (Tutor und KI im Baukasten zusammen)">
                  heute noch {uebrig} von {limit} Fragen
                </span>
              ) : (
                <span>
                  Noch {uebrig} von {limit} Fragen heute
                </span>
              )}
              <span className="reihe" style={{ gap: 6, flexWrap: "nowrap" }}>
                <input ref={dateiRef} type="file" accept="image/*" hidden onChange={fotoGewaehlt} />
                {stimme && !(stimmFrage && stimmStand) && (
                  <button
                    type="button"
                    className={`rund ts-mic-klein${sprache.zustand === "nimmt" ? " an" : ""}`}
                    onClick={() => (sprache.zustand === "nimmt" ? sprache.fertig() : void sprache.starten())}
                    aria-label={sprache.zustand === "nimmt" ? "Aufnahme beenden" : "Frage einsprechen"}
                    title="Frage einsprechen (höchstens 90 Sekunden)"
                    disabled={laeuft || sprache.zustand === "schreibt" || sprache.zustand === "startet"}
                  >
                    <Ikon name="mikrofon" groesse={18} />
                  </button>
                )}
                <button
                  type="button"
                  className="rund"
                  onClick={() => (fotoFrei ? dateiRef.current?.click() : setSperre("tutor_foto"))}
                  aria-label="Foto anhängen"
                  title={fotoFrei ? "Foto vom Heft anhängen" : "Foto vom Heft anhängen – Plus"}
                  disabled={laeuft}
                >
                  <Ikon name="kamera" groesse={18} />
                </button>
                <button type="submit" className="knopf klein" disabled={laeuft || sprache.zustand !== "aus" || (!eingabe.trim() && !foto)}>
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

/**
 * Antwort des Tutors: Text, darunter die Quellen einer Websuche (vom Server angehängt) und – bei der letzten Antwort –
 * das Angebot „🔎 Im Internet suchen“, wenn die KI meint, dass es dazu nichts im Stoff gibt.
 */
export function AntwortMitQuellen({ text, letzte, laeuft, suchen }: { text: string; letzte: boolean; laeuft: boolean; suchen?: (begriff: string) => void }) {
  const { text: ohneQuellen, quellen } = quellenLesen(text);
  const { text: anzeige, begriff } = websucheAngebot(ohneQuellen);
  return (
    <>
      <Md text={anzeige} kiAntwort />
      {quellen.length > 0 && (
        <div className="tutor-quellen">
          <b className="klein">Quellen aus dem Internet</b>
          <ul>
            {quellen.map((q) => (
              <li key={q.url}>
                <a href={q.url} target="_blank" rel="noopener noreferrer nofollow">
                  {q.titel}
                </a>{" "}
                <span className="leise">({quellenHost(q.url)})</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {begriff && letzte && !laeuft && suchen && (
        <div className="tutor-websuche">
          <span className="klein">Dazu steht nichts im Lernstoff. Soll ich im Internet nachsehen?</span>
          <button type="button" className="knopf klein" onClick={() => suchen(begriff)}>
            <Ikon name="suche" groesse={16} /> Im Internet suchen
          </button>
          <span className="leise klein">Sucht nach „{begriff}“ · zählt als 1 Frage</span>
        </div>
      )}
    </>
  );
}

/**
 * Antwort mit Werkzeugen: Teile in ihrer Reihenfolge – Text als Sprechblase, „✓ Hat … nachgeschaut“ als Zeile,
 * Karten (Abgabe, typische Fehler, „abhaken?“). Quellen und Websuche-Angebot hängen am letzten Text.
 * aktiv: Ja/Nein einer „abhaken?“-Karte geht (nicht, solange die Antwort noch kommt, und nicht beim Nachlesen).
 */
export function AntwortMitTeilen({
  text,
  teile,
  letzte,
  laeuft,
  suchen,
  chatId = null,
  aktiv = false,
  wow = false,
  karteGeaendert,
}: {
  text: string;
  teile: Teil[];
  letzte: boolean;
  laeuft: boolean;
  suchen?: (begriff: string) => void;
  chatId?: number | null;
  aktiv?: boolean;
  /** Wow-Momente an (Schalter): Warten als Kästchen mit Tätigkeit, laufende Werkzeuge mit denkendem Kästchen */
  wow?: boolean;
  karteGeaendert?: (k: AbhakenKarte) => void;
}) {
  let letzterText = -1;
  teile.forEach((t, i) => {
    if (t.typ === "text" && t.text.trim()) letzterText = i;
  });
  return (
    <div className="tutor-antwort">
      {teile.map((t, i) => {
        if (t.typ === "werkzeug") return <WerkzeugZeile key={i} teil={t} wow={wow} />;
        if (t.typ === "karte") return <KarteAnsicht key={i} karte={t.karte} chatId={chatId} aktiv={aktiv} geaendert={karteGeaendert} wow={wow} />;
        if (!t.text.trim()) return null;
        return (
          <div key={i} className="blase assistant">
            {i === letzterText ? <AntwortMitQuellen text={t.text.trim()} letzte={letzte} laeuft={laeuft} suchen={suchen} /> : <Md text={t.text.trim()} kiAntwort />}
          </div>
        );
      })}
      {laeuft &&
        letzte &&
        (teile.at(-1)?.typ === "karte" || (teile.at(-1)?.typ === "werkzeug" && (teile.at(-1) as { fertig: boolean }).fertig)) &&
        (wow ? (
          // nach einem Werkzeug bzw. einer Karte: der Tutor liest das Ergebnis und schreibt weiter
          <WartenShow titel="Der Tutor arbeitet" schritte={teile.at(-1)?.typ === "werkzeug" ? ["Schau mir an, was ich gefunden hab", "Formuliere die Antwort"] : ["Formuliere die Antwort"]} kompakt />
        ) : (
          <div className="blase assistant leise">denkt nach …</div>
        ))}
      {/* Quellen ohne eigenen Text (sehr selten): aus dem gespeicherten Text */}
      {letzterText < 0 && text.includes("[[QUELLEN:") && (
        <div className="blase assistant">
          <AntwortMitQuellen text={text} letzte={letzte} laeuft={laeuft} suchen={suchen} />
        </div>
      )}
    </div>
  );
}
