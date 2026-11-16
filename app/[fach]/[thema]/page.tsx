import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import MerkStern from "@/components/MerkStern";
import WunschFormular from "@/components/WunschFormular";
import { fachLesen, themaLesen } from "@/lib/inhalte";
import { abstandText, aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { nutzerPflicht } from "@/lib/session";
import { datumKurz } from "@/lib/zeit";
import { inhaltOptionen } from "@/lib/zugang";

type Props = { params: Promise<{ fach: string; thema: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { fach, thema } = await params;
  const t = await themaLesen(fach, thema, { auchUnsichtbare: true });
  return { title: t?.titel ?? "Thema" };
}

/** Ein Thema mit seinen Bereichen als Kacheln und den Prüfungen, in denen es drankommt. */
export default async function ThemaSeite({ params }: Props) {
  const nutzer = await nutzerPflicht();
  const { fach: fachSlug, thema: themaSlug } = await params;
  const fach = await fachLesen(fachSlug);
  const thema = fach ? await themaLesen(fach.slug, themaSlug, await inhaltOptionen(nutzer)) : null;
  if (!fach || !thema) notFound();
  const { kommend } = aufteilen(
    (await pruefungenLesen(await inhaltOptionen(nutzer))).filter((p) => p.themen.some((t) => t.id === thema.id)),
  );

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 8 }}>
        <Link href={`/${fach.slug}`} className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← {fach.name}
        </Link>
        <div className="reihe" style={{ gap: 8 }}>
          {kommend.map((p) => (
            <Link key={p.id} href={`/pruefungen/${p.id}`} className="abzeichen" style={{ textDecoration: "none" }}>
              {p.titel}: {datumKurz(p.datum)} ({abstandText(p.datum)})
            </Link>
          ))}
          {!thema.sichtbar && <span className="abzeichen grau">unsichtbar (nur Admin)</span>}
          <span className="leise klein mono">{datumKurz(thema.datum)}</span>
        </div>
        <div className="reihe" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
          <h1>{thema.titel}</h1>
          <MerkStern eintrag={{ id: thema.id, titel: thema.titel, unter: fach.name, href: `/${fach.slug}/${thema.slug}` }} />
        </div>
        {thema.beschreibung && <p className="lead">{thema.beschreibung}</p>}
      </header>

      {thema.bereiche.length === 0 ? (
        <p className="panel leise">In diesem Thema gibt es noch keine Bereiche.</p>
      ) : (
        <div className="kacheln">
          {thema.bereiche.map((b) => (
            <Link key={b.id} href={`/${fach.slug}/${thema.slug}/${b.slug}`} className="kachel">
              <span className="symbol" aria-hidden>
                {b.symbol ?? b.titel.charAt(0)}
              </span>
              <h2>{b.titel}</h2>
              {b.beschreibung && <span className="leise klein">{b.beschreibung}</span>}
              {!b.sichtbar && <span className="abzeichen grau">unsichtbar (nur Admin)</span>}
            </Link>
          ))}
        </div>
      )}

      <details className="panel wunsch-box">
        <summary>💡 Fehlt dir hier was? Stoff wünschen</summary>
        <WunschFormular fest={{ wert: `${fach.slug}/${thema.slug}`, name: thema.titel }} kompakt />
        <Link href="/wuensche" className="klein" style={{ justifySelf: "start" }}>
          Alle Wünsche ansehen →
        </Link>
      </details>
    </main>
  );
}
