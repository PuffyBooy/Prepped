import type { Metadata } from "next";
import Link from "next/link";
import { budgetStand } from "@/lib/ki-bau";
import { MATURA_FAECHER, MATURA_LINK } from "@/lib/matura";
import { nutzerPflicht } from "@/lib/session";
import MaturaFormular from "./MaturaFormular";
import PlusAbzeichen from "@/components/PlusAbzeichen";
import PlusSperre from "@/components/PlusSperre";
import { plusAnzeige } from "@/lib/plaene";
import { FORMELSAMMLUNG } from "@/lib/formelsammlung";
import SeitenTour from "@/components/SeitenTour";
import { hinweisOffen } from "@/lib/start";

export const metadata: Metadata = { title: "Matura-Training" };

/** Matura-Training: Aufgaben im Format der standardisierten Matura (SRDP), von der KI neu gebaut */
export default async function MaturaSeite() {
  const ich = await nutzerPflicht();
  const [budget, plus] = await Promise.all([budgetStand(ich), plusAnzeige(ich)]);
  const gesperrt = ich.demo ? "In der Demo geht das nicht – an eurer Schule schon." : ich.ansichtVon ? "Beim „Als Nutzer ansehen“ geht das nicht." : !budget.aktiv ? budget.grund : null;
  const links = (
    <>
      <section className="rand-karte">
        <h4>Echte Matura-Aufgaben</h4>
        <p className="leise klein" style={{ margin: 0 }}>
          Die Aufgaben und Lösungen der bisherigen Matura-Termine gibt es frei beim Bildungsministerium. Die KI hier baut neue Aufgaben im selben Format – sie
          kann Fehler enthalten. Im Zweifel mit den offiziellen Lösungen oder deiner Lehrkraft vergleichen.
        </p>
        <a href={MATURA_LINK} target="_blank" rel="noopener noreferrer" className="lern-link">
          <span className="sym" aria-hidden>
            ☑
          </span>
          <span>
            <b>Frühere Termine</b>
            <small>matura.gv.at öffnen ↗</small>
          </span>
        </a>
      </section>
      <section className="rand-karte matura-formeln">
        <h4>Formelsammlung (Mathematik)</h4>
        <p className="leise klein" style={{ margin: 0 }}>
          Die offizielle Formelsammlung (Stand {FORMELSAMMLUNG.stand}) darfst du bei der Matura verwenden – also auch beim Üben. Die Aufgaben hier verwenden ihre
          Schreibweise.
        </p>
        <Link href="/formelsammlung" className="lern-link">
          <span className="sym" aria-hidden>
            ∑
          </span>
          <span>
            <b>Zur Formelsammlung</b>
            <small>zum Nachschlagen</small>
          </span>
        </Link>
      </section>
    </>
  );
  return (
    <main className="lern-seite matura-seite">
      <nav className="matura-weg" aria-label="Weg">
        <Link href="/uebungen" className="knopf geist klein">
          ← Üben
        </Link>
        <span className="trenn" aria-hidden>
          /
        </span>
        <b>Matura-Training</b>
      </nav>
      <header className="kopfteil matura-kopf">
        <div>
          <span className="kicker">
            <span className="fach-punkt" aria-hidden style={{ background: "var(--ink)" }} />
            <b>Matura</b> · Training
          </span>
          <h1>Matura-Training {plus.plus.matura && <PlusAbzeichen titel={plus.titel} />}</h1>
          <p className="vorspann">Aufgaben wie bei der Matura – in den echten Formaten, aber jedes Mal neu. Am besten im Prüfungsmodus mit Uhr.</p>
        </div>
        <p className="matura-band">
          <span className="stempel">Übung</span>keine offizielle Matura-Aufgabe
        </p>
      </header>
      {gesperrt ? (
        <>
          <p className="panel meldung fehler">{gesperrt}</p>
          <div className="matura-raster">
            <div />
            <aside className="rand">{links}</aside>
          </div>
        </>
      ) : (
        <PlusSperre funktion="matura" erlaubt={plus.frei.matura} titel={plus.titel}>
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
          rand={links}
        />
        </PlusSperre>
      )}
      {!gesperrt && plus.frei.matura && (await hinweisOffen(ich, "matura")) && <SeitenTour id="matura" />}
    </main>
  );
}
