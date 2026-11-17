import { desc, gte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { seitenaufruf, tutorFrage, user } from "@/lib/db/schema";
import { faecherLesen } from "@/lib/inhalte";
import { heuteInWien } from "@/lib/zeit";
import Besucher from "../Besucher";
import { adminPflicht } from "@/lib/session";

const TAGE = 14;
const zahl = (n: number) => n.toLocaleString("de-AT");

function letzteTage(anzahl: number): string[] {
  const tage: string[] = [];
  const jetzt = Date.now();
  // heute zuerst, dann rückwärts
  for (let i = 0; i < anzahl; i++) tage.push(heuteInWien(new Date(jetzt - i * 86_400_000)));
  return [...new Set(tage)];
}

/** Statistik: Seitenaufrufe pro Thema und Nutzer, KI-Fragen pro Nutzer und Tag, Token-Verbrauch. */
export const metadata = { title: "Nutzung" };

export default async function StatistikSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const tage = letzteTage(TAGE);
  const nutzerName = sql<string | null>`coalesce(${user.displayUsername}, ${user.username})`;

  const [summen, proThema, proNutzer, fragenTage, tokenProNutzer, faecher] = await Promise.all([
    db
      .select({
        nutzer: sql<number>`(select count(*)::int from ${user})`,
        aufrufe: sql<number>`(select count(*)::int from ${seitenaufruf})`,
        fragen: sql<number>`(select count(*)::int from ${tutorFrage})`,
        input: sql<number>`(select coalesce(sum(${tutorFrage.inputTokens}), 0)::bigint from ${tutorFrage})`,
        output: sql<number>`(select coalesce(sum(${tutorFrage.outputTokens}), 0)::bigint from ${tutorFrage})`,
      })
      .from(sql`(select 1) as eins`),
    db
      .select({
        themaId: seitenaufruf.themaId,
        aufrufe: sql<number>`count(*)::int`,
        personen: sql<number>`count(distinct ${seitenaufruf.userId})::int`,
      })
      .from(seitenaufruf)
      .groupBy(seitenaufruf.themaId)
      .orderBy(desc(sql`count(*)`)),
    db
      .select({ name: nutzerName, aufrufe: sql<number>`count(*)::int`, themen: sql<number>`count(distinct ${seitenaufruf.themaId})::int` })
      .from(seitenaufruf)
      .leftJoin(user, sql`${user.id} = ${seitenaufruf.userId}`)
      .groupBy(nutzerName)
      .orderBy(desc(sql`count(*)`)),
    db
      .select({ name: nutzerName, tag: tutorFrage.tag, fragen: sql<number>`count(*)::int` })
      .from(tutorFrage)
      .leftJoin(user, sql`${user.id} = ${tutorFrage.userId}`)
      .where(gte(tutorFrage.tag, tage[tage.length - 1]))
      .groupBy(nutzerName, tutorFrage.tag),
    db
      .select({
        name: nutzerName,
        fragen: sql<number>`count(*)::int`,
        tokens: sql<number>`(coalesce(sum(${tutorFrage.inputTokens}), 0) + coalesce(sum(${tutorFrage.outputTokens}), 0))::bigint`,
      })
      .from(tutorFrage)
      .leftJoin(user, sql`${user.id} = ${tutorFrage.userId}`)
      .groupBy(nutzerName)
      .orderBy(desc(sql`count(*)`)),
    faecherLesen({ auchUnsichtbare: true }),
  ]);

  const s = summen[0];
  // Bereich-ID → lesbarer Name, z. B. "Chemie: Kohlenwasserstoffe – Lernkarten"
  const titel = new Map(
    faecher.flatMap((f) => f.themen.flatMap((t) => t.bereiche.map((b) => [b.id, `${f.name}: ${t.titel} – ${b.titel}`] as const))),
  );
  const maxAufrufe = Math.max(1, ...proThema.map((t) => t.aufrufe));

  // Tabelle Nutzer × Tag aufbauen
  const matrix = new Map<string, Map<string, number>>();
  for (const z of fragenTage) {
    const name = z.name ?? "(gelöscht)";
    if (!matrix.has(name)) matrix.set(name, new Map());
    matrix.get(name)!.set(z.tag, z.fragen);
  }
  const matrixZeilen = [...matrix.entries()].sort((a, b) => a[0].localeCompare(b[0], "de"));
  const tagKurz = (t: string) => `${Number(t.slice(8, 10))}.${Number(t.slice(5, 7))}.`;

  return (
    <div className="stapel" style={{ gap: 20 }}>
      <div className="zahlen">
        <div className="zahl-kachel">
          <b>{zahl(s.nutzer)}</b>
          <span>Nutzer</span>
        </div>
        <div className="zahl-kachel">
          <b>{zahl(s.aufrufe)}</b>
          <span>Seitenaufrufe</span>
        </div>
        <div className="zahl-kachel">
          <b>{zahl(s.fragen)}</b>
          <span>KI-Fragen gesamt</span>
        </div>
        <div className="zahl-kachel">
          <b>{zahl(Number(s.input) + Number(s.output))}</b>
          <span>
            Tokens gesamt
            <br />
            <span className="mono klein">
              {zahl(Number(s.input))} rein · {zahl(Number(s.output))} raus
            </span>
          </span>
        </div>
      </div>

      <Besucher />

      <section className="panel">
        <h2>Seitenaufrufe pro Bereich</h2>
        {proThema.length === 0 ? (
          <p className="leise">Noch keine Aufrufe.</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>Bereich</th>
                  <th className="zahl">Aufrufe</th>
                  <th className="zahl">Personen</th>
                  <th style={{ width: "30%" }} />
                </tr>
              </thead>
              <tbody>
                {proThema.map((t) => (
                  <tr key={t.themaId}>
                    <td>
                      {titel.get(t.themaId) ?? <span className="mono">{t.themaId}</span>}
                      {!titel.has(t.themaId) && <span className="leise klein"> (Ordner gibt es nicht mehr)</span>}
                    </td>
                    <td className="zahl">{zahl(t.aufrufe)}</td>
                    <td className="zahl">{zahl(t.personen)}</td>
                    <td>
                      <div className="balken" aria-hidden>
                        <i style={{ width: `${(t.aufrufe / maxAufrufe) * 100}%` }} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Seitenaufrufe pro Nutzer</h2>
        {proNutzer.length === 0 ? (
          <p className="leise">Noch keine Aufrufe.</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nutzer</th>
                  <th className="zahl">Aufrufe</th>
                  <th className="zahl">verschiedene Themen</th>
                </tr>
              </thead>
              <tbody>
                {proNutzer.map((n) => (
                  <tr key={n.name ?? "-"}>
                    <td className="mono">{n.name ?? "(gelöschte Nutzer)"}</td>
                    <td className="zahl">{zahl(n.aufrufe)}</td>
                    <td className="zahl">{zahl(n.themen)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>KI-Fragen pro Nutzer und Tag</h2>
        <p className="leise klein">Die letzten {TAGE} Tage, heute ganz links.</p>
        {matrixZeilen.length === 0 ? (
          <p className="leise">In den letzten {TAGE} Tagen keine Fragen.</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nutzer</th>
                  {tage.map((t, i) => (
                    <th key={t} className="zahl">
                      {i === 0 ? "heute" : tagKurz(t)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrixZeilen.map(([name, werte]) => (
                  <tr key={name}>
                    <td className="mono">{name}</td>
                    {tage.map((t) => (
                      <td key={t} className="zahl" style={werte.get(t) ? undefined : { color: "var(--line)" }}>
                        {werte.get(t) ?? "·"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Token-Verbrauch pro Nutzer (gesamt)</h2>
        {tokenProNutzer.length === 0 ? (
          <p className="leise">Noch keine Fragen.</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nutzer</th>
                  <th className="zahl">Fragen</th>
                  <th className="zahl">Tokens</th>
                </tr>
              </thead>
              <tbody>
                {tokenProNutzer.map((n) => (
                  <tr key={n.name ?? "-"}>
                    <td className="mono">{n.name ?? "(gelöschte Nutzer)"}</td>
                    <td className="zahl">{zahl(n.fragen)}</td>
                    <td className="zahl">{zahl(Number(n.tokens))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="leise klein">
          Was das kostet, siehst du genau in der Anthropic-Konsole (console.anthropic.com → Usage). Grob gilt bei Claude
          Haiku 5.5: 1 Million Tokens rein ≈ 0,10 $, raus ≈ 0,50 $.
        </p>
      </section>
    </div>
  );
}
