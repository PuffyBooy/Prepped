import { desc, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { besuch } from "@/lib/db/schema";
import { heuteInWien } from "@/lib/zeit";
import { SPRACHEN } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

const TAGE = 30;

/** Die letzten 30 Tage (Wiener Datum), ältester zuerst */
function zeitraum() {
  const ab = new Date(Date.now() - (TAGE - 1) * 86_400_000);
  return Array.from({ length: TAGE }, (_, i) => heuteInWien(new Date(ab.getTime() + i * 86_400_000)));
}

/** Besucher der letzten 30 Tage – nur von Leuten, die „Statistik“ im Cookie-Banner erlaubt haben. */
export default async function Besucher() {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].besucher;
  const zahl = (n: number) => n.toLocaleString(SPRACHEN[sprache].intl);
  const tage = zeitraum();
  const seit = tage[0];
  const filter = gte(besuch.tag, seit);
  const [proTag, seiten, quellen, geraete, summe] = await Promise.all([
    db
      .select({ tag: besuch.tag, aufrufe: sql<number>`count(*)::int`, besucher: sql<number>`count(distinct ${besuch.besucher})::int` })
      .from(besuch)
      .where(filter)
      .groupBy(besuch.tag),
    db.select({ pfad: besuch.pfad, n: sql<number>`count(*)::int` }).from(besuch).where(filter).groupBy(besuch.pfad).orderBy(desc(sql`count(*)`)).limit(8),
    db
      .select({ quelle: besuch.quelle, n: sql<number>`count(distinct ${besuch.besucher})::int` })
      .from(besuch)
      .where(sql`${filter} and ${besuch.quelle} <> ''`)
      .groupBy(besuch.quelle)
      .orderBy(desc(sql`count(distinct ${besuch.besucher})`))
      .limit(6),
    db.select({ geraet: besuch.geraet, n: sql<number>`count(distinct ${besuch.besucher})::int` }).from(besuch).where(filter).groupBy(besuch.geraet),
    db
      .select({
        besucher: sql<number>`count(distinct ${besuch.besucher})::int`,
        aufrufe: sql<number>`count(*)::int`,
        neu: sql<number>`count(*) filter (where ${besuch.neu})::int`,
        ohneLogin: sql<number>`count(distinct ${besuch.besucher}) filter (where not ${besuch.angemeldet})::int`,
      })
      .from(besuch)
      .where(filter),
  ]);
  const s = summe[0];
  const nachTag = new Map(proTag.map((t) => [t.tag, t]));
  const max = Math.max(1, ...proTag.map((t) => t.besucher));
  const alleGeraete = geraete.reduce((a, g) => a + g.n, 0) || 1;

  return (
    <section className="panel">
      <h2>{t.titel}</h2>
      <p className="leise klein">{t.hinweis}</p>
      <div className="zahlen">
        <div className="zahl-kachel">
          <b>{zahl(s.besucher)}</b>
          <span>{t.besucher}</span>
        </div>
        <div className="zahl-kachel">
          <b>{zahl(s.neu)}</b>
          <span>{t.neu}</span>
        </div>
        <div className="zahl-kachel">
          <b>{zahl(s.ohneLogin)}</b>
          <span>{t.ohneLogin}</span>
        </div>
        <div className="zahl-kachel">
          <b>{zahl(s.aufrufe)}</b>
          <span>{t.aufrufe}</span>
        </div>
      </div>
      <div className="besucher-kurve" aria-label={t.proTag}>
        {tage.map((tag) => {
          const z = nachTag.get(tag);
          return (
            <span key={tag} title={t.tag(Number(tag.slice(8)), Number(tag.slice(5, 7)), z?.besucher ?? 0, z?.aufrufe ?? 0)}>
              <i style={{ height: `${((z?.besucher ?? 0) / max) * 100}%` }} />
            </span>
          );
        })}
      </div>
      <div className="formular-raster" style={{ alignItems: "start" }}>
        <table>
          <thead>
            <tr>
              <th>{t.seite}</th>
              <th className="zahl">{t.aufrufeKurz}</th>
            </tr>
          </thead>
          <tbody>
            {seiten.map((x) => (
              <tr key={x.pfad}>
                <td className="mono klein">{x.pfad}</td>
                <td className="zahl">{zahl(x.n)}</td>
              </tr>
            ))}
            {seiten.length === 0 && (
              <tr>
                <td colSpan={2} className="leise">
                  {t.leer}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <table>
          <thead>
            <tr>
              <th>{t.quelle}</th>
              <th className="zahl">{t.besucher}</th>
            </tr>
          </thead>
          <tbody>
            {quellen.map((x) => (
              <tr key={x.quelle}>
                <td className="mono klein">{x.quelle}</td>
                <td className="zahl">{zahl(x.n)}</td>
              </tr>
            ))}
            {geraete.map((g) => (
              <tr key={g.geraet}>
                <td className="klein">{g.geraet}</td>
                <td className="zahl">{Math.round((g.n / alleGeraete) * 100)} %</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
