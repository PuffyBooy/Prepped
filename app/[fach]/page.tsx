import { stufeName } from "@/lib/stufen";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Ikon from "@/components/Ikon";
import PruefungKarte from "@/components/PruefungKarte";
import { fachLesen, themenLesen } from "@/lib/inhalte";
import { aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { nutzerPflicht } from "@/lib/session";
import { datumKurz } from "@/lib/zeit";
import { inhaltOptionen, zugangLesen } from "@/lib/zugang";
import { abhakenErlaubt, meineBlaetter } from "@/lib/abgaben";
import { kurseDesSchuelers } from "@/lib/kurse";
import { mitteilungenLesen } from "@/lib/mitteilungen";
import { fachStil } from "@/lib/stile/faecher";
import TutorSeitenchat, { seitenchatKontext } from "@/components/TutorSeitenchat";

type Props = { params: Promise<{ fach: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const fach = await fachLesen((await params).fach);
  return { title: fach?.name ?? "Fach" };
}

type ThemaZeile = Awaited<ReturnType<typeof themenLesen>>[number];

/**
 * Ein Fach. Für Schüler:
 * oben „Im Unterricht“ (was die Lehrkraft ihrem Kurs zugewiesen hat, samt Prüfung), dann der Stoff der eigenen Stufe,
 * zuletzt aufklappbar „Wiederholen“ mit den früheren Stufen. Lehrkräfte und Admin sehen alles, mit Stufe dabei.
 */
export default async function FachSeite({ params }: Props) {
  const nutzer = await nutzerPflicht();
  const { fach: fachSlug } = await params;
  const fach = await fachLesen(fachSlug);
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

  // Nachschlage-Seiten (Formelsammlung …) oben als Knöpfe, der Rest nach Datum
  const nachschlagen = alle.filter((t) => t.nachschlagen);
  const themen = alle.filter((t) => !t.nachschlagen);
  const imUnterricht = schueler ? themen.filter((t) => zugang.imUnterricht.has(t.id)) : [];
  const rest = themen.filter((t) => !imUnterricht.includes(t));
  const meineStufe = zugang.stufe;
  const aktuell = schueler && meineStufe ? rest.filter((t) => (zugang.themaStufe(t.id) ?? meineStufe) >= meineStufe) : rest;
  const frueher = schueler && meineStufe ? rest.filter((t) => (zugang.themaStufe(t.id) ?? meineStufe) < meineStufe) : [];
  const fruehereStufen = [...new Set(frueher.map((t) => zugang.themaStufe(t.id)!))].sort((a, b) => b - a);

  const zeile = (t: ThemaZeile, i: number, mitStufe = false) => {
    const st = zugang.themaStufe(t.id);
    return (
      <li key={t.id}>
        <Link href={`/${fach.slug}/${t.slug}`} className="themen-zeile">
          <span className="nr mono">{String(i + 1).padStart(2, "0")}</span>
          <span className="inhalt">
            <b>{t.titel}</b>
            {t.beschreibung && <span className="leise klein">{t.beschreibung}</span>}
          </span>
          <span className="rechts">
            {!t.sichtbar && <span className="abz leise">unsichtbar</span>}
            {mitStufe && st && <span className="abz leise">{stufeName(st)}</span>}
            {kommend
              .filter((p) => p.themen.some((x) => x.id === t.id))
              .slice(0, 2)
              .map((p) => (
                <span key={p.id} className={`abz ${p.art === "Schularbeit" ? "sa" : "test"}`} title={`${p.art} am ${datumKurz(p.datum)}`}>
                  für {p.titel}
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
          <Link href="/faecher">Fächer</Link> <span aria-hidden>/</span> {fach.name}
        </p>
        <div className="fach-kopf">
          <div className="stapel" style={{ gap: 4 }}>
            <h1>
              <span className="mark">{fach.name}</span>
            </h1>
            {schueler && (
              <p className="lead">
                {meineStufe ? stufeName(meineStufe) : "Alle Klassen"}
                {kurs && <> · Kurs {kurs.anzeige}{kurs.lehrkraefte.length > 0 && <> mit {kurs.lehrkraefte.map((l) => l.name).join(", ")}</>}</>}
              </p>
            )}
          </div>
          {/* Große Tutor-Seite für längere Gespräche; schnelle Fragen gehen im Seitenchat unten rechts */}
          <Link href={`/tutor?neu=1&fach=${fach.slug}`} className="knopf hell klein">
            <Ikon name="tutor" />
            Tutor für {fach.name}
          </Link>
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
                <h2 id="h-unterricht">Im Unterricht</h2>
                <span className="abz leise">{kurs?.lehrkraefte.length ? `von ${kurs.lehrkraefte.map((l) => l.name).join(", ")}` : "aus deinem Kurs"}</span>
              </div>
              <ol className="themen-liste">{imUnterricht.map((t, i) => zeile(t, i))}</ol>
            </section>
          )}

          <section className="stapel" aria-labelledby="h-stoff">
            <h2 id="h-stoff">{schueler && meineStufe ? `Stoff der ${stufeName(meineStufe)}` : "Alle Themen"}</h2>
            {aktuell.length === 0 ? (
              <p className="leise">Für deine Klasse gibt es hier noch keinen weiteren Stoff.</p>
            ) : (
              <ol className="themen-liste">{aktuell.map((t, i) => zeile(t, i, !schueler))}</ol>
            )}
          </section>

          {frueher.length > 0 && (
            <details className="app-kachel wiederholen">
              <summary>
                <b>Wiederholen:</b> {fruehereStufen.map((s) => `${s}.`).join(", ")} Klasse ({frueher.length} {frueher.length === 1 ? "Thema" : "Themen"})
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
                Abgaben in {fach.name}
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
              <h2 className="kicker">Mitteilung</h2>
              <p>{mitteilung.text}</p>
              <p className="leise klein">
                {mitteilung.von} · {datumKurz(mitteilung.erstelltAm)}
              </p>
            </section>
          )}
        </aside>
      </div>
      <TutorSeitenchat nutzer={nutzer} {...seitenchatKontext(fach)} />
    </main>
  );
}
