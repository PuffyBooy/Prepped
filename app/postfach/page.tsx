import type { Metadata } from "next";
import Link from "next/link";
import LeerZustand from "@/components/LeerZustand";
import { after } from "next/server";
import { POSTFACH_ARTEN, postfachGelesen, postfachLesen, type PostfachArt } from "@/lib/postfach";
import { nutzerPflicht } from "@/lib/session";
import { datumMitZeit } from "@/lib/zeit";

export const metadata: Metadata = { title: "Postfach" };

type Props = { searchParams: Promise<{ art?: string }> };

function gruppe(d: Date, art: PostfachArt) {
  if (art === "frist") return "Bald fällig";
  const tage = Math.floor((Date.now() - d.getTime()) / 86_400_000);
  return tage < 1 ? "Heute" : tage < 7 ? "Diese Woche" : "Älter";
}

/** Alles, was dich betrifft, an einem Ort – statt Mitteilungen, Fragen, Wünsche und Einreichungen auf eigenen Seiten. */
export default async function PostfachSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const { art } = await searchParams;
  const alle = await postfachLesen(ich);
  if (!ich.ansichtVon) after(() => postfachGelesen(ich.id));
  const arten = [...new Set(alle.map((e) => e.art))];
  const gewaehlt = arten.includes(art as PostfachArt) ? (art as PostfachArt) : null;
  const liste = gewaehlt ? alle.filter((e) => e.art === gewaehlt) : alle;
  const gruppen = new Map<string, typeof liste>();
  for (const e of liste) gruppen.set(gruppe(e.zeit, e.art), [...(gruppen.get(gruppe(e.zeit, e.art)) ?? []), e]);

  return (
    <main className="seite seite-breit postfach">
      <header className="stapel" style={{ gap: 6 }}>
        <h1>
          <span className="mark">Postfach</span>
        </h1>
        <p className="lead">{ich.rolle === "mitglied" ? "Mitteilungen, Antworten und Fristen an einem Ort." : "Fragen, Wünsche und Einreichungen aus deinen Kursen."}</p>
      </header>
      <div className="postfach-raster">
        <nav className="postfach-filter" aria-label="Filter">
          <Link href="/postfach" className={!gewaehlt ? "aktiv" : undefined} aria-current={!gewaehlt ? "page" : undefined}>
            <span>Alles</span>
            <span>{alle.length}</span>
          </Link>
          {arten.map((a) => (
            <Link key={a} href={`/postfach?art=${a}`} className={gewaehlt === a ? "aktiv" : undefined} aria-current={gewaehlt === a ? "page" : undefined}>
              <span>{POSTFACH_ARTEN[a]}</span>
              <span>{alle.filter((e) => e.art === a).length}</span>
            </Link>
          ))}
        </nav>
        <div className="stapel" style={{ gap: 18 }}>
          {liste.length === 0 && <LeerZustand ikon="postfach" text="Nichts Neues. Alles erledigt." knopf={{ href: "/", text: "Zu Heute" }} />}
          {[...gruppen.entries()].map(([g, eintraege], gi) => (
            <section key={g} className="stapel" style={{ gap: 8 }}>
              <h2 className="klein-titel">{g}</h2>
              {eintraege.map((e, i) => (
                <Link
                  key={e.id}
                  href={e.href}
                  className={`postfach-eintrag${e.art === "frist" ? " frist" : ""}${e.art === "frist" && gi === 0 && i === 0 ? " hervor" : ""}${e.neu ? " neu" : ""}`}
                >
                  <span className="punkt" aria-label={e.neu ? "neu" : undefined} />
                  <span className="inhalt">
                    <b>{e.titel}</b>
                    <span>{e.text}</span>
                  </span>
                  <small>{e.art === "frist" ? `bis ${datumMitZeit(e.zeit)}` : datumMitZeit(e.zeit)}</small>
                </Link>
              ))}
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
