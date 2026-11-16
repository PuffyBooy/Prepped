import type { Metadata } from "next";
import Demo from "./Demo";
import { nutzerLesen } from "@/lib/session";
import "../landing.css";

export const metadata: Metadata = {
  title: { absolute: "So funktioniert Prepped" },
  description: "Von der Prüfung bis zur Note: Checkliste, Lernseiten, Lernkarten, Übungen, KI-Tutor und der Baukasten für Lehrkräfte.",
  robots: { index: true, follow: true },
};

/** Öffentliche Demo – ohne Login, ohne echte Daten. */
export default async function DemoSeite() {
  // Eingeloggte haben schon die Leiste der App oben – dann keine zweite
  return <Demo angemeldet={Boolean(await nutzerLesen())} />;
}
