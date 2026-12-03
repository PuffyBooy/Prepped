import { redirect } from "next/navigation";
import Abgeschaltet from "@/components/Abgeschaltet";
import { funktionAn } from "@/lib/funktion-pflicht";

/** /baukasten: kurze Adresse für die Baukasten-Übersicht (/unterricht/stoff) – nur mit Schalter „stoff“ wie der Rest */
export default async function BaukastenStart() {
  if (!(await funktionAn("stoff"))) return <Abgeschaltet />;
  redirect("/unterricht/stoff");
}
