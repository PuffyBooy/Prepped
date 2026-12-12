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
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";
import { abstandEn, artName, tagText } from "../sprachtexte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].meta };
}

/** Alle kommenden Prüfungen der eigenen Kurse mit Stand des Stoffs, dazu der Import des Schularbeitsplans. */
export default async function TerminePage() {
  const ich = await lehrkraftPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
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
        {t.zurueck}
      </Link>
      <header className="la-skopf">
        <div>
          <span className="la-kicker">{t.kicker}</span>
          <h1>{t.titel}</h1>
          <p className="la-unter">{t.unter}</p>
        </div>
      </header>

      <section className="la-kachel la-abschnitt">
        <div className="la-a-kopf">
          <div>
            <h2>{t.kommende}</h2>
            <p>{t.kommendeText}</p>
          </div>
        </div>
        {liste.length === 0 ? (
          <LeerZustand
            ikon="termine"
            titel={t.leerTitel}
            text={kurse.length ? t.leerMitKurs : t.leerOhneKurs}
            knopf={{ href: "#plan", text: t.einlesen }}
            neben={kurse.length ? undefined : { href: "/unterricht/kurs-neu", text: t.erstKurs }}
          />
        ) : (
          <div className="tabelle-wrap">
            <table className="la-tab la-termine-tab">
              <thead>
                <tr>
                  <th>{t.datum}</th>
                  <th>{t.kurs}</th>
                  <th>{t.pruefung}</th>
                  <th>{t.stoff}</th>
                  <th className="r">{t.erinnert}</th>
                </tr>
              </thead>
              <tbody>
                {liste.map((p) => {
                  // Prüfungen speichern die Themen als Ordnernamen im Fach
                  const th = p.themen.map((slug) => themen.get(slug.includes("/") ? slug : `${p.fach}/${slug}`)).filter((x) => x !== undefined);
                  const ohne = th.filter((x) => !x.sichtbar || x.bereiche.filter((b) => b.sichtbar).length === 0);
                  return (
                    <tr key={p.id}>
                      <td data-titel={t.datum}>
                        <b>{tagText(p.datum, sprache)}</b>
                        <small className="la-unter-text">{sprache === "de" ? abstandText(p.datum) : abstandEn(p.datum)}</small>
                      </td>
                      <td data-titel={t.kurs}>
                        <Link href={`/unterricht/kurs/${p.kursId}#pruefungen`}>{kursName.get(p.kursId!) ?? t.kurs}</Link>
                      </td>
                      <td data-titel={t.pruefung}>
                        <b>{p.titel}</b> <span className="leise klein">{artName(p.art, sprache)}</span>
                        {p.notiz && <small className="la-unter-text">{p.notiz}</small>}
                      </td>
                      <td data-titel={t.stoff}>
                        {th.length === 0 ? (
                          <span className="abz warn la-punkt">{t.keinStoff}</span>
                        ) : ohne.length ? (
                          <span className="abz warn la-punkt">{t.ohneSeiten(ohne.map((x) => x.titel).join(", "))}</span>
                        ) : (
                          <span className="abz la-gut">{th.map((x) => x.titel).join(", ")}</span>
                        )}
                      </td>
                      <td data-titel={t.erinnert} className="r m">
                        {versand.get(p.id) ? t.mails(versand.get(p.id)!) : "–"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="leise klein">
          {t.abbestellen} <Link href="/konto/benachrichtigungen#erinnerungen">{t.meinKonto}</Link>.
        </p>
      </section>

      <section className="la-kachel la-abschnitt stapel" id="plan">
        <h2>{t.einlesen}</h2>
        <p className="leise klein">{t.planText}</p>
        <TermineImport kurse={kurse.map((k) => ({ id: k.id, name: k.anzeige }))} arten={ARTEN} ki={{ aktiv: budget.aktiv, grund: budget.grund }} />
      </section>
    </main>
  );
}
