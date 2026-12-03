"use client";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import ErgebnisSammler from "@/components/bloecke/ErgebnisSammler";
import type { UebungsErgebnis } from "@/components/bloecke/uebung-kontext";
import { challengeAbgebenAktion, type AbgabeErgebnis } from "@/app/gruppen/challenge-aktionen";

/**
 * Etappe 5: Probetest-Seite mit ?challenge=ID. Wie die normale Seite (ErgebnisSammler → Fehlerheft), dazu oben die
 * Challenge-Leiste und unten „Ergebnis abgeben“. Gesammelt wird, was die Übungen nach „Prüfen“ melden (bei
 * Aufgaben: Lösung aufklappen und selbst einschätzen). Die Punkte rechnet der Server nach (lib/challenges.ts).
 */
export default function ChallengeProbetest({
  challenge,
  quelle,
  kiQuelle,
  beta = true,
  children,
}: {
  challenge: { id: number; titel: string; tage: number; laeuft: boolean; klasseId: number; gruppe: string; gruppenLink: string; mein: { prozent: number; versuche: number } | null };
  quelle: string | null;
  kiQuelle: string | null;
  /** false, wenn Challenges „Dauerhaft für alle“ sind (dann ohne „Beta“) */
  beta?: boolean;
  children: React.ReactNode;
}) {
  const ergebnisse = useRef(new Map<string, UebungsErgebnis>());
  const [runde, setRunde] = useState(0);
  const [laeuft, starten] = useTransition();
  const [ergebnis, setErgebnis] = useState<AbgabeErgebnis | null>(null);
  const [bestes, setBestes] = useState(challenge.mein);

  const abgeben = () => {
    // Varianten (Anpassen-Modus beim Rechnen) zählen nicht – nur die Aufgaben der Seite selbst
    const liste = [...ergebnisse.current.values()].filter((e) => !e.variante).map((e) => ({ blockId: e.blockId, nr: e.nr, deine: e.deine.slice(0, 2000), richtig: e.richtig }));
    if (!liste.length && !window.confirm("Du hast noch keine Aufgabe geprüft. Trotzdem abgeben (0 Punkte)?")) return;
    starten(async () => {
      const r = await challengeAbgebenAktion(challenge.id, liste);
      setErgebnis(r);
      if (r.ok && r.bestes !== undefined && r.versuche !== undefined) setBestes({ prozent: r.bestes, versuche: r.versuche });
    });
  };

  const nochmal = () => {
    ergebnisse.current = new Map();
    setErgebnis(null);
    setRunde((x) => x + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const ende = challenge.tage === 0 ? "endet heute" : challenge.tage === 1 ? "noch 1 Tag" : `noch ${challenge.tage} Tage`;
  return (
    <>
      <section className="panel stapel" style={{ gap: 6, marginBottom: 16 }} data-test="challenge-leiste">
        <div className="reihe" style={{ gap: 8 }}>
          <b>{challenge.titel}</b>
          {beta && <BetaAbzeichen titel="Neue Funktion: Challenges (noch im Test)" />}
          <span className="abzeichen">{challenge.laeuft ? ende : "vorbei"}</span>
        </div>
        <span className="leise klein">
          Challenge der Gruppe <Link href={`${challenge.gruppenLink}#challenges`}>{challenge.gruppe}</Link>.{" "}
          {challenge.laeuft
            ? "Bearbeite die Aufgaben und drück bei jeder Übung „Prüfen“ (bei Aufgaben: Lösung aufklappen und selbst einschätzen). Dann unten „Ergebnis abgeben“. Dein bestes Ergebnis zählt."
            : "Diese Challenge ist vorbei – du kannst den Probetest weiter üben, Ergebnisse zählen nicht mehr."}
        </span>
        {bestes && (
          <span className="klein" data-test="mein-bestes">
            Dein bestes Ergebnis: <b>{bestes.prozent} %</b> · {bestes.versuche === 1 ? "1 Versuch" : `${bestes.versuche} Versuche`}
          </span>
        )}
      </section>

      <ErgebnisSammler key={runde} quelle={quelle} kiQuelle={kiQuelle} weiter={(e) => ergebnisse.current.set(`${e.blockId}:${e.nr}`, e)}>
        {children}
      </ErgebnisSammler>

      {challenge.laeuft && (
        <section className="panel stapel" style={{ gap: 8, marginTop: 16 }} data-test="challenge-abgabe">
          {ergebnis?.ok ? (
            <>
              <b role="status" data-test="challenge-ergebnis">
                {ergebnis.punkte} von {ergebnis.max} Punkten ({ergebnis.prozent} %)
              </b>
              <span className="leise klein">
                {ergebnis.prozent === ergebnis.bestes ? "Das ist dein bestes Ergebnis in dieser Challenge." : `Dein bestes Ergebnis bleibt ${ergebnis.bestes} %.`} Falsches steht in deinem Fehlerheft.
              </span>
              <div className="reihe" style={{ gap: 8 }}>
                <button type="button" className="knopf klein" onClick={nochmal}>
                  Neuer Versuch
                </button>
                <Link href={`${challenge.gruppenLink}#challenges`} className="knopf geist klein">
                  Zur Rangliste
                </Link>
              </div>
            </>
          ) : (
            <>
              <button type="button" className="knopf" onClick={abgeben} disabled={laeuft} style={{ justifySelf: "start" }} data-test="challenge-abgeben">
                {laeuft ? "Wird ausgewertet …" : "Ergebnis abgeben"}
              </button>
              {ergebnis && !ergebnis.ok && (
                <p className="meldung fehler klein" role="status">
                  {ergebnis.text}
                </p>
              )}
            </>
          )}
        </section>
      )}
    </>
  );
}
