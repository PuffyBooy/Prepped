import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fachLesen, themenLesen, type Thema } from "@/lib/inhalte";
import { nutzerPflicht } from "@/lib/session";
import { datumKurz } from "@/lib/zeit";

type Props = { params: Promise<{ fach: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const fach = await fachLesen((await params).fach);
  return { title: fach?.name ?? "Fach" };
}

/**
 * Ein Fach: die aktuelle(n) Schularbeit(en) groß oben, darunter ältere Themen.
 * Jedes Thema hat Bereiche (Kompletter Stoff, Lernkarten, Übungen …).
 */
export default async function FachSeite({ params }: Props) {
  const nutzer = await nutzerPflicht();
  const { fach: fachSlug } = await params;
  const fach = await fachLesen(fachSlug);
  if (!fach) notFound();
  const themen = await themenLesen(fach.slug, { auchUnsichtbare: nutzer.rolle === "admin" });
  if (themen.length === 0 && nutzer.rolle !== "admin") notFound();

  const aktuell = themen.filter((t) => t.aktuelleSchularbeit);
  const weitere = themen.filter((t) => !t.aktuelleSchularbeit);

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <Link href="/" className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← Alle Fächer
        </Link>
        <h1>{fach.name}</h1>
      </header>

      {aktuell.map((t) => (
        <ThemaKarte key={t.id} fach={fach.slug} thema={t} gross />
      ))}

      {weitere.length > 0 && (
        <section className="stapel">
          <h2>{aktuell.length > 0 ? "Frühere Themen" : "Themen"}</h2>
          <div className="themen">
            {weitere.map((t) => (
              <ThemaKarte key={t.id} fach={fach.slug} thema={t} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

/** Ein Thema als Karte. Die Bereiche sind direkt anklickbar. */
function ThemaKarte({ fach, thema, gross = false }: { fach: string; thema: Thema; gross?: boolean }) {
  return (
    <section className={`thema-karte${gross ? " gross" : ""}`}>
      <Link href={`/${fach}/${thema.slug}`} className="thema-karte-kopf">
        <div className="reihe" style={{ gap: 8 }}>
          {thema.aktuelleSchularbeit && <span className="abzeichen">Aktuelle Schularbeit</span>}
          {!thema.sichtbar && <span className="abzeichen grau">unsichtbar (nur Admin)</span>}
          <span className="leise klein mono">{datumKurz(thema.datum)}</span>
        </div>
        {gross ? <h2>{thema.titel}</h2> : <h3>{thema.titel}</h3>}
        {thema.beschreibung && <p className="leise">{thema.beschreibung}</p>}
      </Link>
      {thema.bereiche.length > 0 && (
        <nav className="bereich-chips" aria-label={`Bereiche von ${thema.titel}`}>
          {thema.bereiche.map((b) => (
            <Link key={b.id} href={`/${fach}/${thema.slug}/${b.slug}`} className="bereich-chip">
              {b.symbol && <span aria-hidden>{b.symbol}</span>}
              {b.titel}
            </Link>
          ))}
        </nav>
      )}
    </section>
  );
}
