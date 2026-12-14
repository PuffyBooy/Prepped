import SeitenTour from "@/components/SeitenTour";
import { hinweisOffen } from "@/lib/start";
import type { Metadata } from "next";
import TutorAnsicht, { type TutorParams } from "./TutorAnsicht";
import { nutzerPflicht } from "@/lib/session";
import { schalterAn } from "@/lib/schalter";
import FrageEinsetzen from "@/components/mitdenken/FrageEinsetzen";

export const metadata: Metadata = { title: "Tutor" };

/**
 * frage: von der Sofort-Suche („Frag den Tutor“, Schalter „mitdenken“) oder von „Mit dem Tutor klären“ bei einer Lücke
 * (Schalter „erklaer_zurueck“) – steht dann im Eingabefeld, nicht abgeschickt
 */
type Props = { searchParams: Promise<TutorParams & { frage?: string | string[] }> };

/** Der große Tutor: Fragen zum ganzen eigenen Stoff, mit den bisherigen Gesprächen links. */
export default async function TutorSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const sp = await searchParams;
  const frage = (Array.isArray(sp.frage) ? sp.frage[0] : (sp.frage ?? "")).replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, 500);
  return (
    <>
      <TutorAnsicht ich={ich} sp={sp} />
      {frage && !ich.ansichtVon && ((await schalterAn("mitdenken", ich)) || (await schalterAn("erklaer_zurueck", ich))) && <FrageEinsetzen frage={frage} />}
      {(await hinweisOffen(ich, "tutor")) && <SeitenTour id="tutor" />}
    </>
  );
}
