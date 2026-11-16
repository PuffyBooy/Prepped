import { desc, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { besuch } from "@/lib/db/schema";
import { heuteInWien } from "@/lib/zeit";

const TAGE = 30;
const zahl = (n: number) => n.toLocaleString("de-AT");

/** Die letzten 30 Tage (Wiener Datum), ältester zuerst */
function zeitraum() {
  const ab = new Date(Date.now() - (TAGE - 1) * 86_400_000);
  return Array.from({ length: TAGE }, (_, i) => heuteInWien(new Date(ab.getTime() + i * 86_400_000)));
}

/** Besucher der letzten 30 Tage – nur von Leuten, die „Statistik“ im Cookie-Banner erlaubt haben. */
export default async function Besucher() {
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
      <h2>Besucher (30 Tage)</h2>
      <p className="leise klein">Nur wer im Cookie-Banner „Statistik“ erlaubt hat. Ohne IP-Adressen, nach 14 Monaten gelöscht.</p>
      <div className="zahlen">
        <div className="zahl-kachel">
          <b>{zahl(s.besucher)}</b>
          <span>Besucher</span>
        </div>
        <div className="zahl-kachel">
          <b>{zahl(s.neu)}</b>
          <span>davon neu</span>
        </div>
        <div className="zahl-kachel">
          <b>{zahl(s.ohneLogin)}</b>
          <span>ohne Login (Startseite, Demo)</span>
        </div>
        <div className="zahl-kachel">
          <b>{zahl(s.aufrufe)}</b>
          <span>Seitenaufrufe</span>
        </div>
      </div>
      <div className="besucher-kurve" aria-label="Besucher pro Tag">
        {tage.map((t) => {
          const z = nachTag.get(t);
          return (
            <span key={t} title={`${Number(t.slice(8))}.${Number(t.slice(5, 7))}.: ${z?.besucher ?? 0} Besucher, ${z?.aufrufe ?? 0} Aufrufe`}>
              <i style={{ height: `${((z?.besucher ?? 0) / max) * 100}%` }} />
            </span>
          );
        })}
      </div>
      <div className="formular-raster" style={{ alignItems: "start" }}>
        <table>
          <thead>
            <tr>
              <th>Seite</th>
              <th className="zahl">Aufrufe</th>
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
                  Noch keine Daten.
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <table>
          <thead>
            <tr>
              <th>Gekommen von</th>
              <th className="zahl">Besucher</th>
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
