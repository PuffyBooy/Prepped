"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { podcastEntfernen, podcastErstellen, podcastStatus } from "@/app/podcast/aktionen";
import Ikon from "@/components/Ikon";

type Zeile = { kapitel: string; sprecher: "A" | "B"; text: string; start: number };
/** version: ändert sich mit jeder neuen Datei – damit der Browser nach „Neu erzeugen“ nicht die alte aus dem Zwischenspeicher spielt */
type Podcast = { id: number; status: string; titel: string; dauerSek: number | null; skript: Zeile[]; fehler: string | null; datei: boolean; version: number };

type Props = {
  themaId: string;
  themaTitel: string;
  podcast: Podcast | null;
  /** Podcasts eingerichtet (Admin → KI) */
  bereit: boolean;
  /** Lehrkraft/Admin: neu erzeugen, löschen */
  verwalten: boolean;
  stimmen: { a: string; b: string };
  /** Hörfassung einer Lernseite (statt Podcast zum Thema) */
  seiteId?: number;
};

const TEMPI = [1, 1.25, 1.5, 0.85];

function zeit(s: number) {
  const t = Math.max(0, Math.floor(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}

/** Podcast zum Thema: abspielen (Tempo, Kapitel, Mitlesen, Sperrbildschirm) oder erstellen lassen. */
export default function PodcastPlayer({ themaId, themaTitel, podcast, bereit, verwalten, stimmen, seiteId = 0 }: Props) {
  const hoer = seiteId > 0;
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [meldung, setMeldung] = useState<string | null>(null);
  const baut = podcast?.status === "wartet" || podcast?.status === "laeuft";

  // Solange gebaut wird: alle 5 Sekunden nachfragen
  useEffect(() => {
    if (!baut) return;
    const t = setInterval(async () => {
      const s = await podcastStatus(themaId, seiteId).catch(() => null);
      if (s && s !== "wartet" && s !== "laeuft") router.refresh();
    }, 5000);
    return () => clearInterval(t);
  }, [baut, themaId, seiteId, router]);

  const erstellen = () =>
    starten(async () => {
      const r = await podcastErstellen(themaId, seiteId);
      setMeldung(r.text);
      if (r.ok) router.refresh();
    });

  if (!podcast?.datei && !baut) {
    if (!bereit) return null;
    return (
      <section className="podcast podcast-leer">
        <span className="podcast-symbol" aria-hidden>
          <Ikon name="kopfhoerer" />
        </span>
        <div className="stapel" style={{ gap: 4 }}>
          <b>{hoer ? "Hörfassung dieser Seite" : "Podcast zu diesem Thema"}</b>
          <span className="leise klein">
            {hoer
              ? "Die Seite zum Anhören, mit natürlicher Stimme erklärt. Wird einmal erstellt und gilt dann für alle."
              : "Ein kurzes Gespräch über den Stoff zum Anhören – im Bus, beim Spazieren. Wird einmal erstellt und gilt dann für alle."}
          </span>
          {podcast?.status === "fehler" && podcast.fehler && <span className="meldung fehler klein">{podcast.fehler}</span>}
          {meldung && <span className="klein">{meldung}</span>}
        </div>
        <button type="button" className="knopf klein" disabled={laeuft} onClick={erstellen}>
          {laeuft ? "Wird gestartet …" : hoer ? "Hörfassung erstellen" : "Podcast erstellen"}
        </button>
      </section>
    );
  }
  if (baut && !podcast?.datei) {
    return (
      <section className="podcast podcast-leer" role="status">
        <span className="podcast-symbol" aria-hidden>
          <Ikon name="kopfhoerer" />
        </span>
        <div className="stapel" style={{ gap: 6, flex: 1 }}>
          <b>{hoer ? "Die Hörfassung wird erstellt …" : "Der Podcast wird erstellt …"}</b>
          <span className="leise klein">{hoer ? "Die KI bereitet die Seite zum Anhören auf, dann wird sie gesprochen." : "Die KI schreibt das Gespräch, dann wird es gesprochen."} Das dauert 1–3 Minuten.</span>
          <div className="lade-balken" aria-hidden />
        </div>
      </section>
    );
  }
  return <Player p={podcast!} themaId={themaId} themaTitel={themaTitel} verwalten={verwalten} baut={baut} stimmen={stimmen} seiteId={seiteId} />;
}

function Player({ p, themaId, themaTitel, verwalten, baut, stimmen, seiteId }: { p: Podcast; themaId: string; themaTitel: string; verwalten: boolean; baut: boolean; stimmen: { a: string; b: string }; seiteId: number }) {
  const router = useRouter();
  const audio = useRef<HTMLAudioElement>(null);
  const [spielt, setSpielt] = useState(false);
  const [jetzt, setJetzt] = useState(0);
  // Länge vom Server (genau aus den MP3-Rahmen gezählt); die Angabe des Browsers nur, wenn keine da ist
  const [dauer, setDauer] = useState(p.dauerSek ?? 0);
  // Sprung, bevor das Audio geladen ist (iPhone lädt erst beim Abspielen) – wird nach dem Laden nachgeholt
  const offenerSprung = useRef<number | null>(null);
  const [tempo, setTempo] = useState(1);
  const [mitlesen, setMitlesen] = useState(false);
  const [meldung, setMeldung] = useState<string | null>(null);
  const [laeuft, starten] = useTransition();

  const kapitel = p.skript.filter((z, i) => i === 0 || p.skript[i - 1].kapitel !== z.kapitel).map((z) => ({ titel: z.kapitel, start: z.start }));
  const aktuelleZeile = p.skript.reduce((n, z, i) => (z.start <= jetzt + 0.05 ? i : n), 0);
  const aktuellesKapitel = kapitel.reduce((n, k, i) => (k.start <= jetzt + 0.05 ? i : n), 0);

  const springe = (s: number, abspielen = false) => {
    const a = audio.current;
    if (!a) return;
    const ende = Math.max(dauer, Number.isFinite(a.duration) ? a.duration : 0);
    const ziel = Math.max(0, Math.min(s, ende > 0 ? ende - 0.1 : s));
    setJetzt(ziel);
    if (a.readyState < 1) {
      // noch nichts geladen: merken, laden (bzw. gleich abspielen), nach „loadedmetadata“ springen
      offenerSprung.current = ziel;
      if (abspielen) a.play().catch(() => {});
      else a.load();
      return;
    }
    a.currentTime = ziel;
    if (abspielen && a.paused) a.play().catch(() => {});
  };

  // Sperrbildschirm/Kopfhörer: Titel und Knöpfe (Media Session)
  useEffect(() => {
    if (!("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: p.titel || themaTitel, artist: "Prepped", album: themaTitel });
    const ms = navigator.mediaSession;
    ms.setActionHandler("play", () => audio.current?.play());
    ms.setActionHandler("pause", () => audio.current?.pause());
    ms.setActionHandler("seekbackward", () => springe((audio.current?.currentTime ?? 0) - 15));
    ms.setActionHandler("seekforward", () => springe((audio.current?.currentTime ?? 0) + 15));
    ms.setActionHandler("previoustrack", () => {
      const t = audio.current?.currentTime ?? 0;
      const k = [...kapitel].reverse().find((x) => x.start < t - 2);
      springe(k?.start ?? 0);
    });
    ms.setActionHandler("nexttrack", () => {
      const t = audio.current?.currentTime ?? 0;
      const k = kapitel.find((x) => x.start > t + 0.5);
      if (k) springe(k.start);
    });
    return () => {
      for (const a of ["play", "pause", "seekbackward", "seekforward", "previoustrack", "nexttrack"] as MediaSessionAction[]) ms.setActionHandler(a, null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Handler beim Wechsel des Podcasts neu setzen
  }, [p.id]);

  return (
    <section className="podcast" aria-label="Podcast">
      <audio
        ref={audio}
        src={`/api/podcast/${p.id}?v=${p.version}`}
        preload="metadata"
        onPlay={() => setSpielt(true)}
        onPause={() => setSpielt(false)}
        onEnded={() => setSpielt(false)}
        onTimeUpdate={(e) => {
          // solange ein Sprung aussteht, nicht auf 0 zurückspringen
          if (offenerSprung.current === null) setJetzt(e.currentTarget.currentTime);
        }}
        onLoadedMetadata={(e) => {
          const a = e.currentTarget;
          if (!p.dauerSek && Number.isFinite(a.duration)) setDauer(a.duration);
          a.defaultPlaybackRate = tempo;
          a.playbackRate = tempo;
          if (offenerSprung.current !== null) {
            a.currentTime = offenerSprung.current;
            offenerSprung.current = null;
          }
        }}
      />
      <div className="podcast-kopf">
        <button type="button" className="podcast-play" onClick={() => (spielt ? audio.current?.pause() : audio.current?.play())} aria-label={spielt ? "Pause" : "Abspielen"}>
          {spielt ? "❚❚" : "▶"}
        </button>
        <div className="stapel" style={{ gap: 2, minWidth: 0, flex: 1 }}>
          <b className="podcast-titel">{p.titel || themaTitel}</b>
          <span className="leise klein">
            {kapitel[aktuellesKapitel]?.titel ?? ""} · {zeit(jetzt)} / {zeit(dauer)}
          </span>
        </div>
      </div>
      <input
        type="range"
        className="podcast-leiste"
        min={0}
        max={Math.max(1, Math.round(dauer))}
        step={1}
        value={Math.round(jetzt)}
        onChange={(e) => springe(Number(e.target.value))}
        aria-label="Position im Podcast"
      />
      <div className="podcast-knoepfe">
        <button type="button" className="knopf geist klein" onClick={() => springe(jetzt - 15)} aria-label="15 Sekunden zurück">
          ↺ 15
        </button>
        <button type="button" className="knopf geist klein" onClick={() => springe(jetzt + 15)} aria-label="15 Sekunden vor">
          15 ↻
        </button>
        <button
          type="button"
          className="knopf geist klein"
          onClick={() => {
            const neu = TEMPI[(TEMPI.indexOf(tempo) + 1) % TEMPI.length];
            setTempo(neu);
            if (audio.current) {
              audio.current.defaultPlaybackRate = neu;
              audio.current.playbackRate = neu;
            }
          }}
          aria-label="Tempo"
        >
          {String(tempo).replace(".", ",")}×
        </button>
        <button type="button" className={`knopf klein${mitlesen ? "" : " geist"}`} onClick={() => setMitlesen((m) => !m)} aria-pressed={mitlesen}>
          Mitlesen
        </button>
      </div>
      {kapitel.length > 1 && (
        <ol className="podcast-kapitel">
          {kapitel.map((k, i) => (
            <li key={i}>
              <button type="button" className={i === aktuellesKapitel ? "aktiv" : ""} onClick={() => springe(k.start, true)}>
                <span className="mono">{zeit(k.start)}</span> {k.titel}
              </button>
            </li>
          ))}
        </ol>
      )}
      {mitlesen && (
        <div className="podcast-text">
          {p.skript.map((z, i) => (
            <p key={i} className={i === aktuelleZeile ? "aktiv" : ""} onClick={() => springe(z.start, true)}>
              {seiteId === 0 && <b>{z.sprecher === "A" ? stimmen.a : stimmen.b}: </b>}
              {z.text}
            </p>
          ))}
        </div>
      )}
      <p className="leise klein" style={{ margin: 0 }}>
        Von der KI aus dem Lernstoff erstellt und mit künstlichen Stimmen gesprochen – kann Fehler enthalten.
      </p>
      {verwalten && (
        <div className="reihe" style={{ gap: 8 }}>
          <button
            type="button"
            className="knopf geist klein"
            disabled={laeuft || baut}
            onClick={() =>
              starten(async () => {
                const r = await podcastErstellen(themaId, seiteId);
                setMeldung(r.text);
                router.refresh();
              })
            }
          >
            {baut ? "Wird neu erstellt …" : "Neu erzeugen"}
          </button>
          <button
            type="button"
            className="knopf geist klein warn-text"
            disabled={laeuft}
            onClick={() => {
              if (!window.confirm(seiteId ? "Hörfassung löschen?" : "Podcast löschen?")) return;
              starten(async () => {
                const r = await podcastEntfernen(themaId, seiteId);
                setMeldung(r.text);
                router.refresh();
              });
            }}
          >
            Löschen
          </button>
          {meldung && <span className="klein">{meldung}</span>}
          {p.fehler && <span className="meldung fehler klein">Letzter Versuch: {p.fehler}</span>}
        </div>
      )}
    </section>
  );
}
