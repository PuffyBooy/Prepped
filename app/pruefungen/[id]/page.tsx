import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LeerZustand from "@/components/LeerZustand";
import PrepListe from "@/components/PrepListe";
import { tageBis } from "@/lib/erinnerungen";
import { prepPunkte } from "@/lib/lernplan";
import { abstandText, pruefungLesen } from "@/lib/pruefungen";
import { nutzerPflicht } from "@/lib/session";
import { heuteInWien } from "@/lib/zeit";
import { inhaltOptionen } from "@/lib/zugang";
import { funktionAn } from "@/lib/funktion-pflicht";
import { darfPruefungsSchluessel, pruefungsSchluessel } from "@/lib/probeschularbeit";
import { LernplanKnopf } from "@/app/uebungen/dranbleiben/DranbleibenTeile";
import LehrkraftSchluessel from "@/app/uebungen/probeschularbeit/LehrkraftSchluessel";
import { EigenePruefungLoeschen } from "../EigenePruefung";
import { spracheAktuell } from "@/lib/sprache-server";
import { datumKurzIn } from "@/app/uebungen/texte";
import { abstandIn, artName, TEXTE } from "../texte";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await pruefungLesen((await params).id, { auchUnsichtbare: true });
  return { title: p ? `${p.titel} · ${p.fachName}` : TEXTE[await spracheAktuell()].pruefung };
}

/** Eine Prüfung: alle Themen, die drankommen, jeweils mit ihren Bereichen (Stoff, Lernkarten, Übungen …). */
export default async function PruefungSeite({ params }: Props) {
  const nutzer = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const datumKurz = (d: string) => datumKurzIn(d, sprache);
  const abstand = (d: string) => abstandIn(d, abstandText(d), sprache);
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
          {t.alle}
        </Link>
        <div className="reihe" style={{ gap: 8 }}>
          <span className="abzeichen">{artName(p.art, sprache)}</span>
          {p.eigen && (
            <span className="abzeichen" data-test="nur-fuer-dich">
              {t.nurFuerDich}
            </span>
          )}
          <Link href={`/${p.fach}`} className="leise klein">
            {p.fachName}
          </Link>
        </div>
        <h1>{p.titel}</h1>
        <p className="lead">
          {datumKurz(p.datum)} · {abstand(p.datum)}
        </p>
        {p.notiz && <p className="hinweis">{p.notiz}</p>}
        <div className="reihe" style={{ gap: 8 }}>
          {probetests.map(({ thema, bereich }) => (
            <Link key={bereich.id} href={`/${thema.fach}/${thema.slug}/${bereich.slug}`} className="knopf">
              {t.probetest(probetests.length > 1 ? thema.titel : null)}
            </Link>
          ))}
          {p.dbId && p.themen.length > 0 && p.datum >= heuteInWien() && (
            <Link href={`/uebungen/neu?pruefung=${p.dbId}`} className="knopf geist">
              {t.uebungsset}
            </Link>
          )}
          {probeAn && kommt && nutzer.rolle === "mitglied" && (
            <Link href={`/uebungen/probeschularbeit?pruefung=${encodeURIComponent(p.id)}`} className="knopf geist" data-test="probe-knopf">
              {t.probe}
            </Link>
          )}
          {zielAn && tage >= 1 && kommt && nutzer.rolle === "mitglied" && <LernplanKnopf pruefungId={p.id} />}
          {p.eigen && p.dbId && (
            <>
              <Link href={`/pruefungen/eintragen?id=${p.dbId}`} className="knopf geist" data-test="eigene-pruefung-aendern">
                {t.aendern}
              </Link>
              <EigenePruefungLoeschen id={p.dbId} titel={p.titel} nachher="/pruefungen" />
            </>
          )}
        </div>
      </header>
      {schluesselRecht && p.dbId && <LehrkraftSchluessel dbId={p.dbId} start={lehrkraftSchluessel} />}

      {tage >= 0 && punkte.length > 0 && (
        <PrepListe eingebettet pruefungId={p.id} titel={t.checkliste} datumText={`${artName(p.art, sprache)} · ${datumKurz(p.datum)} · ${abstand(p.datum)}`} tage={tage} punkte={punkte} />
      )}

      <section className="stapel">
        <h2>{t.dasKommtDran}</h2>
        {p.themen.length === 0 &&
          (p.eigen && p.dbId ? (
            <LeerZustand ikon="faecher" titel={t.keineThemenTitel} text={t.keineThemenText} knopf={{ href: `/pruefungen/eintragen?id=${p.dbId}`, text: t.themenWaehlen }} />
          ) : (
            <p className="panel leise">{t.keineThemen}</p>
          ))}
        {p.themen.map((th) => (
          <section key={th.id} className="thema-karte">
            <Link href={`/${th.fach}/${th.slug}`} className="thema-karte-kopf">
              <h3>{th.titel}</h3>
              {th.beschreibung && <p className="leise">{th.beschreibung}</p>}
            </Link>
            {th.bereiche.length > 0 && (
              <nav className="bereich-chips" aria-label={t.bereicheVon(th.titel)}>
                {th.bereiche.map((b) => (
                  <Link key={b.id} href={`/${th.fach}/${th.slug}/${b.slug}`} className="bereich-chip">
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
