import Link from "next/link";
import type { SeitenInfo } from "@/lib/stile/seite";
import Ikon from "@/components/Ikon";
import { ART_IKON } from "./artIkon";
import TutorKarte from "./TutorKarte";
import { spracheAktuell } from "@/lib/sprache-server";
import { reiterTitel, TEXTE } from "./texte";

/** Rechte Spalte der Lernseite: „Gleich üben“ (die anderen Bereiche des Themas) und die Tutor-Karte */
export default async function GleichUeben({ info, tutor, sprachen, oben }: { info: SeitenInfo; tutor: boolean; /** Etappe 11: Link „Vokabeln & Verben“ (Sprach-Fächer) */ sprachen?: string | null; /** Schalter fokus_sitzung: Fokus-Leiste oben in der Spalte */ oben?: React.ReactNode }) {
  const t = TEXTE[await spracheAktuell()];
  const andere = info.reiter.filter((r) => !r.aktiv).slice(0, 4);
  return (
    <aside className="rand" aria-label={t.gleichUeben}>
      {oben}
      {(andere.length > 0 || sprachen) && (
        <div className="rand-karte">
          <h4>{t.gleichUeben}</h4>
          {sprachen && (
            <Link href={sprachen} className="lern-link sp-einstieg-link">
              <span className="sym" aria-hidden>
                <Ikon name="karten" groesse={18} />
              </span>
              <span>
                <b>{t.vokabelnVerben}</b>
                <small>{t.tippen}</small>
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
                <b>{reiterTitel(r, t)}</b>
                <small>{t.unter[r.art] ?? t.oeffnen}</small>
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
