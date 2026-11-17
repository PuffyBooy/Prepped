import type { Metadata } from "next";
import Landing from "./Landing";
import StartLeiste from "./StartLeiste";
import TutorAnsicht, { type TutorParams } from "./tutor/TutorAnsicht";
import { aufraeumenWennFaellig } from "@/lib/aufraeumen";
import { nutzerLesen } from "@/lib/session";

/** Ohne Login ist „/“ die öffentliche Startseite – die darf in Suchmaschinen auftauchen. */
export async function generateMetadata(): Promise<Metadata> {
  if (await nutzerLesen()) return {};
  return {
    title: { absolute: "Prepped – Lernplattform für Schulen" },
    description: "Checkliste zur nächsten Prüfung, Lernseiten, Lernkarten, Übungen, Probetests und ein KI-Tutor, der nur euren Stoff kennt.",
    robots: { index: true, follow: true },
  };
}

type Props = { searchParams: Promise<TutorParams> };

/** Nach dem Login: der große Tutor, darüber eine Zeile mit Fristen und Prüfungen. Ohne Login: die öffentliche Startseite. */
export default async function Startseite({ searchParams }: Props) {
  const nutzer = await nutzerLesen();
  if (!nutzer) return <Landing />;
  aufraeumenWennFaellig();
  return <TutorAnsicht ich={nutzer} sp={await searchParams} oben={<StartLeiste ich={nutzer} />} />;
}
