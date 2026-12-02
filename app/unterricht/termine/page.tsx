import { inhaltOptionen } from "@/lib/zugang";
import type { Metadata } from "next";
import Link from "next/link";
import { and, gte, inArray, lte, sql } from "drizzle-orm";
import TermineImport from "./TermineImport";
import { db } from "@/lib/db";
import { pruefung } from "@/lib/db/schema";
import { versandZuPruefungen } from "@/lib/erinnerungen";
import { faecherLesen } from "@/lib/inhalte";
import { budgetStand } from "@/lib/ki-bau";
import { kurseDerLehrkraft } from "@/lib/kurse";
import { ARTEN, abstandText } from "@/lib/pruefungen";
import { lehrkraftPflicht } from "@/lib/session";
import { datumKurz } from "@/lib/zeit";

export const metadata: Metadata = { title: "Termine" };

/** Alle kommenden Prüfungen der eigenen Kurse mit Stand des Stoffs, dazu der Import des Schularbeitsplans. */
export default async function TerminePage() {
  const ich = await lehrkraftPflicht();
  // Demo: nur der allgemeine Stoff (nichts, was Lehrkräfte selbst angelegt haben)
  const faecher = await faecherLesen(ich.demo ? await inhaltOptionen(ich) : { auchUnsichtbare: true });
  const namen = new Map(faecher.map((f) => [f.slug, f.name]));
  const themen = new Map(faecher.flatMap((f) => f.themen.map((t) => [t.id, t] as const)));
  const [kurse, budget] = await Promise.all([kurseDerLehrkraft(ich, namen), budgetStand(ich)]);
  const kursName = new Map(kurse.map((k) => [k.id, k.anzeige]));
  const liste = kurse.length
    ? await db
        .select()
        .from(pruefung)
        .where(
          and(
            inArray(
              pruefung.kursId,
              kurse.map((k) => k.id),
            ),
            gte(pruefung.datum, sql`(now() at time zone 'Europe/Vienna')::date - 7`),
            lte(pruefung.datum, sql`(now() at time zone 'Europe/Vienna')::date + 200`),
          ),
        )
        .orderBy(pruefung.datum)
    : [];
  const versand = await versandZuPruefungen(liste.map((p) => p.id));

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <Link href="/unterricht" className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← Unterricht
        </Link>
        <h1>Termine</h1>
        <p className="lead">
          Schularbeiten und Tests deiner Kurse. Erinnerungen gehen automatisch raus.
        </p>
      </header>

      <section className="panel stapel">
        <h2>Kommende Prüfungen</h2>
        {liste.length === 0 ? (
          <p className="leise">Noch keine Termine. Trag sie auf der Kursseite ein oder lies unten den Schularbeitsplan ein.</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>Datum</th>
                  <th>Kurs</th>
                  <th>Prüfung</th>
                  <th>Stoff</th>
                  <th>Erinnert</th>
                </tr>
              </thead>
              <tbody>
                {liste.map((p) => {
                  // Prüfungen speichern die Themen als Ordnernamen im Fach
                  const t = p.themen.map((slug) => themen.get(slug.includes("/") ? slug : `${p.fach}/${slug}`)).filter((x) => x !== undefined);
                  const ohne = t.filter((x) => !x.sichtbar || x.bereiche.filter((b) => b.sichtbar).length === 0);
                  return (
                    <tr key={p.id}>
                      <td className="mono klein">
                        {datumKurz(p.datum)}
                        <br />
                        <span className="leise">{abstandText(p.datum)}</span>
                      </td>
                      <td>
                        <Link href={`/unterricht/kurs/${p.kursId}#pruefungen`}>{kursName.get(p.kursId!) ?? "Kurs"}</Link>
                      </td>
                      <td>
                        <b>{p.titel}</b> <span className="leise klein">{p.art}</span>
                        {p.notiz && <div className="leise klein">{p.notiz}</div>}
                      </td>
                      <td className="klein">
                        {t.length === 0 ? (
                          <span className="abzeichen" style={{ background: "var(--warn-soft)", color: "var(--warn)" }}>
                            kein Stoff zugeordnet
                          </span>
                        ) : ohne.length ? (
                          <span className="abzeichen" style={{ background: "var(--warn-soft)", color: "var(--warn)" }}>
                            ohne Seiten: {ohne.map((x) => x.titel).join(", ")}
                          </span>
                        ) : (
                          <span className="abzeichen gruen">✓ {t.map((x) => x.titel).join(", ")}</span>
                        )}
                      </td>
                      <td className="klein leise">{versand.get(p.id) ? `${versand.get(p.id)} Mails` : "–"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="leise klein">
          Stoff ordnest du einer Prüfung auf der Kursseite zu (Prüfungen → Themen anhaken). Erinnerungen abbestellen: <Link href="/konto/benachrichtigungen#erinnerungen">Mein Konto</Link>.
        </p>
      </section>

      <section className="panel stapel">
        <h2>Schularbeitsplan einlesen</h2>
        <p className="leise klein">
          Die KI liest die Termine aus und schlägt passende Kurse vor (Klasse + Fach). Du prüfst alles, bevor es übernommen wird. Übernehmen kannst du nur
          Termine für Kurse, die du unterrichtest.
        </p>
        <TermineImport kurse={kurse.map((k) => ({ id: k.id, name: k.anzeige }))} arten={ARTEN} ki={{ aktiv: budget.aktiv, grund: budget.grund }} />
      </section>
    </main>
  );
}
