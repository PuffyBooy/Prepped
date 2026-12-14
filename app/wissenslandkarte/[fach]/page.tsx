import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SchalterBeta from "@/components/SchalterBeta";
import { fachLesen, themenLesen } from "@/lib/inhalte";
import { schalterAn } from "@/lib/schalter";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { darfThemaBearbeiten } from "@/lib/stoff";
import { fachStil } from "@/lib/stile/faecher";
import { kantenLesen, leererStand, standLesen } from "@/lib/wissenslandkarte";
import { kantenZwischen } from "@/lib/wissenslandkarte-netz";
import { inhaltOptionen } from "@/lib/zugang";
import { TEXTE } from "../texte";
import Karte from "./Karte";

type Props = { params: Promise<{ fach: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [fach, sprache] = await Promise.all([fachLesen((await params).fach), spracheAktuell()]);
  const t = TEXTE[sprache];
  return { title: fach ? `${t.titel} ${fach.name}` : t.titel };
}

/**
 * Wissenslandkarte eines Fachs. Themen wie auf der Fachseite (app/[fach]/page.tsx): themenLesen mit den Rechten der
 * Person, ohne Nachschlage-Seiten. Pfeile nur zwischen Themen, die die Person sieht.
 */
export default async function FachKarteSeite({ params }: Props) {
  const ich = await nutzerPflicht();
  const t = TEXTE[await spracheAktuell()];
  const { fach: slug } = await params;
  const fach = await fachLesen(slug);
  if (!fach) notFound();
  const themen = (await themenLesen(fach.slug, await inhaltOptionen(ich))).filter((x) => !x.nachschlagen);
  if (themen.length === 0 && ich.rolle !== "admin") notFound();
  const ids = themen.map((x) => x.id);
  const mitStand = ich.rolle === "mitglied" && !ich.ansichtVon;
  const lehrend = (ich.rolle === "admin" || ich.rolle === "lehrkraft") && !ich.ansichtVon && !ich.demo;
  const [stand, alleKanten, editierbar, uebungen, fehlerheft, erklaeren] = await Promise.all([
    mitStand ? standLesen(ich.id, ids, fach.slug) : Promise.resolve(leererStand(ids)),
    kantenLesen(fach.slug),
    lehrend ? Promise.all(ids.map(async (id) => ((await darfThemaBearbeiten(ich, id)) ? id : null))) : Promise.resolve([]),
    schalterAn("uebungen", ich),
    schalterAn("fehlerheft", ich),
    schalterAn("erklaer_zurueck", ich),
  ]);
  const sichtbar = new Set(kantenZwischen(alleKanten, ids).map((k) => `${k.themaId}>${k.brauchtId}`));
  const kanten = alleKanten.filter((k) => sichtbar.has(`${k.themaId}>${k.brauchtId}`));

  return (
    <main className="seite seite-breit fach-farbe karte-seite" style={fachStil(fach.slug)}>
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker brotkrumen">
          <span className="fach-punkt" aria-hidden />
          <Link href="/wissenslandkarte">{t.titel}</Link> <span aria-hidden>/</span> <Link href={`/${fach.slug}`}>{fach.name}</Link>
        </p>
        <h1>
          <span className="mark">{fach.name}</span> <SchalterBeta schalter="wissenslandkarte" />
        </h1>
        <p className="lead">{t.fachLead}</p>
      </header>
      <Karte
        fach={{ slug: fach.slug, name: fach.name }}
        themen={themen.map((x) => {
          const s = stand.get(x.id)!;
          return { id: x.id, slug: x.slug, titel: x.titel, beschreibung: x.beschreibung, stand: s.stand, stufe: s.stufe, aufrufe: s.aufrufe, quote: s.quote, fehlerOffen: s.fehlerOffen, erklaert: s.erklaert };
        })}
        kanten={kanten}
        editierbar={editierbar.filter((x): x is string => Boolean(x))}
        mitStand={mitStand}
        links={{ uebungen: uebungen && ich.rolle === "mitglied", fehlerheft: uebungen && fehlerheft && ich.rolle === "mitglied", erklaeren: uebungen && erklaeren && ich.rolle === "mitglied" }}
      />
    </main>
  );
}
