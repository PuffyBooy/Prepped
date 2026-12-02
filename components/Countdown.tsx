import Link from "next/link";
import Ikon from "@/components/Ikon";
import { ART_KURZ, type Pruefung } from "@/lib/pruefungen";
import { datumKurz, heuteInWien } from "@/lib/zeit";

/** Tage bis zur Prüfung (Wiener Kalendertage) */
export function tageBis(datum: string) {
  const heute = new Date(heuteInWien() + "T00:00:00Z").getTime();
  return Math.round((new Date(datum + "T00:00:00Z").getTime() - heute) / 86_400_000);
}

/**
 * Countdown-Sticker zur nächsten Prüfung (Etappe 6: der Höhepunkt auf „Heute“ und auf der Prüfungsseite).
 * Große Zahl, darunter die Themen und ein Tinte-Knopf zur Prüfung.
 */
export default function Countdown({ p, mitLink = true, className = "" }: { p: Pruefung; mitLink?: boolean; className?: string }) {
  const tage = tageBis(p.datum);
  const zahl = tage <= 0 ? "Heute" : String(tage);
  const einheit = tage <= 0 ? "" : tage === 1 ? "Tag" : "Tage";
  const name = p.titel || ART_KURZ[p.art];
  const themen = p.themen.length === 0 ? "Noch keine Themen ausgewählt." : p.themen.length <= 2 ? p.themen.map((t) => t.titel).join(", ") : `${p.themen.length} Themen: ${p.themen[0].titel}, ${p.themen[1].titel} …`;
  return (
    <section className={`sticker lime countdown ${className}`} aria-label={`Countdown: ${name}`}>
      <div className="countdown-oben">
        <div className={tage <= 0 ? "countdown-tage heute" : "countdown-tage"}>
          {zahl}
          {einheit && <small>{einheit}</small>}
        </div>
        <div className="countdown-was">
          {name}
          <span>
            {p.fachName} · {datumKurz(p.datum)}
          </span>
        </div>
      </div>
      <div className="countdown-unter">
        <p>{themen}</p>
        {mitLink && (
          <Link href={`/pruefungen/${p.id}`} className="knopf klein">
            Zur Prüfung
            <Ikon name="pfeil" />
          </Link>
        )}
      </div>
    </section>
  );
}
