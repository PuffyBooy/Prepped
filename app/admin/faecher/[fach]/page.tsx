import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import StufeWahl from "../../StufeWahl";
import { FuerAlle } from "../../stoff/StoffZeile";
import ThemaSchalter from "../ThemaSchalter";
import { fachLesen, themenLesen } from "@/lib/inhalte";
import { kurseDerLehrkraft, lehrkraefteLesen, themaInfosLesen, themenZuweisungen } from "@/lib/kurse";
import { abstandText, aufteilen, pruefungenLesen } from "@/lib/pruefungen";
import { adminPflicht } from "@/lib/session";
import { STUFEN } from "@/lib/stufen";
import { datumKurz } from "@/lib/zeit";
import { kurzIdAnzeigen } from "@/lib/kurz-id";
import { dbStoffLaden } from "@/lib/stoff";
import FachTypWahl from "@/components/FachTypWahl";
import { fachTypLesen } from "@/lib/fach-typ-speicher";
import { spracheAktuell } from "@/lib/sprache-server";
import { abstandIn, artName } from "@/app/pruefungen/texte";
import { TEXTE } from "../texte";

type Props = { params: Promise<{ fach: string }>; searchParams: Promise<{ tab?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = await fachLesen((await params).fach);
  return { title: f?.name ?? TEXTE[await spracheAktuell()].fachMeta };
}

/** Admin → ein Fach: Stoff nach Klasse (Klasse direkt umstellen, sichtbar/versteckt), Kurse, Prüfungen. */
export default async function FachAdminSeite({ params, searchParams }: Props) {
  const ich = await adminPflicht();
  const sprache = await spracheAktuell();
  const tx = TEXTE[sprache];
  const { fach: slug } = await params;
  const fach = await fachLesen(slug);
  if (!fach) notFound();
  const tab = (await searchParams).tab === "kurse" ? "kurse" : (await searchParams).tab === "pruefungen" ? "pruefungen" : "stoff";
  const [alleThemen, infos, zuweisungen, lehrkraefte, kurseAlle, pruefungen] = await Promise.all([
    themenLesen(slug, { auchUnsichtbare: true }),
    themaInfosLesen(),
    themenZuweisungen(),
    lehrkraefteLesen(),
    kurseDerLehrkraft(ich),
    pruefungenLesen({ auchUnsichtbare: true }),
  ]);
  const typ = await fachTypLesen(fach);
  const themen = alleThemen.filter((t) => !t.nachschlagen);
  const nachschlagen = alleThemen.filter((t) => t.nachschlagen);
  const lkName = new Map(lehrkraefte.map((l) => [l.id, l.name]));
  const kurse = kurseAlle.filter((k) => k.fach === slug);
  const kursName = new Map(kurseAlle.map((k) => [k.id, k.anzeige]));
  const { kommend, frueher } = aufteilen(pruefungen.filter((p) => p.fach === slug));

  const allgemein = themen.filter((t) => !infos.get(t.id)?.besitzerId);
  const vonLehrkraeften = themen.filter((t) => infos.get(t.id)?.besitzerId);
  const gruppen = [
    ...[...STUFEN].reverse().map((s) => ({ titel: tx.stufe(s), themen: allgemein.filter((t) => infos.get(t.id)?.stufe === s) })),
    { titel: tx.fuerAlleKlassen, themen: allgemein.filter((t) => !infos.get(t.id)?.stufe) },
  ].filter((g) => g.themen.length > 0);

  // Etappe 8: T-ID der Themen aus der Datenbank (Themen aus Dateien haben keine)
  const themaKurz = new Map((await dbStoffLaden()).themen.map((t) => [`${t.fach}/${t.slug}`, t.kurzId]));
  const zeile = (t: (typeof themen)[number], lehrkraft?: string) => {
    const info = infos.get(t.id);
    const ks = (zuweisungen.get(t.id) ?? []).map((id) => kursName.get(id)).filter(Boolean);
    return (
      <div key={t.id} className="fach-zeile">
        <span className="fach-zeile-titel">
          <b>{t.titel}</b>
          <span className="leise klein">
            {tx.seiten(t.bereiche.length)}
            {themaKurz.get(t.id) && <span className="mono kurz-id"> · {kurzIdAnzeigen("T", themaKurz.get(t.id)!)}</span>}
            {lehrkraft && ` · ${lehrkraft}`}
            {ks.length > 0 && tx.imUnterricht(ks.join(", "))}
          </span>
        </span>
        {lehrkraft ? (
          <FuerAlle themaId={t.id} wert={info?.fuerAlle ?? false} />
        ) : (
          <StufeWahl themaIds={[t.id]} wert={info?.stufe ?? null} label={tx.klasseFuer(t.titel)} leer={tx.alleKlassen} />
        )}
        <ThemaSchalter themaId={t.id} sichtbar={t.sichtbar} ueberschrieben={t.sichtbarAdmin !== null} />
        <Link href={t.quelle === "db" ? `/unterricht/stoff/thema/${slug}/${t.slug}` : `/${slug}/${t.slug}`} className="knopf geist klein">
          {tx.oeffnen}
        </Link>
      </div>
    );
  };

  return (
    <div className="stapel" style={{ gap: 18 }}>
      <div className="reihe" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
        <h1>
          {fach.symbol ? `${fach.symbol} ` : ""}
          {fach.name}
        </h1>
        <div className="reihe">
          <Link href={`/admin/hochladen?fach=${slug}`} className="knopf lime-knopf">
            {tx.plusStoffHochladen}
          </Link>
          <Link href={`/admin/faecher/${slug}?neu=thema&fach=${slug}`} className="knopf geist">
            {tx.plusThema}
          </Link>
          <Link href={`/admin/faecher/${slug}?neu=kurs&fach=${slug}`} className="knopf geist">
            {tx.plusKurs}
          </Link>
        </div>
      </div>

      {/* Etappe 10: Typ des Fachs (Akzentfarbe und Standard-Ansicht der Lernseiten, lib/fach-typ.ts) */}
      <FachTypWahl slug={slug} wert={typ.gesetzt ? typ.typ : null} abgeleitet={typ.abgeleitet} />

      <nav className="admin-tabs" aria-label={tx.bereicheLabel}>
        <Link href={`/admin/faecher/${slug}`} className={tab === "stoff" ? "aktiv" : undefined} aria-current={tab === "stoff" ? "page" : undefined}>
          {tx.tabStoff} <span className="leise">{themen.length}</span>
        </Link>
        <Link href={`/admin/faecher/${slug}?tab=kurse`} className={tab === "kurse" ? "aktiv" : undefined} aria-current={tab === "kurse" ? "page" : undefined}>
          {tx.tabKurse} <span className="leise">{kurse.length}</span>
        </Link>
        <Link href={`/admin/faecher/${slug}?tab=pruefungen`} className={tab === "pruefungen" ? "aktiv" : undefined} aria-current={tab === "pruefungen" ? "page" : undefined}>
          {tx.tabPruefungen} <span className="leise">{kommend.length}</span>
        </Link>
      </nav>

      {tab === "stoff" && (
        <>
          {themen.length === 0 && (
            <p className="panel leise">
              {tx.keinStoffVor} <Link href={`/admin/hochladen?fach=${slug}`}>{tx.stoffHochladen}</Link> {tx.keinStoffNach}
            </p>
          )}
          {gruppen.map((g) => (
            <section key={g.titel} className="panel stapel" style={{ gap: 0 }}>
              <p className="admin-gruppe-name" style={{ padding: 0, marginBottom: 6 }}>
                {g.titel}
              </p>
              {g.themen.map((t) => zeile(t))}
            </section>
          ))}
          {vonLehrkraeften.length > 0 && (
            <section className="panel stapel" style={{ gap: 0 }}>
              <p className="admin-gruppe-name" style={{ padding: 0, marginBottom: 6 }}>
                {tx.vonLehrkraeften}
              </p>
              {vonLehrkraeften.map((t) => zeile(t, lkName.get(infos.get(t.id)!.besitzerId!) ?? tx.lehrkraft))}
            </section>
          )}
          {nachschlagen.length > 0 && (
            <p className="leise klein">{tx.nachschlagen(nachschlagen.map((t) => t.titel).join(", "))}</p>
          )}
        </>
      )}

      {tab === "kurse" && (
        <section className="panel stapel">
          {kurse.length === 0 ? (
            <p className="leise">{tx.keinKurs(fach.name)}</p>
          ) : (
            <div className="tabelle-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{tx.spalteKurs}</th>
                    <th>{tx.spalteLehrkraefte}</th>
                    <th className="zahl">{tx.spalteThemen}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {kurse.map((k) => (
                    <tr key={k.id}>
                      <td>
                        <b>{k.anzeige}</b>
                      </td>
                      <td className="klein">{k.lehrkraefte.map((l) => l.name).join(", ") || <span className="leise">{tx.keine}</span>}</td>
                      <td className="zahl">{k.themen.length}</td>
                      <td>
                        <Link href={`/admin/kurse/${k.id}`} className="knopf geist klein">
                          {tx.oeffnen}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === "pruefungen" && (
        <section className="panel stapel">
          {kommend.length === 0 && <p className="leise">{tx.keinePruefungen(fach.name)}</p>}
          {[...kommend, ...frueher.slice(0, 5)].map((p) => (
            <div key={p.id} className="fach-zeile">
              <span className="fach-zeile-titel">
                <b>{p.titel}</b>
                <span className="leise klein">
                  {artName(p.art, sprache)} · {datumKurz(p.datum)} ({abstandIn(p.datum, abstandText(p.datum), sprache)}) · {p.kursId ? (kursName.get(p.kursId) ?? tx.kurs) : tx.fuerAlle} · {tx.themenZahl(p.themen.length)}
                </span>
              </span>
              <Link href={p.kursId ? `/admin/kurse/${p.kursId}#pruefungen` : "/admin/pruefungen"} className="knopf geist klein">
                {tx.bearbeiten}
              </Link>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
