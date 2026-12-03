import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LeerZustand from "@/components/LeerZustand";
import PrepListe from "@/components/PrepListe";
import { tageBis } from "@/lib/erinnerungen";
import { prepPunkte } from "@/lib/lernplan";
import { abstandText, pruefungLesen } from "@/lib/pruefungen";
import { nutzerPflicht } from "@/lib/session";
import { datumKurz, heuteInWien } from "@/lib/zeit";
import { inhaltOptionen } from "@/lib/zugang";
import { funktionAn } from "@/lib/funktion-pflicht";
import { darfPruefungsSchluessel, pruefungsSchluessel } from "@/lib/probeschularbeit";
import { LernplanKnopf } from "@/app/uebungen/dranbleiben/DranbleibenTeile";
import LehrkraftSchluessel from "@/app/uebungen/probeschularbeit/LehrkraftSchluessel";
import { EigenePruefungLoeschen } from "../EigenePruefung";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await pruefungLesen((await params).id, { auchUnsichtbare: true });
  return { title: p ? `${p.titel} · ${p.fachName}` : "Prüfung" };
}

/** Eine Prüfung: alle Themen, die drankommen, jeweils mit ihren Bereichen (Stoff, Lernkarten, Übungen …). */
export default async function PruefungSeite({ params }: Props) {
  const nutzer = await nutzerPflicht();
  const p = await pruefungLesen((await params).id, await inhaltOptionen(nutzer));
  if (!p) notFound();
  // Hat ein Thema einen Bereich „probetest“, gibt es oben einen eigenen Knopf dafür
  // Checkliste mit Lernplan: ein Punkt pro Bereich (ohne Nachschlage-Themen) – nur solange die Prüfung noch kommt
  const tage = tageBis(p.datum, heuteInWien());
  const punkte = prepPunkte(p);
  const probetests = p.themen.flatMap((thema) => thema.bereiche.filter((b) => b.slug === "probetest").map((bereich) => ({ thema, bereich })));
  // Etappe 14: Probeschularbeit und Lernplan rückwärts (Schalter probeschularbeit, tagesziel); Notenschlüssel der Lehrkraft
  const [probeAn, zielAn] = await Promise.all([funktionAn("probeschularbeit"), funktionAn("tagesziel")]);
  const kommt = p.datum >= heuteInWien() && p.themen.length > 0;
  const schluesselRecht = probeAn && p.dbId !== null && !nutzer.ansichtVon && (await darfPruefungsSchluessel(nutzer, p.dbId));
  const lehrkraftSchluessel = schluesselRecht && p.dbId ? ((await pruefungsSchluessel([p.dbId])).get(p.dbId) ?? null) : null;

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 8 }}>
        <Link href="/pruefungen" className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← Alle Prüfungen
        </Link>
        <div className="reihe" style={{ gap: 8 }}>
          <span className="abzeichen">{p.art}</span>
          {p.eigen && (
            <span className="abzeichen" data-test="nur-fuer-dich">
              Nur für dich
            </span>
          )}
          <Link href={`/${p.fach}`} className="leise klein">
            {p.fachName}
          </Link>
        </div>
        <h1>{p.titel}</h1>
        <p className="lead">
          {datumKurz(p.datum)} · {abstandText(p.datum)}
        </p>
        {p.notiz && <p className="hinweis">{p.notiz}</p>}
        <div className="reihe" style={{ gap: 8 }}>
          {probetests.map(({ thema, bereich }) => (
            <Link key={bereich.id} href={`/${thema.fach}/${thema.slug}/${bereich.slug}`} className="knopf">
              📝 Probetest{probetests.length > 1 ? `: ${thema.titel}` : " machen"}
            </Link>
          ))}
          {p.dbId && p.themen.length > 0 && p.datum >= heuteInWien() && (
            <Link href={`/uebungen/neu?pruefung=${p.dbId}`} className="knopf geist">
              🎯 Übungsset für diese Prüfung
            </Link>
          )}
          {probeAn && kommt && nutzer.rolle === "mitglied" && (
            <Link href={`/uebungen/probeschularbeit?pruefung=${encodeURIComponent(p.id)}`} className="knopf geist" data-test="probe-knopf">
              ⏱ Probeschularbeit
            </Link>
          )}
          {zielAn && tage >= 1 && kommt && nutzer.rolle === "mitglied" && <LernplanKnopf pruefungId={p.id} />}
          {p.eigen && p.dbId && (
            <>
              <Link href={`/pruefungen/eintragen?id=${p.dbId}`} className="knopf geist" data-test="eigene-pruefung-aendern">
                Ändern
              </Link>
              <EigenePruefungLoeschen id={p.dbId} titel={p.titel} nachher="/pruefungen" />
            </>
          )}
        </div>
      </header>
      {schluesselRecht && p.dbId && <LehrkraftSchluessel dbId={p.dbId} start={lehrkraftSchluessel} />}

      {tage >= 0 && punkte.length > 0 && (
        <PrepListe eingebettet pruefungId={p.id} titel="Deine Checkliste" datumText={`${p.art} · ${datumKurz(p.datum)} · ${abstandText(p.datum)}`} tage={tage} punkte={punkte} />
      )}

      <section className="stapel">
        <h2>Das kommt dran</h2>
        {p.themen.length === 0 &&
          (p.eigen && p.dbId ? (
            <LeerZustand ikon="faecher" titel="Noch keine Themen" text="Wähl aus, was drankommt – dann gibt's hier eine Checkliste zum Lernen." knopf={{ href: `/pruefungen/eintragen?id=${p.dbId}`, text: "Themen wählen" }} />
          ) : (
            <p className="panel leise">Für diese Prüfung sind noch keine Themen ausgewählt.</p>
          ))}
        {p.themen.map((t) => (
          <section key={t.id} className="thema-karte">
            <Link href={`/${t.fach}/${t.slug}`} className="thema-karte-kopf">
              <h3>{t.titel}</h3>
              {t.beschreibung && <p className="leise">{t.beschreibung}</p>}
            </Link>
            {t.bereiche.length > 0 && (
              <nav className="bereich-chips" aria-label={`Bereiche von ${t.titel}`}>
                {t.bereiche.map((b) => (
                  <Link key={b.id} href={`/${t.fach}/${t.slug}/${b.slug}`} className="bereich-chip">
                    {b.symbol && <span aria-hidden>{b.symbol}</span>}
                    {b.titel}
                  </Link>
                ))}
              </nav>
            )}
          </section>
        ))}
      </section>
    </main>
  );
}
