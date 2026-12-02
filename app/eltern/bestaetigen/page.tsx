import type { Metadata } from "next";
import Link from "next/link";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import { elternLinkLesen } from "@/lib/eltern";
import { kiAnbieterLesen } from "@/lib/rechtliches";
import { tutorSpracheBereit } from "@/lib/tutor-sprache";
import { elternStimmenNichtZu, elternStimmenZu } from "./aktionen";

export const metadata: Metadata = { title: "Zustimmung der Eltern", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ token?: string; fertig?: string }> };

const ERGEBNIS: Record<string, { titel: string; text: string }> = {
  ja: {
    titel: "Danke, Ihre Zustimmung ist gespeichert ✓",
    text: "Ihr Kind kann die KI-Funktionen von Prepped ab sofort nutzen. Zurücknehmen geht jederzeit: Ihr Kind kann das unter „Mein Konto“, oder Sie schreiben uns (Kontakt im Impressum).",
  },
  nein: {
    titel: "Sie haben nicht zugestimmt",
    text: "Das ist in Ordnung. Ihr Kind kann Prepped weiter nutzen – nur ohne die KI-Funktionen. Ändern Sie Ihre Meinung, kann Ihr Kind Ihnen unter „Mein Konto“ eine neue Mail schicken.",
  },
  fehler: {
    titel: "Link ungültig",
    text: "Der Link ist abgelaufen oder wurde schon benutzt. Ihr Kind kann Ihnen unter „Mein Konto“ eine neue Mail schicken.",
  },
  bremse: { titel: "Zu viele Versuche", text: "Bitte warten Sie eine Viertelstunde und versuchen Sie es dann nochmal." },
};

/**
 * Etappe 4 (lib/eltern.ts): Ziel des Links aus der Mail an die Eltern – ohne Login (proxy.ts: öffentlich).
 * Das Öffnen allein stimmt NICHT zu (Mail-Scanner öffnen Links); erst der Knopf „Ich stimme zu“ (POST).
 */
export default async function ElternBestaetigenSeite({ searchParams }: Props) {
  const { token = "", fertig } = await searchParams;
  const ergebnis = fertig ? ERGEBNIS[fertig] : null;
  const link = !ergebnis && token ? await elternLinkLesen(token) : null;
  const [anbieter, sprache] = link ? await Promise.all([kiAnbieterLesen(), tutorSpracheBereit().catch(() => false)]) : [null, false];

  return (
    <main className="zentriert">
      <div className="ecke-rechts">
        <FarbmodusWahl />
      </div>
      <div className="karte-schmal stapel" style={{ maxWidth: 560 }} data-eltern-seite={ergebnis ? fertig : link ? "frage" : "ungueltig"}>
        <span className="tag">Eltern-Zustimmung</span>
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
            <h1>Darf {link.kind} die KI-Funktionen nutzen?</h1>
            <p>
              <b>{link.kind}</b> (Benutzername <span className="mono">{link.benutzername}</span>) lernt mit Prepped, einer Lernplattform für die Schule: Lernseiten,
              Lernkarten, Übungen und ein KI-Tutor, der bei Fragen zum Stoff hilft. Ihr Kind hat angegeben, noch nicht 14 Jahre alt zu sein. Nach dem
              Datenschutzrecht (DSGVO) brauchen wir deshalb Ihre Zustimmung, bevor es die KI-Funktionen nutzt.
            </p>
            <div className="hinweis stapel" style={{ gap: 6 }}>
              <b>Was an die KI geht</b>
              <span className="klein">
                Fragen an den Tutor, der Gesprächsverlauf, mitgeschickte Fotos, Antworten bei KI-Übungen und hochgeladene Unterlagen – jeweils mit dem passenden
                Lernstoff. Der Name Ihres Kindes wird nicht mitgeschickt. Die KI betreibt <b>{anbieter.name}</b>.
                {anbieter.usa
                  ? " Die Daten werden in den USA verarbeitet (abgesichert mit EU-Standardvertragsklauseln); laut Anbieter werden sie nicht zum Trainieren verwendet und nach spätestens 30 Tagen gelöscht."
                  : ""}
                {sprache ? " Sprachaufnahmen (wenn Ihr Kind mit dem Tutor spricht) gehen zum Abschreiben an ElevenLabs Inc. (USA) und werden nicht gespeichert." : ""}
              </span>
              <span className="klein">
                Ohne Zustimmung kann Ihr Kind alles andere weiter nutzen. Zurücknehmen geht jederzeit. Mehr in der{" "}
                <a href="/datenschutz" target="_blank" rel="noopener">
                  Datenschutzerklärung
                </a>
                .
              </span>
            </div>
            <div className="reihe" style={{ gap: 8 }}>
              <form action={elternStimmenZu}>
                <input type="hidden" name="token" value={token} />
                <button type="submit" className="knopf" id="eltern-ja">
                  Ich stimme zu
                </button>
              </form>
              <form action={elternStimmenNichtZu}>
                <input type="hidden" name="token" value={token} />
                <button type="submit" className="knopf geist" id="eltern-nein">
                  Ich stimme nicht zu
                </button>
              </form>
            </div>
          </>
        )}
        <Link href="/" className="leise klein" style={{ justifySelf: "start" }}>
          Was ist Prepped?
        </Link>
      </div>
    </main>
  );
}
