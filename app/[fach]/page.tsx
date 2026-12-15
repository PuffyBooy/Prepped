import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Ikon from "@/components/Ikon";
import PruefungKarte from "@/components/PruefungKarte";
import { fachLesen, themenLesen } from "@/lib/inhalte";
import { aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { nutzerPflicht } from "@/lib/session";
import { inhaltOptionen, zugangLesen } from "@/lib/zugang";
import { abhakenErlaubt, meineBlaetter } from "@/lib/abgaben";
import { kurseDesSchuelers } from "@/lib/kurse";
import { mitteilungenLesen } from "@/lib/mitteilungen";
import { fachStil } from "@/lib/stile/faecher";
import TutorSeitenchat, { seitenchatKontext } from "@/components/TutorSeitenchat";
import { spracheAktuell } from "@/lib/sprache-server";
import { datumIn, TEXTE } from "./texte";
import { schalterAn } from "@/lib/schalter";
import { TEXTE as KARTE_TEXTE } from "@/app/wissenslandkarte/texte";

type Props = { params: Promise<{ fach: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [fach, sprache] = await Promise.all([fachLesen((await params).fach), spracheAktuell()]);
  return { title: fach?.name ?? TEXTE[sprache].fach };
}

type ThemaZeile = Awaited<ReturnType<typeof themenLesen>>[number];

/**
 * Ein Fach. Für Schüler:
 * oben „Im Unterricht“ (was die Lehrkraft ihrem Kurs zugewiesen hat, samt Prüfung), dann der Stoff der eigenen Stufe,
 * zuletzt aufklappbar „Wiederholen“ mit den früheren Stufen. Lehrkräfte und Admin sehen alles, mit Stufe dabei.
 */
export default async function FachSeite({ params }: Props) {
  const nutzer = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const { fach: fachSlug } = await params;
  const fach = await fachLesen(fachSlug, { demo: Boolean(nutzer.demo) });
  if (!fach) notFound();
  const [optionen, zugang] = await Promise.all([inhaltOptionen(nutzer), zugangLesen(nutzer)]);
  const alle = await themenLesen(fach.slug, optionen);
  if (alle.length === 0 && nutzer.rolle !== "admin") notFound();
  const schueler = nutzer.rolle === "mitglied";
  const [pruefungen, kurse, blaetter] = await Promise.all([
    pruefungenLesen(optionen),
    schueler ? kurseDesSchuelers(nutzer.id) : Promise.resolve([]),
    schueler ? meineBlaetter(nutzer.id) : Promise.resolve([]),
  ]);
  const kurs = kurse.find((k) => k.fach === fach.slug);
  const { kommend } = aufteilen(pruefungen.filter((p) => p.fach === fach.slug));
  const offeneBlaetter = kurs ? blaetter.filter((b) => b.blatt.kursId === kurs.id && !b.stand.erfuellt && abhakenErlaubt(b.blatt)) : [];
  const mitteilung = kurs ? (await mitteilungenLesen([kurs.id], 14))[0] : undefined;
  // Wissenslandkarte (Schalter „wissenslandkarte“): kleiner Link neben dem Tutor
  const karteAn = await schalterAn("wissenslandkarte", nutzer);

  // Nachschlage-Seiten (Formelsammlung …) oben als Knöpfe, der Rest nach Datum
  const nachschlagen = alle.filter((t) => t.nachschlagen);
  const themen = alle.filter((t) => !t.nachschlagen);
  const imUnterricht = schueler ? themen.filter((t) => zugang.imUnterricht.has(t.id)) : [];
  const rest = themen.filter((t) => !imUnterricht.includes(t));
  const meineStufe = zugang.stufe;
  const aktuell = schueler && meineStufe ? rest.filter((t) => (zugang.themaStufe(t.id) ?? meineStufe) >= meineStufe) : rest;
  const frueher = schueler && meineStufe ? rest.filter((t) => (zugang.themaStufe(t.id) ?? meineStufe) < meineStufe) : [];
  const fruehereStufen = [...new Set(frueher.map((t) => zugang.themaStufe(t.id)!))].sort((a, b) => b - a);

  const zeile = (th: ThemaZeile, i: number, mitStufe = false) => {
    const st = zugang.themaStufe(th.id);
    return (
      <li key={th.id}>
        <Link href={`/${fach.slug}/${th.slug}`} className="themen-zeile">
          <span className="nr mono">{String(i + 1).padStart(2, "0")}</span>
          <span className="inhalt">
            <b>{th.titel}</b>
            {th.beschreibung && <span className="leise klein">{th.beschreibung}</span>}
          </span>
          <span className="rechts">
            {!th.sichtbar && <span className="abz leise">{t.unsichtbar}</span>}
            {mitStufe && st && <span className="abz leise">{t.stufe(st)}</span>}
            {kommend
              .filter((p) => p.themen.some((x) => x.id === th.id))
              .slice(0, 2)
              .map((p) => (
                <span key={p.id} className={`abz ${p.art === "Schularbeit" ? "sa" : "test"}`} title={t.pruefungAm(t.art(p.art), datumIn(sprache, p.datum))}>
                  {t.fuer(p.titel)}
                </span>
              ))}
          </span>
          <Ikon name="weiter" className="themen-pfeil" />
        </Link>
      </li>
    );
  };

  return (
    <main className="seite seite-breit fach-seite fach-farbe" style={fachStil(fach.slug)}>
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker brotkrumen">
          <span className="fach-punkt" aria-hidden />
          <Link href="/faecher">{t.faecher}</Link> <span aria-hidden>/</span> {fach.name}
        </p>
        <div className="fach-kopf">
          <div className="stapel" style={{ gap: 4 }}>
            <h1>
              <span className="mark">{fach.name}</span>
            </h1>
            {schueler && (
              <p className="lead">
                {meineStufe ? t.stufe(meineStufe) : t.alleKlassen}
                {kurs && <> · {t.kurs(kurs.anzeige)}{kurs.lehrkraefte.length > 0 && <>{t.mit(kurs.lehrkraefte.map((l) => l.name).join(", "))}</>}</>}
              </p>
            )}
          </div>
          <div className="reihe" style={{ gap: 8 }}>
            {karteAn && (
              <Link href={`/wissenslandkarte/${fach.slug}`} className="knopf geist klein" data-test="einstieg-wissenslandkarte">
                <Ikon name="uebersicht" />
                {KARTE_TEXTE[sprache].einstiegFach}
              </Link>
            )}
            {/* Große Tutor-Seite für längere Gespräche; schnelle Fragen gehen im Seitenchat unten rechts */}
            <Link href={`/tutor?neu=1&fach=${fach.slug}`} className="knopf hell klein">
              <Ikon name="tutor" />
              {t.tutorFuer(fach.name)}
            </Link>
          </div>
        </div>
        {nachschlagen.length > 0 && (
          <div className="reihe" style={{ gap: 8 }}>
            {nachschlagen.map((t) => (
              <Link
                key={t.id}
                href={t.bereiche.length === 1 ? `/${fach.slug}/${t.slug}/${t.bereiche[0].slug}` : `/${fach.slug}/${t.slug}`}
                className="knopf geist klein"
              >
                <Ikon name="formel" />
                {t.titel}
              </Link>
            ))}
          </div>
        )}
      </header>

      <div className="fach-raster">
        <div className="stapel" style={{ gap: 22 }}>
          {imUnterricht.length > 0 && (
            <section className="stapel im-unterricht" aria-labelledby="h-unterricht">
              <div className="reihe" style={{ gap: 10 }}>
                <h2 id="h-unterricht">{t.imUnterricht}</h2>
                <span className="abz leise">{kurs?.lehrkraefte.length ? t.von(kurs.lehrkraefte.map((l) => l.name).join(", ")) : t.ausKurs}</span>
              </div>
              <ol className="themen-liste">{imUnterricht.map((t, i) => zeile(t, i))}</ol>
            </section>
          )}

          <section className="stapel" aria-labelledby="h-stoff">
            <h2 id="h-stoff">{schueler && meineStufe ? t.stoffDer(meineStufe) : t.alleThemen}</h2>
            {aktuell.length === 0 ? (
              <p className="leise">{t.keinStoff}</p>
            ) : (
              <ol className="themen-liste">{aktuell.map((t, i) => zeile(t, i, !schueler))}</ol>
            )}
          </section>

          {frueher.length > 0 && (
            <details className="app-kachel wiederholen">
              <summary>
                <b>{t.wiederholen}</b> {t.wiederholenStufen(fruehereStufen, frueher.length)}
              </summary>
              <ol className="themen-liste">{frueher.map((t, i) => zeile(t, i, true))}</ol>
            </details>
          )}

        </div>

        <aside className="stapel" style={{ gap: 14, alignContent: "start" }}>
          {kommend.slice(0, 2).map((p, i) => (
            <PruefungKarte key={p.id} p={p} hervor={i === 0} />
          ))}
          {offeneBlaetter.length > 0 && (
            <section className="app-kachel fach-abgaben" aria-labelledby="h-abgaben">
              <h2 id="h-abgaben" className="kicker">
                {t.abgabenIn(fach.name)}
              </h2>
              {offeneBlaetter.map((b) => (
                <Link key={b.blatt.id} href={`/abgaben/${b.blatt.id}`} className="fach-abgabe">
                  <span className="fach-abgabe-zeile">
                    <b>{b.blatt.titel}</b>
                    <span className="mono klein">
                      {b.stand.erledigt} / {b.stand.gesamt}
                    </span>
                  </span>
                  <span className="fortschritt-balken duenn" aria-hidden>
                    <i style={{ width: `${b.stand.gesamt ? Math.round((100 * b.stand.erledigt) / b.stand.gesamt) : 0}%` }} />
                  </span>
                </Link>
              ))}
            </section>
          )}
          {mitteilung && (
            <section className="app-kachel" style={{ gap: 6 }}>
              <h2 className="kicker">{t.mitteilung}</h2>
              <p>{mitteilung.text}</p>
              <p className="leise klein">
                {mitteilung.von} · {datumIn(sprache, mitteilung.erstelltAm)}
              </p>
            </section>
          )}
        </aside>
      </div>
      <TutorSeitenchat nutzer={nutzer} {...seitenchatKontext(fach)} />
    </main>
  );
}
