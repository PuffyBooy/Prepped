import "../etappe14.css";
import type { Metadata } from "next";
import Link from "next/link";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import LeerZustand from "@/components/LeerZustand";
import { faecherLesen } from "@/lib/inhalte";
import { notenFaecher, notenLesen } from "@/lib/notenrechner";
import { schluesselOderStandard } from "@/lib/notenschluessel";
import { nutzerPflicht } from "@/lib/session";
import { inhaltOptionen } from "@/lib/zugang";
import Rechner from "./Rechner";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel };
}

type Props = { searchParams: Promise<{ fach?: string; probe?: string }> };

/** Etappe 14: Notenrechner pro Fach – bisherige Noten, Schnitt, und was es bei der nächsten Schularbeit braucht. */
export default async function NotenrechnerSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const t = TEXTE[await spracheAktuell()];
  if (ich.ansichtVon) {
    return (
      <main className="seite" style={{ maxWidth: 560 }}>
        <LeerZustand ikon="schloss" text={t.privat} />
      </main>
    );
  }
  const q = await searchParams;
  const [faecher, mitNoten] = await Promise.all([faecherLesen(await inhaltOptionen(ich)), notenFaecher(ich.id)]);
  const liste = faecher.map((f) => ({ slug: f.slug, name: f.name }));
  // auch Fächer, die man (nicht mehr) sieht, in denen aber Noten stehen
  for (const slug of mitNoten) if (!liste.some((f) => f.slug === slug)) liste.push({ slug, name: slug });
  const fach = liste.find((f) => f.slug === q.fach) ?? liste.find((f) => mitNoten.includes(f.slug)) ?? liste[0];
  const probe = Number(q.probe);

  return (
    <main className="seite" style={{ maxWidth: 820 }}>
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker brotkrumen">
          <Link href="/uebungen">{t.ueben}</Link> <span aria-hidden>/</span> {t.brot}
        </p>
        <h1>
          {t.h1}<span className="mark">{t.h1Mark}</span> <BetaAbzeichen />
        </h1>
        <p className="lead">{t.lead}</p>
      </header>
      {!fach ? (
        <LeerZustand ikon="faecher" text={t.keineFaecher} />
      ) : (
        <>
          <nav className="reihe" style={{ gap: 8 }} aria-label={t.fach}>
            {liste.map((f) => (
              <Link key={f.slug} href={`/uebungen/notenrechner?fach=${f.slug}`} className={`chip-link${f.slug === fach.slug ? " an" : ""}`} aria-current={f.slug === fach.slug ? "page" : undefined}>
                {f.name}
              </Link>
            ))}
          </nav>
          <Rechner
            key={fach.slug}
            fach={fach.slug}
            fachName={fach.name}
            start={await notenLesen(ich.id, fach.slug).then((s) => ({ eintraege: s.eintraege, gewichte: s.gewichte, ziel: s.ziel, schluessel: schluesselOderStandard(s.schluessel) }))}
            probeNote={Number.isInteger(probe) && probe >= 1 && probe <= 5 ? probe : null}
          />
        </>
      )}
    </main>
  );
}
