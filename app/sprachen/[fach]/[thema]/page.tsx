import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SchalterBeta from "@/components/SchalterBeta";
import SprachTrainer from "@/components/sprachen/SprachTrainer";
import { standSchluessel, type StandDaten } from "@/components/sprachen/typen";
import { fachTypStil } from "@/lib/fach-typ";
import { themaLesen } from "@/lib/inhalte";
import { nutzerPflicht } from "@/lib/session";
import { zeitJetzt } from "@/lib/sprachen";
import { listenLesen, sprachThema, standLesen, verbenLesen } from "@/lib/sprachen-speicher";
import { tutorEinstellungenLesen } from "@/lib/tutor";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "@/components/sprachen/texte";

type Props = { params: Promise<{ fach: string; thema: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { fach, thema } = await params;
  const [t, sprache] = await Promise.all([themaLesen(fach, thema, { auchUnsichtbare: true }), spracheAktuell()]);
  const titel = TEXTE[sprache].titel;
  return { title: t ? `${titel} · ${t.titel}` : titel };
}

/**
 * Etappe 11 (Schalter sprachen_trainer, Sperre in app/sprachen/layout.tsx): Vokabeln & Verben zu einem Thema eines
 * Sprach-Fachs (Fach-Typ „sprache“, lib/fach-typ.ts). Ruhige Farbregel aus Etappe 10: eine Akzentfarbe (Petrol).
 */
export default async function SprachSeite({ params }: Props) {
  const ich = await nutzerPflicht();
  const tx = TEXTE[await spracheAktuell()];
  const { fach: fachSlug, thema: themaSlug } = await params;
  const t = await sprachThema(ich, fachSlug, themaSlug);
  if (!t) notFound();
  const [listen, verben, ki] = await Promise.all([listenLesen(ich.id, t.thema.id), verbenLesen(ich.id, t.thema.id), tutorEinstellungenLesen()]);
  const stand: StandDaten = {};
  for (const s of await standLesen(ich.id, listen.map((l) => l.id))) stand[standSchluessel(s.listeId, s.eintragId, s.richtung)] = { fach: s.fach, faellig: s.faelligAm.getTime() };
  const schreiben = !ich.demo && !ich.ansichtVon;

  return (
    <main className="seite sprachen-seite fach-farbe ansicht-ruhig" style={fachTypStil("sprache")} data-fach-typ="sprache">
      <header className="stapel" style={{ gap: 8 }}>
        <p className="kicker brotkrumen">
          <span className="fach-punkt" aria-hidden />
          <Link href="/faecher">{tx.faecher}</Link> <span aria-hidden>/</span> <Link href={`/${t.fach.slug}`}>{t.fach.name}</Link> <span aria-hidden>/</span>{" "}
          <Link href={`/${t.fach.slug}/${t.thema.slug}`}>{t.thema.titel}</Link>
        </p>
        <div className="reihe" style={{ gap: 10, alignItems: "center" }}>
          <h1>
            <span className="mark">{tx.titel}</span>
          </h1>
          <SchalterBeta schalter="sprachen_trainer" titel={tx.betaTitel} />
        </div>
        <p className="lead">
          {tx.lead(t.thema.titel)}
        </p>
      </header>
      <SprachTrainer
        themaId={t.thema.id}
        themaTitel={t.thema.titel}
        fachName={t.fach.name}
        sprache={t.sprache}
        listen={listen.map((l) => ({ id: l.id, titel: l.titel, geteilt: l.geteilt, eigen: l.userId === ich.id, quelle: l.quelle, artikelOptional: l.artikelOptional, eintraege: l.eintraege }))}
        stand={stand}
        verben={verben.map((v) => ({ id: v.id, verb: v.verb, bedeutung: v.bedeutung, personen: v.personen, zeiten: v.zeiten, geteilt: v.geteilt, eigen: v.userId === ich.id, quelle: v.quelle }))}
        darfTeilen={t.darfTeilen}
        ki={ki.apiKeyVorhanden && schreiben}
        schreiben={schreiben}
        jetzt={zeitJetzt()}
      />
    </main>
  );
}
