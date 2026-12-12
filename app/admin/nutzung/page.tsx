import { desc, gte, sql } from "drizzle-orm";
import ReiterGruppe from "@/components/ReiterGruppe";
import { db } from "@/lib/db";
import { seitenaufruf, tutorFrage, user } from "@/lib/db/schema";
import { faecherLesen } from "@/lib/inhalte";
import { heuteInWien } from "@/lib/zeit";
import Besucher from "../Besucher";
import { adminPflicht } from "@/lib/session";
import { dollar } from "@/lib/ki-bau";
import { aufschluesselung, bremseStand, type BudgetZeile, type Posten } from "@/lib/kostenbremse";
import BremseFormular from "./BremseFormular";
import { spracheAktuell } from "@/lib/sprache-server";
import type { Sprache } from "@/lib/sprache";
import { TEXTE } from "./texte";

const TAGE = 14;

function letzteTage(anzahl: number): string[] {
  const tage: string[] = [];
  const jetzt = Date.now();
  // heute zuerst, dann rückwärts
  for (let i = 0; i < anzahl; i++) tage.push(heuteInWien(new Date(jetzt - i * 86_400_000)));
  return [...new Set(tage)];
}

/** Eine Aufschlüsselung der KI-Kosten des Monats (nach Tag, Schule, Plan, Aufgabe oder Modell) */
function PostenTabelle({ spalte, posten, id, sprache }: { spalte: string; posten: Posten[]; id: string; sprache: Sprache }) {
  const t = TEXTE[sprache];
  const max = Math.max(1, ...posten.map((p) => p.kosten));
  return (
    <div className="stapel" style={{ gap: 6 }} id={id}>
      {posten.length === 0 ? (
        <p className="leise klein">{t.nochNichts}</p>
      ) : (
        <div className="tabelle-wrap">
          <table>
            <thead>
              <tr>
                <th>{spalte}</th>
                <th className="zahl">{t.kosten}</th>
                <th style={{ width: "30%" }} />
              </tr>
            </thead>
            <tbody>
              {posten.map((p) => (
                <tr key={p.name}>
                  <td>{p.name}</td>
                  <td className="zahl mono">{dollar(p.kosten)}</td>
                  <td>
                    <div className="balken" aria-hidden>
                      <i style={{ width: `${(p.kosten / max) * 100}%`, background: "var(--lime)" }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function BudgetZeileAnzeige({ z, sprache }: { z: BudgetZeile; sprache: Sprache }) {
  const t = TEXTE[sprache];
  return (
    <tr data-budget={z.art === "gesamt" ? "gesamt" : `schule-${z.id}`}>
      <td>{z.name}</td>
      <td className="zahl mono">
        {dollar(z.verbraucht)} / {z.budget > 0 ? dollar(z.budget) : t.keinBudget}
      </td>
      <td className="zahl mono">{z.budget > 0 ? `${z.prozent} %` : "–"}</td>
      <td>
        {z.budget > 0 && (
          <div className="balken" aria-hidden>
            <i style={{ width: `${Math.min(100, z.prozent)}%` }} />
          </div>
        )}
      </td>
      <td>{z.gedrosselt ? <span className="abzeichen warn">{t.gedrosselt}</span> : <span className="leise">{t.nein}</span>}</td>
    </tr>
  );
}

/** Statistik: KI-Kostenbremse und -Kosten des Monats, Seitenaufrufe pro Thema und Nutzer, KI-Fragen pro Nutzer und Tag, Token-Verbrauch. */
export async function generateMetadata() {
  return { title: TEXTE[await spracheAktuell()].titel };
}

export default async function StatistikSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const sprache = await spracheAktuell();
  const tx = TEXTE[sprache];
  const zahl = (n: number) => n.toLocaleString(tx.intl);
  const tage = letzteTage(TAGE);
  const nutzerName = sql<string | null>`coalesce(${user.displayUsername}, ${user.username})`;

  const [stand, kosten, summen, proThema, proNutzer, fragenTage, tokenProNutzer, faecher] = await Promise.all([
    bremseStand(),
    aufschluesselung(),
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
    const name = z.name ?? tx.geloescht;
    if (!matrix.has(name)) matrix.set(name, new Map());
    matrix.get(name)!.set(z.tag, z.fragen);
  }
  const matrixZeilen = [...matrix.entries()].sort((a, b) => a[0].localeCompare(b[0], "de"));
  const tagKurz = (t: string) => `${Number(t.slice(8, 10))}.${Number(t.slice(5, 7))}.`;

  const monatName = new Date(`${stand.monat}-15T12:00:00Z`).toLocaleDateString(tx.intl, { month: "long", year: "numeric" });

  return (
    <div className="stapel" style={{ gap: 20 }}>
      <section className="panel stapel" id="kostenbremse">
        <h2>{tx.bremseTitel(monatName)}</h2>
        <p className="leise klein">
          {tx.bremseHilfe(kosten.tutorModell, stand.einstellung.drosselFragen, stand.einstellung.uploadsPausieren, stand.einstellung.an)}
        </p>
        <div className="tabelle-wrap">
          <table>
            <thead>
              <tr>
                <th>{tx.budget}</th>
                <th className="zahl">{tx.verbrauchtBudget}</th>
                <th className="zahl">{tx.anteil}</th>
                <th style={{ width: "25%" }} />
                <th>{tx.gedrosselt}</th>
              </tr>
            </thead>
            <tbody>
              <BudgetZeileAnzeige z={stand.gesamt} sprache={sprache} />
              {stand.schulen.map((z) => (
                <BudgetZeileAnzeige key={z.id} z={z} sprache={sprache} />
              ))}
            </tbody>
          </table>
        </div>
        <BremseFormular w={stand.einstellung} />
      </section>

      <section className="panel stapel" id="ki-kosten-monat">
        <h2>{tx.kostenMonat}</h2>
        <p className="leise klein">{tx.kostenMonatHilfe}</p>
        <ReiterGruppe
          label={tx.aufschluesseln}
          reiter={[
            { id: "aufgabe", text: tx.nachAufgabe },
            { id: "modell", text: tx.nachModell },
            { id: "schule", text: tx.nachSchule },
            { id: "plan", text: tx.nachPlan },
            { id: "tag", text: tx.nachTag },
          ]}
        >
          {[
            <PostenTabelle key="aufgabe" id="kosten-aufgabe" spalte={tx.aufgabe} posten={kosten.aufgaben} sprache={sprache} />,
            <PostenTabelle key="modell" id="kosten-modell" spalte={tx.modell} posten={kosten.modelle} sprache={sprache} />,
            <PostenTabelle key="schule" id="kosten-schule" spalte={tx.schule} posten={kosten.schulen} sprache={sprache} />,
            <PostenTabelle key="plan" id="kosten-plan" spalte={tx.plan} posten={kosten.plaene} sprache={sprache} />,
            <PostenTabelle key="tag" id="kosten-tag" spalte={tx.tag} posten={kosten.tage} sprache={sprache} />,
          ]}
        </ReiterGruppe>
      </section>

      <div className="zahlen">
        <div className="zahl-kachel">
          <b>{zahl(s.nutzer)}</b>
          <span>{tx.nutzer}</span>
        </div>
        <div className="zahl-kachel">
          <b>{zahl(s.aufrufe)}</b>
          <span>{tx.seitenaufrufe}</span>
        </div>
        <div className="zahl-kachel">
          <b>{zahl(s.fragen)}</b>
          <span>{tx.kiFragenGesamt}</span>
        </div>
        <div className="zahl-kachel">
          <b>{zahl(Number(s.input) + Number(s.output))}</b>
          <span>
            {tx.tokensGesamt}
            <br />
            <span className="mono klein">
              {tx.reinRaus(zahl(Number(s.input)), zahl(Number(s.output)))}
            </span>
          </span>
        </div>
      </div>

      <Besucher />

      <section className="panel">
        <h2>{tx.proBereich}</h2>
        {proThema.length === 0 ? (
          <p className="leise">{tx.keineAufrufe}</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>{tx.bereich}</th>
                  <th className="zahl">{tx.aufrufe}</th>
                  <th className="zahl">{tx.personen}</th>
                  <th style={{ width: "30%" }} />
                </tr>
              </thead>
              <tbody>
                {proThema.map((t) => (
                  <tr key={t.themaId}>
                    <td>
                      {titel.get(t.themaId) ?? <span className="mono">{t.themaId}</span>}
                      {!titel.has(t.themaId) && <span className="leise klein">{tx.ordnerWeg}</span>}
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
        <h2>{tx.proNutzer}</h2>
        {proNutzer.length === 0 ? (
          <p className="leise">{tx.keineAufrufe}</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>{tx.nutzer}</th>
                  <th className="zahl">{tx.aufrufe}</th>
                  <th className="zahl">{tx.verschiedeneThemen}</th>
                </tr>
              </thead>
              <tbody>
                {proNutzer.map((n) => (
                  <tr key={n.name ?? "-"}>
                    <td className="mono">{n.name ?? tx.geloeschteNutzer}</td>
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
        <h2>{tx.fragenProTag}</h2>
        <p className="leise klein">{tx.letzteTage(TAGE)}</p>
        {matrixZeilen.length === 0 ? (
          <p className="leise">{tx.keineFragenTage(TAGE)}</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>{tx.nutzer}</th>
                  {tage.map((t, i) => (
                    <th key={t} className="zahl">
                      {i === 0 ? tx.heute : tagKurz(t)}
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
        <h2>{tx.tokenProNutzer}</h2>
        {tokenProNutzer.length === 0 ? (
          <p className="leise">{tx.keineFragen}</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>{tx.nutzer}</th>
                  <th className="zahl">{tx.fragen}</th>
                  <th className="zahl">{tx.tokens}</th>
                </tr>
              </thead>
              <tbody>
                {tokenProNutzer.map((n) => (
                  <tr key={n.name ?? "-"}>
                    <td className="mono">{n.name ?? tx.geloeschteNutzer}</td>
                    <td className="zahl">{zahl(n.fragen)}</td>
                    <td className="zahl">{zahl(Number(n.tokens))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="leise klein">{tx.konsole}</p>
      </section>
    </div>
  );
}
