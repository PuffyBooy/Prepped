import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fachLesen, themenLesen } from "@/lib/inhalte";
import { nutzerPflicht } from "@/lib/session";
import { datumKurz } from "@/lib/zeit";

type Props = { params: Promise<{ fach: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const fach = await fachLesen((await params).fach);
  return { title: fach?.name ?? "Fach" };
}

/** Alle Themen eines Fachs. "Aktuelle Schularbeit" oben, dann die neuesten. */
export default async function FachSeite({ params }: Props) {
  const nutzer = await nutzerPflicht();
  const { fach: fachSlug } = await params;
  const fach = await fachLesen(fachSlug);
  if (!fach) notFound();
  const themen = await themenLesen(fach.slug, { auchUnsichtbare: nutzer.rolle === "admin" });
  if (themen.length === 0 && nutzer.rolle !== "admin") notFound();

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <Link href="/" className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← Alle Fächer
        </Link>
        <h1>{fach.name}</h1>
      </header>

      <div className="themen">
        {themen.map((t) => (
          <Link key={t.id} href={`/${fach.slug}/${t.slug}`} className="thema-eintrag">
            <div className="reihe" style={{ gap: 8 }}>
              {t.aktuelleSchularbeit && <span className="abzeichen">Aktuelle Schularbeit</span>}
              {!t.sichtbar && <span className="abzeichen grau">unsichtbar (nur Admin)</span>}
              <span className="leise klein mono">{datumKurz(t.datum)}</span>
            </div>
            <h3>{t.titel}</h3>
            {t.beschreibung && <p className="leise">{t.beschreibung}</p>}
          </Link>
        ))}
      </div>
    </main>
  );
}
