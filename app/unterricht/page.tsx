import { inhaltOptionen } from "@/lib/zugang";
import type { Metadata } from "next";
import Link from "next/link";
import KlasseAnlegen from "./KlasseAnlegen";
import { offeneEinreichungen } from "@/lib/einreichungen";
import { faecherLesen } from "@/lib/inhalte";
import { klassenDerLehrkraft } from "@/lib/klassen";
import { beispielkursAnlegenAktion } from "./beispiel-aktionen";
import { beispielkursVon } from "@/lib/beispielkurs";
import { kurseDerLehrkraft, themaInfosLesen, themenZuweisungen } from "@/lib/kurse";
import { lehrkraftPflicht } from "@/lib/session";

export const metadata: Metadata = { title: "Unterricht" };

/** Startseite für Lehrkräfte: Kurse, Klassen, eigener Stoff, Einladungen. */
export default async function UnterrichtSeite() {
  const ich = await lehrkraftPflicht();
  // Demo: nur der allgemeine Stoff (nichts, was Lehrkräfte selbst angelegt haben)
  const faecher = await faecherLesen(ich.demo ? await inhaltOptionen(ich) : { auchUnsichtbare: true });
  const namen = new Map(faecher.map((f) => [f.slug, f.name]));
  const [kurse, klassen, infos, zuweisungen, offen] = await Promise.all([
    kurseDerLehrkraft(ich, namen),
    klassenDerLehrkraft(ich),
    themaInfosLesen(),
    themenZuweisungen(),
    offeneEinreichungen(ich),
  ]);
  const meinStoff = faecher.flatMap((f) => f.themen.filter((t) => infos.get(t.id)?.besitzerId === ich.id).map((t) => ({ ...t, fachName: f.name })));
  const kursName = new Map(kurse.map((k) => [k.id, k.anzeige]));
  // Eine Lehrkraft kann beliebig viele Fächer und Klassen haben – jeder Kurs ist ein Fach in einer (oder mehreren) Klassen
  const meineFaecher = [...new Set(kurse.map((k) => namen.get(k.fach) ?? k.fach))].sort((a, b) => a.localeCompare(b, "de"));
  const meineKlassen = [...new Set([...kurse.flatMap((k) => k.klassen.map((x) => x.name)), ...klassen.map((k) => k.name)])].sort((a, b) =>
    a.localeCompare(b, "de", { numeric: true }),
  );

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <span className="tag">{ich.rolle === "admin" ? "Admin · alle Kurse" : "Lehrkraft"}</span>
        <h1>Unterricht</h1>
        <p className="lead">Kurse, Klassen, Stoff und Abgaben.</p>
        {ich.rolle !== "admin" && meineFaecher.length > 0 && (
          <p className="reihe klein" style={{ gap: 6 }}>
            <span className="leise">Du unterrichtest</span>
            {meineFaecher.map((f) => (
              <span key={f} className="abzeichen">
                {f}
              </span>
            ))}
            <span className="leise">in</span>
            {meineKlassen.map((k) => (
              <span key={k} className="abzeichen gruen">
                {k}
              </span>
            ))}
          </p>
        )}
      </header>

      <nav className="sprung-nav" aria-label="Bereiche">
        <a href="#kurse">Kurse</a>
        <a href="#klassen">Klassen</a>
        <a href="#stoff">Mein Stoff</a>
        <Link href="/unterricht/termine">Termine</Link>
        <Link href="/unterricht/material">Material</Link>
        <Link href="/unterricht/einreichungen">Einreichungen{offen > 0 ? ` (${offen})` : ""}</Link>
        <Link href="/unterricht/rueckmeldungen">Wünsche &amp; Fragen</Link>
        <Link href="/unterricht/texte">Texte</Link>
        <Link href="/unterricht/einladungen">Einladungen</Link>
      </nav>

      <section id="kurse" className="stapel einstellung-bereich">
        <div className="reihe" style={{ justifyContent: "space-between" }}>
          <h2>Kurse</h2>
          <Link href="/unterricht/kurs-neu" className="knopf klein">
            + Kurs anlegen
          </Link>
        </div>
        {!ich.demo && !ich.ansichtVon && !(await beispielkursVon(ich.id)) && (
          <form action={beispielkursAnlegenAktion} className="panel beispiel-hinweis">
            <span>
              🧪 <b>Erst mal ausprobieren?</b> Ein Beispielkurs mit erfundenen Schüler:innen, Aufgabenblättern und Abgaben – echte Schüler:innen sehen
              nichts davon. Löschen geht mit einem Klick.
            </span>
            <button type="submit" className="knopf geist klein">
              Beispielkurs anlegen
            </button>
          </form>
        )}
        {kurse.length === 0 ? (
          <p className="panel leise">
            Noch keine Kurse. Ein Kurs ist ein Fach in einer Klasse, z. B. „Mathematik 8a“. Du kannst so viele Kurse anlegen, wie du Fächer und Klassen hast.
          </p>
        ) : (
          <ul className="klassen-liste">
            {kurse.map((k) => (
              <li key={k.id}>
                <Link href={`/unterricht/kurs/${k.id}`} className="panel klassen-karte">
                  <b>{k.anzeige}</b>
                  <span className="leise klein">
                    {k.themen.length} {k.themen.length === 1 ? "Thema" : "Themen"}
                    {ich.rolle === "admin" ? ` · ${k.lehrkraefte.map((l) => l.name).join(", ") || "ohne Lehrkraft"}` : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="klassen" className="stapel einstellung-bereich">
        <h2>Klassen</h2>
        <p className="leise klein">Klassen, die du verwaltest (Schüler, Klassen-Code, neues Schuljahr).</p>
        {klassen.length === 0 ? (
          <p className="panel leise">Du verwaltest noch keine Klasse.</p>
        ) : (
          <ul className="klassen-liste">
            {klassen.map((k) => (
              <li key={k.id}>
                <Link href={`/unterricht/${k.id}`} className="panel klassen-karte">
                  <b>{k.name}</b>
                  <span className="leise klein">
                    {k.schuljahr ? `${k.schuljahr} · ` : ""}
                    {k.schueler} Schüler
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <details className="aufklapp">
          <summary className="knopf geist">+ Neue Klasse</summary>
          <KlasseAnlegen />
        </details>
      </section>

      <section id="stoff" className="panel einstellung-bereich">
        <div className="reihe" style={{ justifyContent: "space-between" }}>
          <h2>Mein Stoff</h2>
          <Link href="/unterricht/stoff" className="knopf klein">
            Stoff bearbeiten · Baukasten
          </Link>
        </div>
        <p className="leise klein">
          Stoff, der dir gehört. Im Baukasten legst du Themen an, lädst Material hoch und baust Lernseiten – selbst oder mit der KI. Zuweisen kannst
          du den Stoff auf der Seite eines Kurses.
        </p>
        {offen > 0 && (
          <p className="meldung ok klein">
            <Link href="/unterricht/einreichungen">{offen} neue Einreichung{offen === 1 ? "" : "en"} von Schülern ansehen →</Link>
          </p>
        )}
        {meinStoff.length === 0 ? (
          <p className="leise">Dir ist noch kein Stoff zugeordnet.{ich.rolle === "admin" ? " Zuordnen: Admin → Stoff." : " Der Admin ordnet ihn dir zu."}</p>
        ) : (
          <ul className="stapel" style={{ gap: 6, listStyle: "none", margin: 0, padding: 0 }}>
            {meinStoff.map((t) => (
              <li key={t.id} className="reihe" style={{ gap: 8 }}>
                <Link href={`/unterricht/stoff/thema/${t.id}`}>{t.titel}</Link>
                <span className="leise klein">{t.fachName}</span>
                {(zuweisungen.get(t.id) ?? []).map((kid) => (
                  <span key={kid} className="abzeichen grau">
                    {kursName.get(kid) ?? `Kurs ${kid}`}
                  </span>
                ))}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
