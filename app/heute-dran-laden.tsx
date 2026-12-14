import "server-only";
/**
 * „Dranbleiben“ auf „Heute“ (nur Schüler:innen, nicht beim „Ansehen als“ – privat): lädt, was die drei Schalter brauchen,
 * und baut das Band unter dem Gruß.
 *   zeit_plan    → „Wie viel Zeit hast du heute?“ + Plan (app/ZeitPlan.tsx, lib/zeit-plan.ts)
 *   bereit_tests → „Bereit für die Tests“ (lib/bereit-tests.ts) – nur, wenn Prüfungen anstehen
 *   wochenziel   → „Wochenziel“ (lib/wochenziel.ts)
 * Anordnung: der Plan links (breit), die zwei Karten rechts; ohne Plan stehen die zwei Karten nebeneinander.
 * Solange „Erste Schritte“ fast alles offen hat (neues Konto), gibt es keinen Plan – dafür sind die Schritte da.
 */
import { cookies } from "next/headers";
import { bereitschaftLesen } from "@/lib/bereit-tests";
import { planBausteineLesen, wochenStandLesen, type PlanEingabe } from "@/lib/dranbleiben-heute";
import { istBeta, schalterAn } from "@/lib/schalter";
import type { AktuellerNutzer } from "@/lib/session";
import type { Sprache } from "@/lib/sprache";
import { heuteInWien } from "@/lib/zeit";
import { alleZeitPlaene, istZeitStufe, ZEIT_COOKIE, ZEIT_VORGABE } from "@/lib/zeit-plan";
import { BereitKarte, WochenzielKarte } from "./HeuteDranKarten";
import ZeitPlan from "./ZeitPlan";

export async function heuteDranLaden(ich: AktuellerNutzer, d: Omit<PlanEingabe, "fehlerheft" | "training" | "vokabeln"> & { sprache: Sprache; neuesKonto: boolean }): Promise<React.ReactNode> {
  if (ich.rolle !== "mitglied" || ich.ansichtVon) return null;
  const [planAn, bereitAn, wocheAn] = await Promise.all([schalterAn("zeit_plan", ich), schalterAn("bereit_tests", ich), schalterAn("wochenziel", ich)]);
  if (!planAn && !bereitAn && !wocheAn) return null;
  const [plaene, bereit, woche, beta] = await Promise.all([
    planAn && !d.neuesKonto
      ? Promise.all([schalterAn("fehlerheft", ich), schalterAn("fehler_training", ich), schalterAn("sprachen_trainer", ich)]).then(([fehlerheft, training, vokabeln]) =>
          planBausteineLesen(ich.id, { ...d, fehlerheft, training, vokabeln }).then(alleZeitPlaene),
        )
      : null,
    bereitAn && d.kommend.length ? bereitschaftLesen(ich.id, d.kommend) : null,
    wocheAn ? wochenStandLesen(ich.id) : null,
    Promise.all([istBeta("zeit_plan"), istBeta("bereit_tests"), istBeta("wochenziel")]),
  ]);
  const rechts =
    bereit?.length || woche ? (
      <>
        {bereit && bereit.length > 0 && <BereitKarte liste={bereit} sprache={d.sprache} beta={beta[1]} />}
        {woche && <WochenzielKarte stand={woche} sprache={d.sprache} beta={beta[2]} aendern={!ich.demo} />}
      </>
    ) : null;
  const gewaehlt = (await cookies()).get(ZEIT_COOKIE)?.value;
  const start = istZeitStufe(gewaehlt) ? (Number(gewaehlt) as 10 | 25 | 60) : ZEIT_VORGABE;
  if (plaene && plaene[25].length >= 2) return <ZeitPlan plaene={plaene} start={start} heute={heuteInWien()} beta={beta[0]} rechts={rechts} />;
  return rechts ? <div className="dran-band dran-nur-karten">{rechts}</div> : null;
}
