import type { Metadata } from "next";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import { spracheAktuell } from "@/lib/sprache-server";
import Rundgang from "../Rundgang";
import { TEXTE } from "../texte";
import "../../landing.css";
import { nutzerLesen } from "@/lib/session";

export async function generateMetadata(): Promise<Metadata> {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].tour.meta;
  return oeffentlicheSeite({ titel: t.titel, beschreibung: t.beschreibung, pfad: "/demo/rundgang", sprache });
}

/** Animierter Rundgang („Zeig mir, wie es geht“) – ohne Login. */
export default async function RundgangSeite() {
  // Eingeloggte haben schon die Leiste der App oben – dann keine zweite
  return <Rundgang angemeldet={Boolean(await nutzerLesen())} />;
}
