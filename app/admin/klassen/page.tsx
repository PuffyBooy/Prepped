import Link from "next/link";
import { and, asc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { klasse, klassenMitglied, user } from "@/lib/db/schema";
import { fachNamen } from "@/lib/inhalte";
import { kurseDerLehrkraft } from "@/lib/kurse";
import { kurzIdAnzeigen } from "@/lib/kurz-id";
import { adminPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import StufeWahl from "../StufeWahl";
import { TEXTE } from "./texte";

export async function generateMetadata() {
  return { title: TEXTE[await spracheAktuell()].metaTitel };
}

const nameSql = sql<string>`coalesce(nullif(trim(coalesce(${user.vorname}, '') || ' ' || coalesce(${user.nachname}, '')), ''), ${user.username})`;

/**
 * Admin → Schule → Klassen & Kurse: alle Klassen mit Stufe, Schülern und Lehrkräften, alle Kurse.
 * Die Stufe bestimmt, welchen allgemeinen Stoff die Schüler sehen.
 */
export default async function KlassenSeite() {
  const ich = await adminPflicht();
  const t = TEXTE[await spracheAktuell()];
  const [klassen, namen] = await Promise.all([
    db
      .select({
        id: klasse.id,
        name: klasse.name,
        kurzId: klasse.kurzId,
        schuljahr: klasse.schuljahr,
        stufe: klasse.stufe,
        schueler: sql<number>`(select count(*)::int from ${klassenMitglied} m where m.klasse_id = ${klasse.id} and m.rolle = 'schueler')`,
      })
      .from(klasse)
      // Gruppen (art = "gruppe") gehören den Schülern, nicht in die Klassenliste
      .where(and(isNull(klasse.demoWelt), eq(klasse.art, "klasse")))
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
        {t.erklaerung1}
        <b>{t.stufe}</b>
        {t.erklaerung2}
      </p>
      {ohneStufe > 0 && (
        <p className="meldung fehler klein">
          {t.ohneStufe(ohneStufe)}
        </p>
      )}

      <div className="reihe">
        <Link href="/admin/klassen?neu=klasse" className="knopf">
          {t.neueKlasse}
        </Link>
      </div>
      <section className="panel stapel">
        {klassen.length === 0 ? (
          <p className="leise">{t.keine}</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t.spalte.klasse}</th>
                  <th>{t.spalte.stufe}</th>
                  <th className="zahl">{t.spalte.schueler}</th>
                  <th>{t.spalte.lehrkraefte}</th>
                  <th>{t.spalte.kurse}</th>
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
                        <div className="mono leise klein kurz-id">{kurzIdAnzeigen("G", k.kurzId)}</div>
                      </td>
                      <td>
                        <StufeWahl klasseId={k.id} wert={k.stufe} label={t.stufeLabel(k.name)} leer={t.keineStufeKurz} />
                      </td>
                      <td className="zahl">{k.schueler}</td>
                      <td className="klein">{lk.length ? lk.join(", ") : <span className="leise">–</span>}</td>
                      <td className="klein">
                        {ks.length ? (
                          ks.map((x, i) => (
                            <span key={x.id}>
                              {i > 0 && ", "}
                              <Link href={`/admin/kurse/${x.id}`}>{namen.get(x.fach) ?? x.fach}</Link>
                            </span>
                          ))
                        ) : (
                          <span className="leise">{t.nurAllgemein}</span>
                        )}
                      </td>
                      <td>
                        <Link href={`/admin/klassen/${k.id}`} className="knopf geist klein">
                          {t.oeffnen}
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

    </div>
  );
}
