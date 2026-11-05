import Link from "next/link";
import { faecherLesen } from "@/lib/inhalte";
import { nutzerPflicht } from "@/lib/session";

/** Startseite nach dem Login: eine Kachel pro Fach. */
export default async function Startseite() {
  const nutzer = await nutzerPflicht();
  const faecher = await faecherLesen({ auchUnsichtbare: nutzer.rolle === "admin" });

  return (
    <main className="seite">
      <header>
        <h1>Was lernen wir heute?</h1>
        <p className="lead">Wähle ein Fach. Die aktuelle Schularbeit steht jeweils ganz oben.</p>
      </header>

      {faecher.length === 0 ? (
        <p className="panel leise">Hier gibt es noch keine Themen.</p>
      ) : (
        <div className="kacheln">
          {faecher.map((fach) => {
            const aktuell = fach.themen.filter((t) => t.aktuelleSchularbeit && t.sichtbar);
            return (
              <Link key={fach.slug} href={`/${fach.slug}`} className="kachel">
                <span className="symbol" aria-hidden>
                  {fach.symbol ?? fach.name.charAt(0)}
                </span>
                <h2>{fach.name}</h2>
                <span className="leise klein">
                  {fach.themen.length} {fach.themen.length === 1 ? "Thema" : "Themen"}
                </span>
                {aktuell.map((t) => (
                  <span key={t.id} className="abzeichen">
                    Schularbeit: {t.titel}
                  </span>
                ))}
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
