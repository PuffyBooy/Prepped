import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Heute from "./Heute";
import { aufraeumenWennFaellig } from "@/lib/aufraeumen";
import { nutzerLesen } from "@/lib/session";

/** Sacré Coeur hat keine öffentliche Startseite (die ist auf prepped.at): „/“ ist nur „Heute“ nach dem Login. */
export const metadata: Metadata = { title: "Heute" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Nach dem Login: „Heute“ – was gerade wichtig ist. Ohne Login: zum Login (das macht schon proxy.ts, hier nur zur Sicherheit). */
export default async function Startseite({ searchParams }: Props) {
  const nutzer = await nutzerLesen();
  if (!nutzer) redirect("/login");
  // früher war der Tutor die Startseite – alte Links (/?chat=12, /?neu=1&fach=…) führen jetzt zu /tutor
  const sp = await searchParams;
  const alt = new URLSearchParams();
  for (const k of ["chat", "neu", "fach"]) if (typeof sp[k] === "string") alt.set(k, sp[k]);
  if (alt.size) redirect(`/tutor?${alt}`);
  aufraeumenWennFaellig();
  return <Heute ich={nutzer} tourZeigen={sp.tour === "1"} />;
}
