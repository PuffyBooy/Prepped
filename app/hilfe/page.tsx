import type { Metadata } from "next";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import HilfeListe from "./HilfeListe";
import { HILFE, HILFE_GRUPPEN, hilfeGruppenFuer } from "@/lib/hilfe";
import { nutzerLesen } from "@/lib/session";

export const metadata: Metadata = oeffentlicheSeite({
  titel: "Hilfe · Prepped",
  beschreibung: "Kurze Anleitungen zu Prepped: Lernseiten, Lernkarten, Übungen, Probetests, KI-Tutor und – für Lehrkräfte – Material hochladen und freigeben.",
  pfad: "/hilfe",
});

/** Hilfe: kurze Anleitungen, mit Suche. Auch ohne Login lesbar (z. B. bei Problemen mit der Anmeldung). */
export default async function HilfeSeite() {
  const ich = await nutzerLesen();
  const gruppen = ich ? hilfeGruppenFuer(ich.rolle) : (["schueler", "lehrkraft"] as const);
  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <span className="tag">Hilfe</span>
        <h1>Wie geht das?</h1>
        <p className="lead">Kurze Anleitungen zu allem in Prepped. Nichts gefunden? Frag den Tutor – er kennt Prepped auch.</p>
      </header>
      <HilfeListe artikel={HILFE.filter((a) => (gruppen as readonly string[]).includes(a.gruppe))} gruppen={gruppen.map((g) => ({ id: g, name: HILFE_GRUPPEN[g] }))} />
    </main>
  );
}
