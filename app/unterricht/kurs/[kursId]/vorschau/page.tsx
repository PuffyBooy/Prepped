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
import { heuteInWien } from "@/lib/zeit";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "../../texte";
import { abstandEn, artKurz, tagText, zeitText } from "../../../sprachtexte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].vorschau.meta };
}

type Props = { params: Promise<{ kursId: string }> };

/**
 * Vorschau für Lehrkräfte: das Fach so, wie es Schüler:innen dieses Kurses sehen – „Im Unterricht“ mit dem
 * zugewiesenen Stoff, Abgaben, nächste Prüfungen, letzte Mitteilung. Nur ansehen, keine echten Schülerdaten.
 */
export default async function KursVorschau({ params }: Props) {
  const ich = await lehrkraftPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].vorschau;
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
          👀 <b>{t.vorschau}</b> {t.soSehen} <b>{k.anzeige}</b> {t.dasFach}
        </span>
        <Link href={`/unterricht/kurs/${kursId}`}>{t.zurueck}</Link>
      </p>
      <header className="stapel" style={{ gap: 6 }}>
        <h1>{fachName}</h1>
      </header>
      <div className="fach-raster">
        <div className="stapel" style={{ gap: 22 }}>
          <section className="panel stapel im-unterricht" aria-labelledby="h-unterricht">
            <div className="reihe" style={{ gap: 10 }}>
              <h2 id="h-unterricht">{t.imUnterricht}</h2>
              <span className="abzeichen lime">{t.von(k.lehrkraefte.map((l) => l.name).join(", ") || t.dir)}</span>
            </div>
            {imUnterricht.length === 0 ? (
              <p className="leise">
                {t.nichts1} <Link href={`/unterricht/kurs/${kursId}#stoff`}>{t.nichtsLink}</Link> {t.nichts2}
              </p>
            ) : (
              <ol className="themen-liste">
                {imUnterricht.map((th, i) => (
                  <li key={th.id}>
                    <Link href={`/${th.id}`} className="themen-zeile">
                      <span className="nr mono">{i + 1}</span>
                      <span className="inhalt">
                        <b>{th.titel}</b>
                        {th.beschreibung && <span className="leise klein">{th.beschreibung}</span>}
                      </span>
                      <span className="rechts">
                        {!th.sichtbar && (
                          <span className="abzeichen warn" title={t.entwurfTitel}>
                            {t.entwurf}
                          </span>
                        )}
                        <span className="leise klein">{t.bereiche(th.bereiche.filter((b) => b.sichtbar).length)}</span>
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
            <h2 className="klein-titel">{t.abgabenIn(fachName)}</h2>
            {offeneBlaetter.length === 0 && <p className="leise klein">{t.keineOffenen}</p>}
            {offeneBlaetter.map((b) => (
              <span key={b.id} className="reihe" style={{ justifyContent: "space-between" }}>
                <span>
                  {b.titel}
                  {b.frist && <span className="leise klein">{t.bis(zeitText(b.frist, sprache))}</span>}
                </span>
                <span className="mono klein">0 / {b.beispiele.length}</span>
              </span>
            ))}
          </section>
          {pruefungen.map((p) => (
            <section key={p.id} className="panel stapel" style={{ gap: 4 }}>
              <span className="abzeichen lime" style={{ justifySelf: "start" }}>
                {sprache === "de" ? abstandText(p.datum) : abstandEn(p.datum)}
              </span>
              <b>{p.titel || artKurz(p.art, ART_KURZ[p.art as keyof typeof ART_KURZ], sprache) || p.art}</b>
              <span className="leise klein">{t.lernplan(tagText(p.datum, sprache))}</span>
            </section>
          ))}
          {mitteilung && (
            <section className="panel stapel" style={{ gap: 4 }}>
              <h2 className="klein-titel">{t.mitteilung}</h2>
              <p>{mitteilung.text}</p>
              <p className="leise klein">
                {mitteilung.von} · {tagText(mitteilung.erstelltAm, sprache)}
              </p>
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
