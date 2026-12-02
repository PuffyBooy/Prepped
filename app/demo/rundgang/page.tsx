import type { Metadata } from "next";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import Rundgang from "../Rundgang";
import "../../landing.css";
import { notFound } from "next/navigation";
import { nutzerLesen } from "@/lib/session";
import { demoAn } from "@/lib/oeffentlich";

export const metadata: Metadata = oeffentlicheSeite({
  titel: "So funktioniert Prepped",
  beschreibung: "Von der Prüfung bis zur Note: Checkliste, Lernseiten, Lernkarten, Übungen, KI-Tutor und der Baukasten für Lehrkräfte.",
  pfad: "/demo/rundgang",
});

/** Animierter Rundgang („Zeig mir, wie es geht“) – ohne Login. */
export default async function RundgangSeite() {
  if (!(await demoAn())) notFound();
  // Eingeloggte haben schon die Leiste der App oben – dann keine zweite
  return <Rundgang angemeldet={Boolean(await nutzerLesen())} />;
}
