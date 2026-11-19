import SeitenTour from "@/components/SeitenTour";
import { hinweisOffen } from "@/lib/start";
import type { Metadata } from "next";
import TutorAnsicht, { type TutorParams } from "./TutorAnsicht";
import { nutzerPflicht } from "@/lib/session";

export const metadata: Metadata = { title: "Tutor" };

type Props = { searchParams: Promise<TutorParams> };

/** Der große Tutor: Fragen zum ganzen eigenen Stoff, mit den bisherigen Gesprächen links. */
export default async function TutorSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  return (
    <>
      <TutorAnsicht ich={ich} sp={await searchParams} />
      {(await hinweisOffen(ich, "tutor")) && <SeitenTour id="tutor" />}
    </>
  );
}
