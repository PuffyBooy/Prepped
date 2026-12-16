"use client";
import { useEffect, useRef, useState } from "react";

const QUELLE = "/bilder/video/prepped-in-28-sekunden.mp4";
const BILD = "/bilder/video/prepped-in-28-sekunden.webp";

/**
 * Startseiten-Video (28 s, ohne Ton). Spielt stumm in Schleife, sobald es sichtbar ist – außer bei
 * „weniger Bewegung“ (Gerät oder Konto → Darstellung → Ruhig): dann nur Standbild mit Knopf zum Abspielen.
 * Lädt erst, wenn es in die Nähe des Bildschirms kommt (preload="none" + IntersectionObserver).
 */
export default function StartVideo({ label, abspielen }: { label: string; abspielen: string }) {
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
        src={QUELLE}
        poster={BILD}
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
