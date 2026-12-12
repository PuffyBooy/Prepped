import type { Metadata } from "next";
import Link from "next/link";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import { elternLinkLesen } from "@/lib/eltern";
import { kiAnbieterLesen } from "@/lib/rechtliches";
import { tutorSpracheBereit } from "@/lib/tutor-sprache";
import { elternStimmenNichtZu, elternStimmenZu } from "./aktionen";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel, robots: { index: false, follow: false } };
}

type Props = { searchParams: Promise<{ token?: string; fertig?: string }> };


/**
 * Etappe 4 (lib/eltern.ts): Ziel des Links aus der Mail an die Eltern – ohne Login (proxy.ts: öffentlich).
 * Das Öffnen allein stimmt NICHT zu (Mail-Scanner öffnen Links); erst der Knopf „Ich stimme zu“ (POST).
 */
export default async function ElternBestaetigenSeite({ searchParams }: Props) {
  const { token = "", fertig } = await searchParams;
  const t = TEXTE[await spracheAktuell()];
  const ERGEBNIS = t.ergebnis;
  const ergebnis = fertig ? ERGEBNIS[fertig] : null;
  const link = !ergebnis && token ? await elternLinkLesen(token) : null;
  const [anbieter, sprache] = link ? await Promise.all([kiAnbieterLesen(), tutorSpracheBereit().catch(() => false)]) : [null, false];

  return (
    <main className="zentriert">
      <div className="ecke-rechts">
        <FarbmodusWahl />
      </div>
      <div className="karte-schmal stapel" style={{ maxWidth: 560 }} data-eltern-seite={ergebnis ? fertig : link ? "frage" : "ungueltig"}>
        <span className="tag">{t.tag}</span>
        {ergebnis ? (
          <>
            <h1>{ergebnis.titel}</h1>
            <p className="leise">{ergebnis.text}</p>
          </>
        ) : !link || !anbieter ? (
          <>
            <h1>{ERGEBNIS.fehler.titel}</h1>
            <p className="leise">{ERGEBNIS.fehler.text}</p>
          </>
        ) : (
          <>
            <h1>{t.frage(link.kind)}</h1>
            <p>
              <b>{link.kind}</b> ({t.benutzername} <span className="mono">{link.benutzername}</span>) {t.einleitung}
            </p>
            <div className="hinweis stapel" style={{ gap: 6 }}>
              <b>{t.wasGeht}</b>
              <span className="klein">
                {t.daten} <b>{anbieter.name}</b>.
                {anbieter.usa ? t.usa : ""}
                {sprache ? t.sprache : ""}
              </span>
              <span className="klein">
                {t.ohne}{" "}
                <a href="/datenschutz" target="_blank" rel="noopener">
                  {t.datenschutzerklaerung}
                </a>
                .
              </span>
            </div>
            <div className="reihe" style={{ gap: 8 }}>
              <form action={elternStimmenZu}>
                <input type="hidden" name="token" value={token} />
                <button type="submit" className="knopf" id="eltern-ja">
                  {t.zustimmen}
                </button>
              </form>
              <form action={elternStimmenNichtZu}>
                <input type="hidden" name="token" value={token} />
                <button type="submit" className="knopf geist" id="eltern-nein">
                  {t.nichtZustimmen}
                </button>
              </form>
            </div>
          </>
        )}
        <Link href="/" className="leise klein" style={{ justifySelf: "start" }}>
          {t.wasIst}
        </Link>
      </div>
    </main>
  );
}
