import Link from "next/link";
import type { SeitenInfo } from "@/lib/stile/seite";
import Ikon from "@/components/Ikon";
import { ART_IKON } from "./artIkon";
import TutorKarte from "./TutorKarte";

const UNTER: Record<string, string> = {
  lernkarten: "umdrehen und bewerten",
  uebungen: "immer neue Zahlen",
  probetest: "mit Uhr und Note",
  stoff: "zum Nachschlagen",
};

/** Rechte Spalte der Lernseite: „Gleich üben“ (die anderen Bereiche des Themas) und die Tutor-Karte */
export default function GleichUeben({ info, tutor, sprachen }: { info: SeitenInfo; tutor: boolean; /** Etappe 11: Link „Vokabeln & Verben“ (Sprach-Fächer) */ sprachen?: string | null }) {
  const andere = info.reiter.filter((r) => !r.aktiv).slice(0, 4);
  return (
    <aside className="rand" aria-label="Gleich üben">
      {(andere.length > 0 || sprachen) && (
        <div className="rand-karte">
          <h4>Gleich üben</h4>
          {sprachen && (
            <Link href={sprachen} className="lern-link sp-einstieg-link">
              <span className="sym" aria-hidden>
                <Ikon name="karten" groesse={18} />
              </span>
              <span>
                <b>Vokabeln &amp; Verben</b>
                <small>tippen und konjugieren</small>
              </span>
              <Ikon name="weiter" groesse={16} className="pfeil" />
            </Link>
          )}
          {andere.map((r) => (
            <Link key={r.slug} href={r.href} className="lern-link">
              <span className="sym" aria-hidden>
                <Ikon name={ART_IKON[r.art]} groesse={18} />
              </span>
              <span>
                <b>{r.titel}</b>
                <small>{UNTER[r.art] ?? "öffnen"}</small>
              </span>
              <Ikon name="weiter" groesse={16} className="pfeil" />
            </Link>
          ))}
        </div>
      )}
      {tutor && <TutorKarte />}
    </aside>
  );
}
