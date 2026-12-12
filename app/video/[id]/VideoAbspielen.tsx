"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { videoStelleQuelle } from "@/components/bloecke/BloeckeAnzeige";
import type { Abschnitt } from "@/lib/zeitmarken";
import { zeitText } from "@/lib/zeitmarken";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "../texte";

/** Video ab einer Stelle abspielen; darunter das Transkript zum Springen */
export default function VideoAbspielen({ video, start, abschnitte }: { video: { id: number; titel: string; art: string; url: string }; start: number; abschnitte: Abschnitt[] }) {
  const router = useRouter();
  const t = TEXTE[useSprache()];
  const [ab, setAb] = useState(start);
  const ref = useRef<HTMLVideoElement>(null);
  const quelle = videoStelleQuelle({ ...video, dateiname: "", typ: "", groesse: 0 }, ab);
  const springen = (sek: number) => {
    if (ref.current) {
      ref.current.currentTime = sek;
      void ref.current.play().catch(() => {});
    } else setAb(sek);
  };
  return (
    <div className="stapel">
      <button type="button" className="knopf geist klein" style={{ justifySelf: "start" }} onClick={() => router.back()}>
        {t.zurueck}
      </button>
      <header className="stapel" style={{ gap: 4 }}>
        <span className="tag">{t.titel}</span>
        <h1>{video.titel}</h1>
        {start > 0 && <p className="leise">{t.ab(zeitText(start))}</p>}
      </header>
      {quelle &&
        (quelle.art === "datei" ? (
          <video
            ref={ref}
            className="video-gross"
            controls
            autoPlay
            preload="metadata"
            src={quelle.src}
            data-start={start}
            onLoadedMetadata={(e) => {
              if (Math.abs(e.currentTarget.currentTime - start) > 1) e.currentTarget.currentTime = start;
            }}
          />
        ) : (
          <iframe key={ab} className="video-gross" src={quelle.src} title={video.titel} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
        ))}
      {abschnitte.length > 0 && (
        <details className="panel" open={false}>
          <summary>{t.transkript}</summary>
          <ol className="transkript-liste">
            {abschnitte.map((a) => (
              <li key={a.sek}>
                <button type="button" className="mono transkript-zeit" onClick={() => springen(a.sek)}>
                  {zeitText(a.sek)}
                </button>
                <span>{a.text}</span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
