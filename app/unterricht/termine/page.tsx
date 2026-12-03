import { inhaltOptionen } from "@/lib/zugang";
import type { Metadata } from "next";
import Link from "next/link";
import Ikon from "@/components/Ikon";
import LeerZustand from "@/components/LeerZustand";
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
    <main className="seite la-seite">
      <Link href="/unterricht" className="la-zurueck">
        <Ikon name="zurueck" />
        Unterricht
      </Link>
      <header className="la-skopf">
        <div>
          <span className="la-kicker">Prüfungen</span>
          <h1>Termine</h1>
          <p className="la-unter">Schularbeiten und Tests deiner Kurse. Erinnerungen gehen automatisch raus.</p>
        </div>
      </header>

      <section className="la-kachel la-abschnitt">
        <div className="la-a-kopf">
          <div>
            <h2>Kommende Prüfungen</h2>
            <p>Stoff ordnest du einer Prüfung auf der Kursseite zu.</p>
          </div>
        </div>
        {liste.length === 0 ? (
          <LeerZustand
            ikon="termine"
            titel="Noch keine Termine"
            text={kurse.length ? "Lies den Schularbeitsplan ein – die Termine landen dann in deinen Kursen. Einzelne trägst du auf der Kursseite ein." : "Lies den Schularbeitsplan ein – die Termine landen dann in deinen Kursen."}
            knopf={{ href: "#plan", text: "Schularbeitsplan einlesen" }}
            neben={kurse.length ? undefined : { href: "/unterricht/kurs-neu", text: "Erst Kurs anlegen" }}
          />
        ) : (
          <div className="tabelle-wrap">
            <table className="la-tab la-termine-tab">
              <thead>
                <tr>
                  <th>Datum</th>
                  <th>Kurs</th>
                  <th>Prüfung</th>
                  <th>Stoff</th>
                  <th className="r">Erinnert</th>
                </tr>
              </thead>
              <tbody>
                {liste.map((p) => {
                  // Prüfungen speichern die Themen als Ordnernamen im Fach
                  const t = p.themen.map((slug) => themen.get(slug.includes("/") ? slug : `${p.fach}/${slug}`)).filter((x) => x !== undefined);
                  const ohne = t.filter((x) => !x.sichtbar || x.bereiche.filter((b) => b.sichtbar).length === 0);
                  return (
                    <tr key={p.id}>
                      <td data-titel="Datum">
                        <b>{datumKurz(p.datum)}</b>
                        <small className="la-unter-text">{abstandText(p.datum)}</small>
                      </td>
                      <td data-titel="Kurs">
                        <Link href={`/unterricht/kurs/${p.kursId}#pruefungen`}>{kursName.get(p.kursId!) ?? "Kurs"}</Link>
                      </td>
                      <td data-titel="Prüfung">
                        <b>{p.titel}</b> <span className="leise klein">{p.art}</span>
                        {p.notiz && <small className="la-unter-text">{p.notiz}</small>}
                      </td>
                      <td data-titel="Stoff">
                        {t.length === 0 ? (
                          <span className="abz warn la-punkt">kein Stoff zugeordnet</span>
                        ) : ohne.length ? (
                          <span className="abz warn la-punkt">ohne Seiten: {ohne.map((x) => x.titel).join(", ")}</span>
                        ) : (
                          <span className="abz la-gut">{t.map((x) => x.titel).join(", ")}</span>
                        )}
                      </td>
                      <td data-titel="Erinnert" className="r m">
                        {versand.get(p.id) ? `${versand.get(p.id)} Mails` : "–"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="leise klein">
          Erinnerungen abbestellen: <Link href="/konto/benachrichtigungen#erinnerungen">Mein Konto</Link>.
        </p>
      </section>

      <section className="la-kachel la-abschnitt stapel" id="plan">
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
