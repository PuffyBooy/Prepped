import type { Metadata } from "next";
import Link from "next/link";
import { NeuesThema } from "./ThemaFormulare";
import { faecherLesen, fachNamen } from "@/lib/inhalte";
import { budgetStand, dollar } from "@/lib/ki-bau";
import { kurseDerLehrkraft, themaInfosLesen, themenZuweisungen } from "@/lib/kurse";
import { lehrkraftPflicht } from "@/lib/session";
import { heuteInWien } from "@/lib/zeit";

export const metadata: Metadata = { title: "Mein Stoff" };

/** Übersicht für Lehrkräfte: eigene Themen, neues Thema anlegen, KI-Budget, Material. */
export default async function StoffUebersicht() {
  const ich = await lehrkraftPflicht();
  const [faecher, namen, infos, zuweisungen, budget] = await Promise.all([
    faecherLesen({ auchUnsichtbare: true }),
    fachNamen(),
    themaInfosLesen(),
    themenZuweisungen(),
    budgetStand(ich),
  ]);
  const kurse = await kurseDerLehrkraft(ich, namen);
  const kursName = new Map(kurse.map((k) => [k.id, k.anzeige]));
  const meine = faecher
    .map((f) => ({ ...f, themen: f.themen.filter((t) => ich.rolle === "admin" || infos.get(t.id)?.besitzerId === ich.id) }))
    .filter((f) => f.themen.length > 0);

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <Link href="/unterricht" className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← Unterricht
        </Link>
        <span className="tag">Baukasten</span>
        <h1>Mein Stoff</h1>
        <p className="lead">Themen, Material und Lernseiten – selbst gebaut oder mit KI.</p>
      </header>

      <nav className="sprung-nav" aria-label="Bereiche">
        <a href="#themen">Meine Themen</a>
        <a href="#neu">Neues Thema</a>
        <Link href="/unterricht/material">Mediathek</Link>
        <Link href="/unterricht/einreichungen">Einreichungen von Schülern</Link>
      </nav>

      <section className="panel reihe" style={{ justifyContent: "space-between" }}>
        <span>
          <b>Viel Material auf einmal?</b> <span className="leise">Mitschriften, PDFs, Fotos: die KI erkennt Fach und Themen und baut Seiten als Entwurf.</span>
        </span>
        <Link href="/unterricht/stoff/hochladen" className="knopf">
          Stoff hochladen – die KI macht Themen daraus
        </Link>
      </section>

      <section className="panel reihe" style={{ justifyContent: "space-between" }}>
        <span>
          <b>KI-Seitenbau:</b>{" "}
          {budget.aktiv ? (
            budget.budget === null ? (
              <>diesen Monat {dollar(budget.verbraucht)} verbraucht (Admin: ohne Limit)</>
            ) : (
              <>
                {dollar(budget.verbraucht)} von {dollar(budget.budget)} diesen Monat verbraucht
              </>
            )
          ) : (
            <span className="leise">{budget.grund}</span>
          )}
        </span>
        {budget.budget !== null && budget.budget > 0 && <progress max={budget.budget} value={Math.min(budget.verbraucht, budget.budget)} style={{ width: 180 }} />}
      </section>

      <section id="themen" className="stapel einstellung-bereich">
        <h2>{ich.rolle === "admin" ? "Alle Themen" : "Meine Themen"}</h2>
        {meine.length === 0 ? (
          <p className="panel leise">Du hast noch keine Themen. Leg unten eins an – oder der Admin ordnet dir bestehenden Stoff zu.</p>
        ) : (
          meine.map((f) => (
            <div key={f.slug} className="stapel" style={{ gap: 8 }}>
              <h3 className="ordner-titel">{f.name}</h3>
              <ul className="seiten-liste">
                {f.themen.map((t) => (
                  <li key={t.id}>
                    <div className="titel">
                      <Link href={`/unterricht/stoff/thema/${t.id}`}>
                        <b>{t.titel}</b>
                      </Link>
                      <span className="leise klein">
                        {t.bereiche.length} {t.bereiche.length === 1 ? "Seite" : "Seiten"}
                        {t.quelle === "datei" ? " · aus Dateien" : ""}
                        {!t.sichtbar ? " · Entwurf" : ""}
                      </span>
                    </div>
                    {(zuweisungen.get(t.id) ?? []).map((kid) => (
                      <span key={kid} className="abzeichen grau">
                        {kursName.get(kid) ?? `Kurs ${kid}`}
                      </span>
                    ))}
                    {(zuweisungen.get(t.id) ?? []).length === 0 && !infos.get(t.id)?.fuerAlle && infos.get(t.id)?.besitzerId && (
                      <span className="abzeichen grau" title="Schüler sehen es erst, wenn es einem Kurs zugewiesen ist">
                        noch keinem Kurs zugewiesen
                      </span>
                    )}
                    <Link className="knopf klein" href={`/unterricht/stoff/thema/${t.id}`}>
                      Bearbeiten
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </section>

      <section id="neu" className="panel einstellung-bereich">
        <h2>Neues Thema</h2>
        <NeuesThema
          faecher={[...namen].map(([slug, name]) => ({ slug, name })).sort((a, b) => a.name.localeCompare(b.name, "de"))}
          kurse={kurse.map((k) => ({ id: k.id, name: k.anzeige, fach: k.fach }))}
          heute={heuteInWien()}
        />
      </section>
    </main>
  );
}
