"use client";
/**
 * Sprechen mit dem Tutor: Aufnahme im Browser (MediaRecorder, höchstens 90 s, Pegel als Welle), Abschreiben über
 * /api/tutor/sprache (ElevenLabs, die Aufnahme wird nicht gespeichert), „Mündlich prüfen“ mit Stimme (Frage groß und
 * vorgelesen) und „🔊 anhören“ unter Antworten (Sprachausgabe des Geräts).
 */
import { useCallback, useEffect, useRef, useState } from "react";
import Md from "@/components/bloecke/Md";
import { vorlesen, vorlesenMoeglich, vorlesenStoppen } from "@/lib/browser/vorlesen";
import Ikon from "@/components/Ikon";

export const MAX_SEK = 90;
const BALKEN = 9;

/* ------------------------------ Browser prüfen ------------------------------ */

function istIos() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

/** Bestes Aufnahmeformat dieses Browsers (Chrome/Edge/Firefox: WebM/Opus, Safari: MP4/AAC) – oder null */
function aufnahmeFormat(): string | null {
  if (typeof MediaRecorder === "undefined") return null;
  for (const t of ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus", "audio/webm"]) {
    try {
      if (MediaRecorder.isTypeSupported(t)) return t;
    } catch {}
  }
  return null;
}

/** Warum hier nicht aufgenommen werden kann – oder null, wenn es geht */
export function mikroGrund(): string | null {
  if (typeof window === "undefined") return "…";
  if (!window.isSecureContext) return "Sprechen geht nur über eine sichere Verbindung (https).";
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined")
    return istIos()
      ? "Dieser Browser kann keine Aufnahmen machen. Öffne Prepped in Safari (ab iOS 14.3) – in Apps wie Instagram geht es oft nicht."
      : "Dein Browser kann keine Aufnahmen machen. Nimm eine aktuelle Version von Chrome, Edge, Firefox oder Safari – oder tippe.";
  if (!aufnahmeFormat()) return "Dein Browser kann keinen Ton in einem passenden Format aufnehmen. Probier Chrome, Edge oder Safari – oder tippe.";
  return null;
}

/** Verständlicher Text, wenn das Mikrofon nicht geht */
function mikroFehler(e: unknown): string {
  const name = (e as { name?: string })?.name;
  if (name === "NotAllowedError" || name === "SecurityError" || name === "PermissionDeniedError")
    return istIos()
      ? "Das Mikrofon ist nicht erlaubt. Am iPhone/iPad: Einstellungen → Apps → Safari → Mikrofon → „Fragen“ oder „Erlauben“, dann die Seite neu laden. Oder tippe deine Antwort."
      : "Das Mikrofon ist nicht erlaubt. Tipp links in der Adressleiste auf das Schloss- bzw. Regler-Symbol, erlaube das Mikrofon und versuch es nochmal. Oder tippe deine Antwort.";
  if (name === "NotFoundError" || name === "OverconstrainedError" || name === "DevicesNotFoundError") return "Kein Mikrofon gefunden. Schließ eins an – oder tippe deine Antwort.";
  if (name === "NotReadableError" || name === "TrackStartError" || name === "AbortError") return "Das Mikrofon wird gerade von einer anderen App benutzt (z. B. Teams oder Zoom). Schließ sie und versuch es nochmal.";
  return "Die Aufnahme hat nicht geklappt. Bitte nochmal versuchen oder tippen.";
}

/* ------------------------------ Aufnahme ------------------------------ */

export type Aufnahme = {
  zustand: "aus" | "startet" | "nimmt" | "schreibt";
  sek: number;
  pegel: number[];
  fehler: string | null;
  starten: () => Promise<void>;
  /** Aufnahme beenden und abschreiben lassen; der Text kommt über den Rückruf von useAufnahme */
  fertig: () => void;
  abbrechen: () => void;
  fehlerWeg: () => void;
};

/**
 * Aufnahme mit Pegel und Abschreiben. `text` bekommt den abgeschriebenen Text. Nach MAX_SEK Sekunden endet die
 * Aufnahme von selbst und wird abgeschrieben.
 */
export function useAufnahme(text: (t: string) => void): Aufnahme {
  const [zustand, setZustand] = useState<Aufnahme["zustand"]>("aus");
  const [sek, setSek] = useState(0);
  const [pegel, setPegel] = useState<number[]>(() => Array(BALKEN).fill(0.15));
  const [fehler, setFehler] = useState<string | null>(null);
  const textRef = useRef(text);
  useEffect(() => {
    textRef.current = text;
  });
  const r = useRef<{ rec: MediaRecorder | null; stream: MediaStream | null; ctx: AudioContext | null; raf: number; uhr: ReturnType<typeof setInterval> | null; teile: Blob[]; beginn: number; abgebrochen: boolean; abschreiben: AbortController | null }>({
    rec: null,
    stream: null,
    ctx: null,
    raf: 0,
    uhr: null,
    teile: [],
    beginn: 0,
    abgebrochen: false,
    abschreiben: null,
  });

  const aufraeumen = useCallback(() => {
    const x = r.current;
    cancelAnimationFrame(x.raf);
    if (x.uhr) clearInterval(x.uhr);
    x.uhr = null;
    x.stream?.getTracks().forEach((t) => t.stop());
    x.stream = null;
    void x.ctx?.close().catch(() => {});
    x.ctx = null;
  }, []);

  useEffect(
    () => () => {
      r.current.abgebrochen = true;
      try {
        if (r.current.rec?.state === "recording") r.current.rec.stop();
      } catch {}
      r.current.abschreiben?.abort();
      aufraeumen();
    },
    [aufraeumen],
  );

  const hochladen = useCallback(async (ton: Blob) => {
    setZustand("schreibt");
    const abbruch = new AbortController();
    r.current.abschreiben = abbruch;
    try {
      const form = new FormData();
      form.set("ton", ton, "aufnahme");
      const a = await fetch("/api/tutor/sprache", { method: "POST", body: form, signal: abbruch.signal });
      const d = (await a.json().catch(() => ({}))) as { text?: string; fehler?: string };
      if (!a.ok || !d.text) setFehler(d.fehler ?? "Das Abschreiben hat nicht geklappt. Bitte nochmal versuchen oder tippen.");
      else textRef.current(d.text);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setFehler("Keine Verbindung zum Server. Bitte nochmal versuchen.");
    } finally {
      r.current.abschreiben = null;
      setZustand("aus");
    }
  }, []);

  const fertig = useCallback(() => {
    const rec = r.current.rec;
    if (rec && rec.state === "recording") rec.stop();
  }, []);

  const starten = useCallback(async () => {
    setFehler(null);
    const grund = mikroGrund();
    if (grund) return setFehler(grund);
    vorlesenStoppen();
    setZustand("startet");
    const x = r.current;
    x.abgebrochen = false;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    } catch (e) {
      setZustand("aus");
      return setFehler(mikroFehler(e));
    }
    x.stream = stream;
    const format = aufnahmeFormat()!;
    let rec: MediaRecorder;
    try {
      rec = new MediaRecorder(stream, { mimeType: format, audioBitsPerSecond: 48_000 });
    } catch {
      try {
        rec = new MediaRecorder(stream);
      } catch {
        aufraeumen();
        setZustand("aus");
        return setFehler("Dein Browser kann hier keinen Ton aufnehmen. Probier Chrome, Edge oder Safari – oder tippe.");
      }
    }
    x.rec = rec;
    x.teile = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) x.teile.push(e.data);
    };
    rec.onstop = () => {
      const dauer = (Date.now() - x.beginn) / 1000;
      aufraeumen();
      x.rec = null;
      if (x.abgebrochen) {
        setZustand("aus");
        return;
      }
      const ton = new Blob(x.teile, { type: (rec.mimeType || format).split(";")[0] });
      x.teile = [];
      if (dauer < 0.8 || ton.size < 1000) {
        setZustand("aus");
        setFehler("Das war zu kurz. Tipp aufs Mikrofon, sprich und tipp dann auf „Fertig“.");
        return;
      }
      void hochladen(ton);
    };
    // Pegel für die Welle (AnalyserNode); geht das nicht, bleibt die Welle ruhig – die Aufnahme läuft trotzdem
    try {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctx) {
        const ctx = new Ctx();
        x.ctx = ctx;
        // nach dem Warten auf die Erlaubnis kann der Ton-Kontext pausiert starten (Chrome, Safari)
        void ctx.resume().catch(() => {});
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.6;
        ctx.createMediaStreamSource(stream).connect(analyser);
        const daten = new Uint8Array(analyser.frequencyBinCount);
        const welle = new Uint8Array(analyser.fftSize);
        let zuletzt = 0;
        const malen = (t: number) => {
          x.raf = requestAnimationFrame(malen);
          if (t - zuletzt < 60) return;
          zuletzt = t;
          analyser.getByteFrequencyData(daten);
          analyser.getByteTimeDomainData(welle);
          // Lautstärke (RMS) bestimmt die Höhe, die Frequenzbänder machen die Balken unterschiedlich; Mitte am höchsten
          let q = 0;
          for (const w of welle) q += ((w - 128) / 128) ** 2;
          const laut = Math.min(1, Math.sqrt(q / welle.length) * 4);
          const neu: number[] = [];
          for (let i = 0; i < BALKEN; i++) {
            const von = 1 + Math.floor((i * 24) / BALKEN);
            let s = 0;
            for (let j = von; j < von + 3; j++) s += daten[j] ?? 0;
            const band = s / 3 / 255;
            const form = 1 - Math.abs(i - (BALKEN - 1) / 2) / BALKEN;
            neu.push(Math.max(0.12, Math.min(1, laut * form * (0.55 + 0.45 * band) + band * 0.25)));
          }
          setPegel(neu);
        };
        x.raf = requestAnimationFrame(malen);
      }
    } catch {}
    x.beginn = Date.now();
    rec.start(1000);
    setSek(0);
    setZustand("nimmt");
    x.uhr = setInterval(() => {
      const s = Math.floor((Date.now() - x.beginn) / 1000);
      setSek(s);
      if (s >= MAX_SEK && x.rec?.state === "recording") x.rec.stop();
    }, 250);
  }, [aufraeumen, hochladen]);

  const abbrechen = useCallback(() => {
    const x = r.current;
    x.abgebrochen = true;
    x.abschreiben?.abort();
    if (x.rec?.state === "recording") x.rec.stop();
    else {
      aufraeumen();
      setZustand("aus");
    }
    setFehler(null);
  }, [aufraeumen]);

  return { zustand, sek, pegel, fehler, starten, fertig, abbrechen, fehlerWeg: () => setFehler(null) };
}

const uhr = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function Welle({ pegel, an }: { pegel: number[]; an: boolean }) {
  return (
    <div className={`ts-welle${an ? " an" : ""}`} aria-hidden="true">
      {pegel.map((p, i) => (
        <i key={i} style={{ transform: `scaleY(${an ? p : 0.15})` }} />
      ))}
    </div>
  );
}

/** Leiste im Eingabefeld, solange aufgenommen oder abgeschrieben wird (statt des Textfelds) */
export function AufnahmeLeiste({ a }: { a: Aufnahme }) {
  if (a.zustand === "aus") return null;
  return (
    <div className="ts-leiste" role="status">
      {a.zustand === "schreibt" ? (
        <span className="ts-leiste-text">Schreibe ab …</span>
      ) : (
        <>
          <span className="ts-punkt" aria-hidden="true" />
          <Welle pegel={a.pegel} an={a.zustand === "nimmt"} />
          <span className="ts-leiste-text mono">
            {uhr(a.sek)} <span className="leise">/ {uhr(MAX_SEK)}</span>
          </span>
        </>
      )}
      <span className="reihe" style={{ gap: 6, marginLeft: "auto", flexWrap: "nowrap" }}>
        <button type="button" className="knopf geist klein" onClick={a.abbrechen}>
          Abbrechen
        </button>
        {a.zustand !== "schreibt" && (
          <button type="button" className="knopf klein" onClick={a.fertig} disabled={a.zustand !== "nimmt"}>
            Fertig
          </button>
        )}
      </span>
    </div>
  );
}

/* ------------------------------ Vorlesen ------------------------------ */

/** „🔊 anhören“ unter einer Antwort (Sprachausgabe des Geräts) */
export function Anhoeren({ text, klein = true }: { text: string; klein?: boolean }) {
  const [an, setAn] = useState(false);
  const [da, setDa] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- erst im Browser bekannt
    setDa(vorlesenMoeglich());
  }, []);
  if (!da || !text.trim()) return null;
  return (
    <button
      type="button"
      className={`ts-anhoeren${klein ? "" : " gross"}`}
      aria-pressed={an}
      onClick={() => {
        if (an) return vorlesenStoppen();
        if (vorlesen(text, () => setAn(false))) setAn(true);
      }}
    >
      <Ikon name="lautsprecher" groesse={15} /> {an ? "stopp" : "anhören"}
    </button>
  );
}

/* ------------------------------ Mündlich prüfen mit Stimme ------------------------------ */

/**
 * Karte „Mündlich prüfen“ mit Stimme: Frage groß, vom Gerät vorgelesen (einmal von selbst), großer Mikrofon-Knopf,
 * „Fertig“ schickt den abgeschriebenen Text gleich als Antwort ab, „Lieber tippen“ geht zurück zum Textfeld.
 */
export function StimmKarte({ frage, nummer, von, antworten, tippen, gesperrt }: { frage: string; nummer: number; von: number; antworten: (text: string) => void; tippen: () => void; gesperrt: boolean }) {
  const [gesagt, setGesagt] = useState<string | null>(null);
  const a = useAufnahme((t) => {
    setGesagt(t);
    antworten(t);
  });
  const [liest, setLiest] = useState(false);
  const [kannLesen, setKannLesen] = useState(false);
  const gelesen = useRef<string | null>(null);
  const [grund, setGrund] = useState<string | null>(null);

  const vorlesenStarten = useCallback(() => {
    if (vorlesen(frage, () => setLiest(false))) setLiest(true);
  }, [frage]);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- erst im Browser bekannt; neue Frage: einmal von selbst vorlesen */
    setKannLesen(vorlesenMoeglich());
    setGrund(mikroGrund());
    setGesagt(null);
    /* eslint-enable react-hooks/set-state-in-effect */
    if (gelesen.current === frage) return;
    gelesen.current = frage;
    const t = setTimeout(vorlesenStarten, 250);
    return () => clearTimeout(t);
  }, [frage, vorlesenStarten]);

  useEffect(() => () => vorlesenStoppen(), []);

  const nimmt = a.zustand === "nimmt" || a.zustand === "startet";
  return (
    <section className={`ts-karte${nimmt ? " nimmt" : ""}`} aria-label={`Mündlich prüfen, Frage ${nummer} von ${von}`}>
      <div className="ts-kopf">
        <span className="leise klein">
          Frage {nummer} von {von}
        </span>
        {kannLesen && (
          <button type="button" className="ts-anhoeren gross" onClick={() => (liest ? vorlesenStoppen() : vorlesenStarten())} aria-pressed={liest}>
            <Ikon name="lautsprecher" groesse={16} /> {liest ? "Tutor liest vor … stopp" : "Nochmal vorlesen"}
          </button>
        )}
      </div>
      <div className="ts-frage">
        <Md text={frage} kiAntwort />
      </div>
      {a.zustand === "schreibt" ? (
        <p className="ts-mitschrift">Schreibe deine Antwort ab …</p>
      ) : gesagt ? (
        <p className="ts-mitschrift">„{gesagt}“</p>
      ) : (
        <>
          <Welle pegel={a.pegel} an={a.zustand === "nimmt"} />
          <button
            type="button"
            className={`ts-mic${nimmt ? " an" : ""}`}
            onClick={() => (nimmt ? a.fertig() : void a.starten())}
            disabled={gesperrt || Boolean(grund) || a.zustand === "startet"}
            aria-label={nimmt ? "Aufnahme beenden und abschicken" : "Antwort aufnehmen"}
          >
            🎙
          </button>
          <p className="ts-mitschrift">
            {a.zustand === "nimmt" ? (
              <>
                Ich höre zu … <span className="mono">{uhr(a.sek)}</span> <span className="leise">/ {uhr(MAX_SEK)}</span>
              </>
            ) : a.zustand === "startet" ? (
              "Mikrofon startet …"
            ) : (
              "Tipp aufs Mikrofon und sag deine Antwort."
            )}
          </p>
        </>
      )}
      {(a.fehler || grund) && (
        <p className="meldung fehler klein" role="alert">
          {a.fehler ?? grund}
        </p>
      )}
      <div className="reihe" style={{ gap: 8, justifyContent: "center" }}>
        {a.zustand === "nimmt" && (
          <>
            <button type="button" className="knopf" onClick={a.fertig}>
              Fertig
            </button>
            <button type="button" className="knopf geist" onClick={a.abbrechen}>
              Nochmal
            </button>
          </>
        )}
        <button
          type="button"
          className="knopf geist"
          onClick={() => {
            a.abbrechen();
            vorlesenStoppen();
            tippen();
          }}
        >
          Lieber tippen
        </button>
      </div>
    </section>
  );
}
