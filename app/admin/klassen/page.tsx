import Link from "next/link";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { klasse, klassenMitglied, user } from "@/lib/db/schema";
import { fachNamen } from "@/lib/inhalte";
import { kurseDerLehrkraft } from "@/lib/kurse";
import { adminPflicht } from "@/lib/session";
import KlasseAnlegen from "@/app/unterricht/KlasseAnlegen";
import StufeWahl from "../StufeWahl";

export const metadata = { title: "Klassen & Kurse" };

const nameSql = sql<string>`coalesce(nullif(trim(coalesce(${user.vorname}, '') || ' ' || coalesce(${user.nachname}, '')), ''), ${user.username})`;

/**
 * Admin → Schule → Klassen & Kurse: alle Klassen mit Stufe, Schülern und Lehrkräften, alle Kurse.
 * Die Stufe bestimmt, welchen allgemeinen Stoff die Schüler sehen.
 */
export default async function KlassenSeite() {
  const ich = await adminPflicht();
  const [klassen, namen] = await Promise.all([
    db
      .select({
        id: klasse.id,
        name: klasse.name,
        schuljahr: klasse.schuljahr,
        stufe: klasse.stufe,
        schueler: sql<number>`(select count(*)::int from ${klassenMitglied} m where m.klasse_id = ${klasse.id} and m.rolle = 'schueler')`,
      })
      .from(klasse)
      .where(isNull(klasse.demoWelt))
      .orderBy(asc(klasse.stufe), asc(klasse.name)),
    fachNamen(),
  ]);
  const ids = klassen.map((k) => k.id);
  const [lehrkraefte, kurse] = await Promise.all([
    ids.length
      ? db
          .select({ klasseId: klassenMitglied.klasseId, name: nameSql })
          .from(klassenMitglied)
          .innerJoin(user, eq(user.id, klassenMitglied.userId))
          .where(and(inArray(klassenMitglied.klasseId, ids), eq(klassenMitglied.rolle, "lehrkraft")))
      : [],
    kurseDerLehrkraft(ich, namen),
  ]);
  const ohneStufe = klassen.filter((k) => k.stufe === null).length;

  return (
    <div className="stapel" style={{ gap: 20 }}>
      <p className="leise">
        Die <b>Stufe</b> (1. bis 8. Klasse) wird aus dem Namen erkannt (3b → 3. Klasse). Alle Schüler einer Klasse sehen den allgemeinen Stoff ihrer Stufe und der Stufen davor –
        auch ohne Kurs. Kurse braucht es nur, wenn eine Lehrkraft Abgaben, Prüfungen oder eigenen Stoff will.
      </p>
      {ohneStufe > 0 && (
        <p className="meldung fehler klein">
          {ohneStufe === 1 ? "Eine Klasse hat" : `${ohneStufe} Klassen haben`} keine Stufe – deren Schüler sehen nur Stoff ohne Stufe. Bitte unten einstellen.
        </p>
      )}

      <section className="panel stapel">
        <h2>Klassen ({klassen.length})</h2>
        {klassen.length === 0 ? (
          <p className="leise">Noch keine Klassen.</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>Klasse</th>
                  <th>Stufe</th>
                  <th className="zahl">Schüler</th>
                  <th>Lehrkräfte</th>
                  <th>Kurse</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {klassen.map((k) => {
                  const lk = lehrkraefte.filter((l) => l.klasseId === k.id).map((l) => l.name);
                  const ks = kurse.filter((x) => x.klassen.some((y) => y.id === k.id));
                  return (
                    <tr key={k.id}>
                      <td>
                        <b>{k.name}</b>
                        {k.schuljahr && <span className="leise klein"> · {k.schuljahr}</span>}
                      </td>
                      <td>
                        <StufeWahl klasseId={k.id} wert={k.stufe} label={`Stufe der Klasse ${k.name}`} leer="keine" />
                      </td>
                      <td className="zahl">{k.schueler}</td>
                      <td className="klein">{lk.length ? lk.join(", ") : <span className="leise">–</span>}</td>
                      <td className="klein">
                        {ks.length ? (
                          ks.map((x, i) => (
                            <span key={x.id}>
                              {i > 0 && ", "}
                              <Link href={`/unterricht/kurs/${x.id}`}>{namen.get(x.fach) ?? x.fach}</Link>
                            </span>
                          ))
                        ) : (
                          <span className="leise">nur allgemeiner Stoff</span>
                        )}
                      </td>
                      <td>
                        <Link href={`/unterricht/${k.id}`} className="knopf geist klein">
                          Öffnen
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <KlasseAnlegen />

      <section className="panel stapel">
        <div className="reihe" style={{ justifyContent: "space-between" }}>
          <h2>Kurse ({kurse.length})</h2>
          <Link href="/unterricht/kurs-neu" className="knopf geist klein">
            + Neuer Kurs
          </Link>
        </div>
        <p className="leise klein">Ein Kurs = Fach + Klasse(n) + Lehrkraft. Darin: zugewiesener Stoff, eigener Stoff, Abgaben, Prüfungen.</p>
        {kurse.length === 0 ? (
          <p className="leise">Noch keine Kurse.</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>Kurs</th>
                  <th>Klassen</th>
                  <th>Lehrkräfte</th>
                  <th className="zahl">Themen</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {kurse.map((k) => (
                  <tr key={k.id}>
                    <td>
                      <b>{k.anzeige}</b>
                    </td>
                    <td className="klein">{k.klassen.map((x) => x.name).join(", ") || "–"}</td>
                    <td className="klein">{k.lehrkraefte.map((x) => x.name).join(", ") || <span className="leise">keine</span>}</td>
                    <td className="zahl">{k.themen.length}</td>
                    <td>
                      <Link href={`/unterricht/kurs/${k.id}`} className="knopf geist klein">
                        Öffnen
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
