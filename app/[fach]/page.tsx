import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PruefungKarte from "@/components/PruefungKarte";
import { fachLesen, themenLesen } from "@/lib/inhalte";
import { aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { nutzerPflicht } from "@/lib/session";
import { datumKurz } from "@/lib/zeit";
import { inhaltOptionen } from "@/lib/zugang";

type Props = { params: Promise<{ fach: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const fach = await fachLesen((await params).fach);
  return { title: fach?.name ?? "Fach" };
}

/**
 * Ein Fach: oben die nächsten Prüfungen mit ihren Themen,
 * darunter alle Themen in der Reihenfolge, in der sie drankommen.
 */
export default async function FachSeite({ params }: Props) {
  const nutzer = await nutzerPflicht();
  const { fach: fachSlug } = await params;
  const fach = await fachLesen(fachSlug);
  if (!fach) notFound();
  const optionen = await inhaltOptionen(nutzer);
  const alle = await themenLesen(fach.slug, optionen);
  if (alle.length === 0 && nutzer.rolle !== "admin") notFound();
  // Nachschlage-Seiten (Formelsammlung …) oben als Knöpfe, der Rest nummeriert nach Datum
  const nachschlagen = alle.filter((t) => t.nachschlagen);
  const themen = alle.filter((t) => !t.nachschlagen);
  const { kommend } = aufteilen((await pruefungenLesen(optionen)).filter((p) => p.fach === fach.slug));

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <Link href="/" className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← Alle Fächer
        </Link>
        <h1>{fach.name}</h1>
        {nachschlagen.length > 0 && (
          <div className="reihe" style={{ gap: 8 }}>
            {nachschlagen.map((t) => (
              <Link
                key={t.id}
                href={t.bereiche.length === 1 ? `/${fach.slug}/${t.slug}/${t.bereiche[0].slug}` : `/${fach.slug}/${t.slug}`}
                className="knopf geist"
              >
                📐 {t.titel}
              </Link>
            ))}
          </div>
        )}
      </header>

      {kommend.length > 0 && (
        <section className="stapel">
          <h2>Nächste Prüfungen</h2>
          {kommend.map((p) => (
            <PruefungKarte key={p.id} p={p} />
          ))}
        </section>
      )}

      <section className="stapel">
        <h2>Alle Themen</h2>
        <p className="leise klein">In der Reihenfolge, in der ihr sie durchnehmt.</p>
        <ol className="themen-liste">
          {themen.map((t, i) => (
            <li key={t.id}>
              <Link href={`/${fach.slug}/${t.slug}`} className="themen-zeile">
                <span className="nr mono">{i + 1}</span>
                <span className="inhalt">
                  <b>{t.titel}</b>
                  {t.beschreibung && <span className="leise klein">{t.beschreibung}</span>}
                </span>
                <span className="rechts">
                  {!t.sichtbar && <span className="abzeichen grau">unsichtbar</span>}
                  {kommend
                    .filter((p) => p.themen.some((x) => x.id === t.id))
                    .slice(0, 2)
                    .map((p) => (
                      <span key={p.id} className="abzeichen" title={`${p.art} am ${datumKurz(p.datum)}`}>
                        {p.titel}
                      </span>
                    ))}
                  <span className="mono klein leise">{datumKurz(t.datum)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
        <Link href={`/wuensche?fuer=${fach.slug}`} className="knopf geist klein" style={{ justifySelf: "start" }}>
          💡 Fehlt ein Thema? Wünsch es dir
        </Link>
      </section>
    </main>
  );
}
