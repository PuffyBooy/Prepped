import Link from "next/link";
import Ikon from "@/components/Ikon";
import { ART_KURZ, type Pruefung } from "@/lib/pruefungen";
import { datumKurz, heuteInWien } from "@/lib/zeit";
import { SPRACHEN, type Sprache } from "@/lib/sprache";
import { HINWEIS_TEXTE } from "@/components/hinweise-texte";
import { datumKurzIn, HEUTE_TEXTE } from "@/app/heute-texte";

/** Tage bis zur Prüfung (Wiener Kalendertage) */
export function tageBis(datum: string) {
  const heute = new Date(heuteInWien() + "T00:00:00Z").getTime();
  return Math.round((new Date(datum + "T00:00:00Z").getTime() - heute) / 86_400_000);
}

/**
 * Countdown-Sticker zur nächsten Prüfung (Etappe 6: der Höhepunkt auf „Heute“ und auf der Prüfungsseite).
 * Große Zahl, darunter die Themen und ein Tinte-Knopf zur Prüfung.
 */
export default function Countdown({ p, mitLink = true, className = "", sprache = "de" }: { p: Pruefung; mitLink?: boolean; className?: string; sprache?: Sprache }) {
  const tx = HINWEIS_TEXTE[sprache].countdown;
  const tage = tageBis(p.datum);
  const zahl = tage <= 0 ? tx.heute : String(tage);
  const einheit = tage <= 0 ? "" : tx.einheit(tage);
  const name = p.titel || (sprache === "de" ? ART_KURZ[p.art] : (HEUTE_TEXTE[sprache].art[p.art] ?? p.art));
  const themen = p.themen.length === 0 ? tx.keineThemen : p.themen.length <= 2 ? p.themen.map((t) => t.titel).join(", ") : tx.themen(p.themen.length, p.themen[0].titel, p.themen[1].titel);
  return (
    <section className={`sticker lime countdown ${className}`} aria-label={tx.label(name)}>
      <div className="countdown-oben">
        <div className={tage <= 0 ? "countdown-tage heute" : "countdown-tage"}>
          {zahl}
          {einheit && <small>{einheit}</small>}
        </div>
        <div className="countdown-was">
          {name}
          <span>
            {p.fachName} · {sprache === "de" ? datumKurz(p.datum) : datumKurzIn(p.datum, SPRACHEN[sprache].intl)}
          </span>
        </div>
      </div>
      <div className="countdown-unter">
        <p>{themen}</p>
        {mitLink && (
          <Link href={`/pruefungen/${p.id}`} className="knopf klein">
            {tx.zurPruefung}
            <Ikon name="pfeil" />
          </Link>
        )}
      </div>
    </section>
  );
}
