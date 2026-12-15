/**
 * „Dranbleiben“ auf „Heute“ – die zwei ruhigen Karten neben dem Zeit-Plan (Server-Komponenten):
 *   BereitKarte     Schalter „bereit_tests“ (Rechnung: lib/bereit-tests.ts)
 *   WochenzielKarte Schalter „wochenziel“ (Regeln: lib/wochenziel.ts, Lerntage: lib/dranbleiben-heute.ts)
 */
import Link from "next/link";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import Info from "@/components/Info";
import type { Bereitschaft } from "@/lib/bereit-tests";
import { SPRACHEN, type Sprache } from "@/lib/sprache";
import type { WochenStand } from "@/lib/wochenziel";
import { HEUTE_DRAN } from "./heute-dran-texte";

const datum = (d: string, sprache: Sprache) => new Intl.DateTimeFormat(SPRACHEN[sprache].intl, { day: "numeric", month: "numeric", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));

export function BereitKarte({ liste, sprache, beta }: { liste: Bereitschaft[]; sprache: Sprache; beta: boolean }) {
  const t = HEUTE_DRAN[sprache].bereit;
  return (
    <section className="heute-karte dran-karte" aria-label={t.titel} data-test="bereit-tests">
      <div className="heute-karte-kopf">
        <h2>
          {t.titel} {beta && <BetaAbzeichen />}
        </h2>
        <Info>{t.info}</Info>
      </div>
      <ul className="bt-liste">
        {liste.map((b) => (
          <li key={b.id} data-test="bereit-zeile" data-prozent={b.prozent ?? ""}>
            <Link href={`/pruefungen/${b.id}`} className="bt-zeile">
              <span className="bt-name">{t.zeile(b.titel || b.fachName, datum(b.datum, sprache))}</span>
              <b className="bt-wert">{b.prozent === null ? <span className="leise klein">{t.keineThemen}</span> : t.prozent(b.prozent)}</b>
            </Link>
            <span className="dran-balken" aria-hidden>
              <i style={{ width: `${b.prozent ?? 0}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function WochenzielKarte({ stand, sprache, beta, aendern }: { stand: WochenStand; sprache: Sprache; beta: boolean; aendern: boolean }) {
  const t = HEUTE_DRAN[sprache].woche;
  const zeile = stand.erreicht
    ? stand.gelernt >= stand.ziel
      ? t.erreicht
      : t.erreichtJoker
    : stand.knapp
      ? t.knapp
      : stand.joker === "eingesetzt"
        ? t.eingesetzt(stand.ziel - 1 - stand.gelernt)
        : t.frei;
  const voll = Math.min(stand.gelernt, stand.ziel);
  return (
    <section className="heute-karte dran-karte" aria-label={t.titel} data-test="wochenziel" data-gelernt={stand.gelernt} data-ziel={stand.ziel} data-joker={stand.joker} data-erreicht={stand.erreicht ? "ja" : "nein"}>
      <div className="heute-karte-kopf">
        <h2>
          {t.titel} {beta && <BetaAbzeichen />}
        </h2>
        {aendern && (
          <Link href="/konto/darstellung#wochenziel" className="klein">
            {t.aendern}
          </Link>
        )}
      </div>
      <div className="wz-felder" aria-hidden>
        {Array.from({ length: stand.ziel }, (_, i) => (
          <i key={i} className={i < voll ? "an" : i === voll && stand.joker === "eingesetzt" && !stand.knapp ? "joker" : undefined} title={i === voll && stand.joker === "eingesetzt" ? t.joker : undefined} />
        ))}
      </div>
      <p className="leise klein wz-text">
        <b>{t.tage(stand.gelernt, stand.ziel)}</b> · {zeile}
      </p>
      <ol className="wz-woche">
        {stand.tage.map((d, i) => (
          <li key={d.datum} className={`${d.gelernt ? "an" : ""}${d.heute ? " heute" : ""}`} data-test="wochen-tag" data-datum={d.datum} data-gelernt={d.gelernt ? "" : undefined}>
            <span>{t.wochentage[i]}</span>
            <i aria-hidden />
            {d.gelernt && <span className="sr-only">{t.gelernt}</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}
