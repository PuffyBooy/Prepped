import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Heute from "./Heute";
import Landing from "./Landing";
import StrukturDaten from "./StrukturDaten";
import { aufraeumenWennFaellig } from "@/lib/aufraeumen";
import { nutzerLesen } from "@/lib/session";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import { startFragen } from "@/lib/faq";
import { oeffentlicheLage, startphaseOeffentlich } from "@/lib/oeffentlich";
import { istSchulInstallation } from "@/lib/schul-installation";
import { link } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { LANDING_TEXTE } from "./landing-texte";
import { HEUTE_TEXTE } from "./heute-texte";

/** Ohne Login ist „/“ die öffentliche Startseite – die darf in Suchmaschinen auftauchen. */
export async function generateMetadata(): Promise<Metadata> {
  const sprache = await spracheAktuell();
  if (istSchulInstallation() || (await nutzerLesen())) return { title: HEUTE_TEXTE[sprache].titel };
  const t = LANDING_TEXTE[sprache].meta;
  return oeffentlicheSeite({
    titel: t.titel,
    // Vorlage ohne „Challenges mit Freund:innen“ – Suchmaschinen zeigen höchstens ~160 Zeichen (app/landing-texte.ts)
    beschreibung: `${t.beschreibung}${(await startphaseOeffentlich()) ? t.startphase : ""}`,
    pfad: "/",
    sprache,
  });
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Nach dem Login: „Heute“ – was gerade wichtig ist. Ohne Login: die öffentliche Startseite. */
export default async function Startseite({ searchParams }: Props) {
  const nutzer = await nutzerLesen();
  if (!nutzer) {
    // Schul-Installation: keine öffentliche Startseite (proxy.ts schickt schon vorher zum Login)
    if (istSchulInstallation()) redirect("/login");
    const sprache = await spracheAktuell();
    const lage = await oeffentlicheLage();
    const fragen = startFragen(lage, sprache);
    return (
      <>
        <StrukturDaten fragen={fragen} pfad={link(sprache, "/")} sprache={sprache} mitMarke />
        <Landing lage={lage} fragen={fragen} sprache={sprache} />
      </>
    );
  }
  // früher war der Tutor die Startseite – alte Links (/?chat=12, /?neu=1&fach=…) führen jetzt zu /tutor
  const sp = await searchParams;
  const alt = new URLSearchParams();
  for (const k of ["chat", "neu", "fach"]) if (typeof sp[k] === "string") alt.set(k, sp[k]);
  if (alt.size) redirect(`/tutor?${alt}`);
  aufraeumenWennFaellig();
  return <Heute ich={nutzer} tourZeigen={sp.tour === "1"} />;
}
