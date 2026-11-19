import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq, gte } from "drizzle-orm";
import { abhakenErlaubt, blaetterDesKurses } from "@/lib/abgaben";
import { db } from "@/lib/db";
import { pruefung } from "@/lib/db/schema";
import { fachNamen, themaLesen } from "@/lib/inhalte";
import { darfKurs, kursLesen } from "@/lib/kurse";
import { mitteilungenLesen } from "@/lib/mitteilungen";
import { abstandText, ART_KURZ } from "@/lib/pruefungen";
import { lehrkraftPflicht } from "@/lib/session";
import { datumKurz, datumMitZeit, heuteInWien } from "@/lib/zeit";

export const metadata: Metadata = { title: "So sieht's die Klasse" };

type Props = { params: Promise<{ kursId: string }> };

/**
 * Vorschau für Lehrkräfte: das Fach so, wie es Schüler:innen dieses Kurses sehen – „Im Unterricht“ mit dem
 * zugewiesenen Stoff, Abgaben, nächste Prüfungen, letzte Mitteilung. Nur ansehen, keine echten Schülerdaten.
 */
export default async function KursVorschau({ params }: Props) {
  const ich = await lehrkraftPflicht();
  const kursId = Number.parseInt((await params).kursId, 10);
  if (!Number.isInteger(kursId) || kursId <= 0 || !(await darfKurs(ich, kursId))) notFound();
  const namen = await fachNamen();
  const k = await kursLesen(kursId, namen);
  if (!k) notFound();
  const fachName = namen.get(k.fach) ?? k.fach;
  const [themen, blaetter, pruefungen, mitteilungen] = await Promise.all([
    Promise.all(k.themen.map((id) => themaLesen(id.split("/")[0], id.split("/")[1], { auchUnsichtbare: true }))),
    blaetterDesKurses(kursId),
    db.select().from(pruefung).where(and(eq(pruefung.kursId, kursId), gte(pruefung.datum, heuteInWien()))).orderBy(asc(pruefung.datum)).limit(3),
    mitteilungenLesen([kursId], 21),
  ]);
  const imUnterricht = themen.filter((t) => t !== null);
  // wie auf der Fach-Seite der Schüler:innen: nur Blätter, bei denen man noch abhaken kann
  const offeneBlaetter = blaetter.filter((b) => abhakenErlaubt(b));
  const mitteilung = mitteilungen[0];

  return (
    <main className="seite seite-breit fach-seite">
      <p className="meldung ok vorschau-hinweis" role="note">
        <span>
          👀 <b>Vorschau:</b> So sehen Schüler:innen von <b>{k.anzeige}</b> das Fach. Nur zum Ansehen – Abgaben stehen hier so, wie sie für
          jemanden aussehen, der noch nichts abgehakt hat.
        </span>
        <Link href={`/unterricht/kurs/${kursId}`}>← Zurück zum Kurs</Link>
      </p>
      <header className="stapel" style={{ gap: 6 }}>
        <h1>{fachName}</h1>
      </header>
      <div className="fach-raster">
        <div className="stapel" style={{ gap: 22 }}>
          <section className="panel stapel im-unterricht" aria-labelledby="h-unterricht">
            <div className="reihe" style={{ gap: 10 }}>
              <h2 id="h-unterricht">Im Unterricht</h2>
              <span className="abzeichen lime">von {k.lehrkraefte.map((l) => l.name).join(", ") || "dir"}</span>
            </div>
            {imUnterricht.length === 0 ? (
              <p className="leise">
                Noch nichts zugewiesen – Schüler:innen sehen hier nichts. Im Kurs unter <Link href={`/unterricht/kurs/${kursId}#stoff`}>„Stoff“</Link> anhaken, was gerade dran ist.
              </p>
            ) : (
              <ol className="themen-liste">
                {imUnterricht.map((t, i) => (
                  <li key={t.id}>
                    <Link href={`/${t.id}`} className="themen-zeile">
                      <span className="nr mono">{i + 1}</span>
                      <span className="inhalt">
                        <b>{t.titel}</b>
                        {t.beschreibung && <span className="leise klein">{t.beschreibung}</span>}
                      </span>
                      <span className="rechts">
                        {!t.sichtbar && (
                          <span className="abzeichen warn" title="Schüler:innen sehen dieses Thema noch nicht">
                            Entwurf – unsichtbar
                          </span>
                        )}
                        <span className="leise klein">{t.bereiche.filter((b) => b.sichtbar).length} Bereiche</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
        <aside className="stapel" style={{ gap: 14, alignContent: "start" }}>
          <section className="panel stapel" style={{ gap: 8 }}>
            <h2 className="klein-titel">Abgaben in {fachName}</h2>
            {offeneBlaetter.length === 0 && <p className="leise klein">Keine offenen Aufgabenblätter.</p>}
            {offeneBlaetter.map((b) => (
              <span key={b.id} className="reihe" style={{ justifyContent: "space-between" }}>
                <span>
                  {b.titel}
                  {b.frist && <span className="leise klein"> · bis {datumMitZeit(b.frist)}</span>}
                </span>
                <span className="mono klein">0 / {b.beispiele.length}</span>
              </span>
            ))}
          </section>
          {pruefungen.map((p) => (
            <section key={p.id} className="panel stapel" style={{ gap: 4 }}>
              <span className="abzeichen lime" style={{ justifySelf: "start" }}>
                {abstandText(p.datum)}
              </span>
              <b>{p.titel || ART_KURZ[p.art as keyof typeof ART_KURZ] || p.art}</b>
              <span className="leise klein">{datumKurz(p.datum)} · mit Lernplan und Checkliste</span>
            </section>
          ))}
          {mitteilung && (
            <section className="panel stapel" style={{ gap: 4 }}>
              <h2 className="klein-titel">Mitteilung</h2>
              <p>{mitteilung.text}</p>
              <p className="leise klein">
                {mitteilung.von} · {datumKurz(mitteilung.erstelltAm)}
              </p>
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
