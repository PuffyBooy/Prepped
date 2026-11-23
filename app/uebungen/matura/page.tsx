import type { Metadata } from "next";
import Link from "next/link";
import { budgetStand } from "@/lib/ki-bau";
import { MATURA_FAECHER, MATURA_LINK } from "@/lib/matura";
import { nutzerPflicht } from "@/lib/session";
import MaturaFormular from "./MaturaFormular";
import { FORMELSAMMLUNG } from "@/lib/formelsammlung";
import SeitenTour from "@/components/SeitenTour";
import { hinweisOffen } from "@/lib/start";

export const metadata: Metadata = { title: "Matura-Training" };

/** Matura-Training: Aufgaben im Format der standardisierten Matura (SRDP), von der KI neu gebaut */
export default async function MaturaSeite() {
  const ich = await nutzerPflicht();
  const budget = await budgetStand(ich);
  const gesperrt = ich.demo ? "In der Demo geht das nicht – an eurer Schule schon." : ich.ansichtVon ? "Beim „Als Nutzer ansehen“ geht das nicht." : !budget.aktiv ? budget.grund : null;
  return (
    <main className="seite" style={{ maxWidth: 760 }}>
      <Link href="/uebungen" className="knopf geist klein" style={{ justifySelf: "start" }}>
        ← Üben
      </Link>
      <header className="stapel" style={{ gap: 6 }}>
        <h1>Matura-Training</h1>
        <p className="lead">Aufgaben wie bei der Matura – in den echten Formaten, aber jedes Mal neu. Am besten im Prüfungsmodus mit Uhr.</p>
      </header>
      {gesperrt ? (
        <p className="panel meldung fehler">{gesperrt}</p>
      ) : (
        <MaturaFormular
          faecher={MATURA_FAECHER.map((f) => ({
            id: f.id,
            name: f.name,
            kurz: f.kurz,
            teile: f.teile.map((t) => ({ id: t.id, name: t.name, minuten: t.minuten })),
            bereiche: f.bereiche ?? [],
            niveaus: f.niveaus ?? [],
            thema: f.thema ?? null,
          }))}
        />
      )}
      <section className="panel stapel" style={{ gap: 6 }}>
        <h2 style={{ fontSize: 20 }}>Echte Matura-Aufgaben</h2>
        <p className="leise klein" style={{ margin: 0 }}>
          Die Aufgaben und Lösungen der bisherigen Matura-Termine gibt es frei beim Bildungsministerium. Die KI hier baut neue Aufgaben im selben Format – sie
          kann Fehler enthalten. Im Zweifel mit den offiziellen Lösungen oder deiner Lehrkraft vergleichen.
        </p>
        <a href={MATURA_LINK} target="_blank" rel="noopener noreferrer" className="knopf geist klein" style={{ justifySelf: "start" }}>
          matura.gv.at öffnen ↗
        </a>
      </section>
      <section className="panel stapel matura-formeln" style={{ gap: 6 }}>
        <h2 style={{ fontSize: 20 }}>📐 Formelsammlung (Mathematik)</h2>
        <p className="leise klein" style={{ margin: 0 }}>
          Die offizielle Formelsammlung (Stand {FORMELSAMMLUNG.stand}) darfst du bei der Matura verwenden – also auch beim Üben. Die Aufgaben hier verwenden ihre
          Schreibweise.
        </p>
        <Link href="/formelsammlung" className="knopf geist klein" style={{ justifySelf: "start" }}>
          Zur Formelsammlung
        </Link>
      </section>
      {!gesperrt && (await hinweisOffen(ich, "matura")) && <SeitenTour id="matura" />}
    </main>
  );
}
