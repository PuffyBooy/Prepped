"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Startseiten-Video (28 s, ohne Ton). Spielt stumm in Schleife, sobald es sichtbar ist – außer bei
 * „weniger Bewegung“ (Gerät oder Konto → Darstellung → Ruhig): dann nur Standbild mit Knopf zum Abspielen.
 * Pro Sprache ein eigenes Video (deutsche bzw. englische Bildschirmaufnahme, Adressen stehen in den Sprachdateien).
 * Lädt erst, wenn es in die Nähe des Bildschirms kommt (preload="none" + IntersectionObserver).
 */
export default function StartVideo({ label, abspielen, quelle, bild }: { label: string; abspielen: string; quelle: string; bild: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [ruhig, setRuhig] = useState(false);
  const [laeuft, setLaeuft] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const wahl = document.documentElement.dataset.bewegung;
    const still = wahl === "ruhig" || (wahl !== "voll" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    setRuhig(still);
    if (still) return;
    const beob = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) v.play().then(() => setLaeuft(true)).catch(() => {});
        else v.pause();
      },
      { rootMargin: "200px 0px" },
    );
    beob.observe(v);
    return () => beob.disconnect();
  }, []);

  return (
    <figure className="o-video-rahmen">
      <video
        ref={ref}
        src={quelle}
        poster={bild}
        muted
        loop
        playsInline
        preload="none"
        controls={ruhig || laeuft}
        aria-label={label}
        width={1920}
        height={1080}
      />
      {ruhig && !laeuft && (
        <button
          type="button"
          className="o-video-start"
          onClick={() => ref.current?.play().then(() => setLaeuft(true)).catch(() => {})}
        >
          ▶ {abspielen}
        </button>
      )}
    </figure>
  );
}
