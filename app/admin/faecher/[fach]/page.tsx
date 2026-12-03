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
import { STUFEN, stufeName } from "@/lib/stufen";
import { datumKurz } from "@/lib/zeit";
import { kurzIdAnzeigen } from "@/lib/kurz-id";
import { dbStoffLaden } from "@/lib/stoff";
import FachTypWahl from "@/components/FachTypWahl";
import { fachTypLesen } from "@/lib/fach-typ-speicher";

type Props = { params: Promise<{ fach: string }>; searchParams: Promise<{ tab?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = await fachLesen((await params).fach);
  return { title: f?.name ?? "Fach" };
}

/** Admin → ein Fach: Stoff nach Klasse (Klasse direkt umstellen, sichtbar/versteckt), Kurse, Prüfungen. */
export default async function FachAdminSeite({ params, searchParams }: Props) {
  const ich = await adminPflicht();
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
    ...[...STUFEN].reverse().map((s) => ({ titel: stufeName(s), themen: allgemein.filter((t) => infos.get(t.id)?.stufe === s) })),
    { titel: "Für alle Klassen (ohne Stufe)", themen: allgemein.filter((t) => !infos.get(t.id)?.stufe) },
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
            {t.bereiche.length} {t.bereiche.length === 1 ? "Seite" : "Seiten"}
            {themaKurz.get(t.id) && <span className="mono"> · {kurzIdAnzeigen("T", themaKurz.get(t.id)!)}</span>}
            {lehrkraft && ` · ${lehrkraft}`}
            {ks.length > 0 && ` · im Unterricht bei ${ks.join(", ")}`}
          </span>
        </span>
        {lehrkraft ? (
          <FuerAlle themaId={t.id} wert={info?.fuerAlle ?? false} />
        ) : (
          <StufeWahl themaIds={[t.id]} wert={info?.stufe ?? null} label={`Klasse für ${t.titel}`} leer="alle Klassen" />
        )}
        <ThemaSchalter themaId={t.id} sichtbar={t.sichtbar} ueberschrieben={t.sichtbarAdmin !== null} />
        <Link href={t.quelle === "db" ? `/unterricht/stoff/thema/${slug}/${t.slug}` : `/${slug}/${t.slug}`} className="knopf geist klein">
          Öffnen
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
            + Stoff hochladen
          </Link>
          <Link href={`/admin/faecher/${slug}?neu=thema&fach=${slug}`} className="knopf geist">
            + Thema
          </Link>
          <Link href={`/admin/faecher/${slug}?neu=kurs&fach=${slug}`} className="knopf geist">
            + Kurs
          </Link>
        </div>
      </div>

      {/* Etappe 10: Typ des Fachs (Akzentfarbe und Standard-Ansicht der Lernseiten, lib/fach-typ.ts) */}
      <FachTypWahl slug={slug} wert={typ.gesetzt ? typ.typ : null} abgeleitet={typ.abgeleitet} />

      <nav className="admin-tabs" aria-label="Bereiche des Fachs">
        <Link href={`/admin/faecher/${slug}`} className={tab === "stoff" ? "aktiv" : undefined} aria-current={tab === "stoff" ? "page" : undefined}>
          Stoff <span className="leise">{themen.length}</span>
        </Link>
        <Link href={`/admin/faecher/${slug}?tab=kurse`} className={tab === "kurse" ? "aktiv" : undefined} aria-current={tab === "kurse" ? "page" : undefined}>
          Kurse <span className="leise">{kurse.length}</span>
        </Link>
        <Link href={`/admin/faecher/${slug}?tab=pruefungen`} className={tab === "pruefungen" ? "aktiv" : undefined} aria-current={tab === "pruefungen" ? "page" : undefined}>
          Prüfungen <span className="leise">{kommend.length}</span>
        </Link>
      </nav>

      {tab === "stoff" && (
        <>
          {themen.length === 0 && (
            <p className="panel leise">
              Noch kein Stoff. <Link href={`/admin/hochladen?fach=${slug}`}>Stoff hochladen</Link> – die KI macht Themen daraus – oder ein Thema von Hand anlegen.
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
                Von Lehrkräften (nur ihre Kurse – oder „für alle“)
              </p>
              {vonLehrkraeften.map((t) => zeile(t, lkName.get(infos.get(t.id)!.besitzerId!) ?? "Lehrkraft"))}
            </section>
          )}
          {nachschlagen.length > 0 && (
            <p className="leise klein">
              Zum Nachschlagen: {nachschlagen.map((t) => t.titel).join(", ")}
            </p>
          )}
        </>
      )}

      {tab === "kurse" && (
        <section className="panel stapel">
          {kurse.length === 0 ? (
            <p className="leise">Noch kein Kurs in {fach.name}. Ohne Kurs sehen die Klassen trotzdem den Stoff ihrer Stufe.</p>
          ) : (
            <div className="tabelle-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Kurs</th>
                    <th>Lehrkräfte</th>
                    <th className="zahl">Themen dran</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {kurse.map((k) => (
                    <tr key={k.id}>
                      <td>
                        <b>{k.anzeige}</b>
                      </td>
                      <td className="klein">{k.lehrkraefte.map((l) => l.name).join(", ") || <span className="leise">keine</span>}</td>
                      <td className="zahl">{k.themen.length}</td>
                      <td>
                        <Link href={`/admin/kurse/${k.id}`} className="knopf geist klein">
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
      )}

      {tab === "pruefungen" && (
        <section className="panel stapel">
          {kommend.length === 0 && <p className="leise">Keine kommenden Prüfungen in {fach.name}.</p>}
          {[...kommend, ...frueher.slice(0, 5)].map((p) => (
            <div key={p.id} className="fach-zeile">
              <span className="fach-zeile-titel">
                <b>{p.titel}</b>
                <span className="leise klein">
                  {p.art} · {datumKurz(p.datum)} ({abstandText(p.datum)}) · {p.kursId ? (kursName.get(p.kursId) ?? "Kurs") : "für alle"} · {p.themen.length} Themen
                </span>
              </span>
              <Link href={p.kursId ? `/admin/kurse/${p.kursId}#pruefungen` : "/admin/pruefungen"} className="knopf geist klein">
                Bearbeiten
              </Link>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
