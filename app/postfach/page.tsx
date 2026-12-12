import type { Metadata } from "next";
import Link from "next/link";
import LeerZustand from "@/components/LeerZustand";
import { after } from "next/server";
import { POSTFACH_ARTEN, postfachGelesen, postfachLesen, type PostfachArt } from "@/lib/postfach";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { meldung } from "@/lib/texte/meldungen";
import { datumZeit } from "@/app/abgaben/texte";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].meta };
}

type Props = { searchParams: Promise<{ art?: string }> };

function gruppe(d: Date, art: PostfachArt, t: (typeof TEXTE)["de"]) {
  if (art === "frist") return t.baldFaellig;
  const tage = Math.floor((Date.now() - d.getTime()) / 86_400_000);
  return tage < 1 ? t.heute : tage < 7 ? t.dieseWoche : t.aelter;
}

/** Alles, was dich betrifft, an einem Ort – statt Mitteilungen, Fragen, Wünsche und Einreichungen auf eigenen Seiten. */
export default async function PostfachSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const { art } = await searchParams;
  const alle = await postfachLesen(ich);
  if (!ich.ansichtVon) after(() => postfachGelesen(ich.id));
  const arten = [...new Set(alle.map((e) => e.art))];
  const gewaehlt = arten.includes(art as PostfachArt) ? (art as PostfachArt) : null;
  const liste = gewaehlt ? alle.filter((e) => e.art === gewaehlt) : alle;
  const gruppen = new Map<string, typeof liste>();
  for (const e of liste) gruppen.set(gruppe(e.zeit, e.art, t), [...(gruppen.get(gruppe(e.zeit, e.art, t)) ?? []), e]);

  return (
    <main className="seite seite-breit postfach">
      <header className="stapel" style={{ gap: 6 }}>
        <h1>
          <span className="mark">{t.titel}</span>
        </h1>
        <p className="lead">{ich.rolle === "mitglied" ? t.lead : "Fragen, Wünsche und Einreichungen aus deinen Kursen."}</p>
      </header>
      <div className="postfach-raster">
        <nav className="postfach-filter" aria-label={t.filter}>
          <Link href="/postfach" className={!gewaehlt ? "aktiv" : undefined} aria-current={!gewaehlt ? "page" : undefined}>
            <span>{t.alles}</span>
            <span>{alle.length}</span>
          </Link>
          {arten.map((a) => (
            <Link key={a} href={`/postfach?art=${a}`} className={gewaehlt === a ? "aktiv" : undefined} aria-current={gewaehlt === a ? "page" : undefined}>
              <span>{t.arten?.[a] ?? POSTFACH_ARTEN[a]}</span>
              <span>{alle.filter((e) => e.art === a).length}</span>
            </Link>
          ))}
        </nav>
        <div className="stapel" style={{ gap: 18 }}>
          {liste.length === 0 && <LeerZustand ikon="postfach" text={t.leer} knopf={{ href: "/", text: t.zuHeute }} />}
          {[...gruppen.entries()].map(([g, eintraege], gi) => (
            <section key={g} className="stapel" style={{ gap: 8 }}>
              <h2 className="klein-titel">{g}</h2>
              {eintraege.map((e, i) => (
                <Link
                  key={e.id}
                  href={e.href}
                  className={`postfach-eintrag${e.art === "frist" ? " frist" : ""}${e.art === "frist" && gi === 0 && i === 0 ? " hervor" : ""}${e.neu ? " neu" : ""}`}
                >
                  <span className="punkt" aria-label={e.neu ? t.neu : undefined} />
                  <span className="inhalt">
                    <b>{meldung(e.titel, sprache)}</b>
                    <span>{meldung(e.text, sprache)}</span>
                  </span>
                  <small>{e.art === "frist" ? t.bis(datumZeit(e.zeit, sprache)) : datumZeit(e.zeit, sprache)}</small>
                </Link>
              ))}
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
