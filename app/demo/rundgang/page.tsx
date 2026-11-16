import type { Metadata } from "next";
import Rundgang from "../Rundgang";
import "../../landing.css";
import { nutzerLesen } from "@/lib/session";

export const metadata: Metadata = {
  title: { absolute: "So funktioniert Prepped" },
  description: "Von der Prüfung bis zur Note: Checkliste, Lernseiten, Lernkarten, Übungen, KI-Tutor und der Baukasten für Lehrkräfte.",
  robots: { index: true, follow: true },
};

/** Animierter Rundgang („Zeig mir, wie es geht“) – ohne Login. */
export default async function RundgangSeite() {
  // Eingeloggte haben schon die Leiste der App oben – dann keine zweite
  return <Rundgang angemeldet={Boolean(await nutzerLesen())} />;
}
