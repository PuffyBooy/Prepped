import Link from "next/link";
import PruefungFormular from "./PruefungFormular";
import PruefungLoeschen from "./PruefungLoeschen";
import { faecherLesen } from "@/lib/inhalte";
import { ARTEN, aufteilen, pruefungenLesen, type Pruefung } from "@/lib/pruefungen";
import { datumKurz } from "@/lib/zeit";
import { adminPflicht } from "@/lib/session";
import { alleKlassen } from "@/lib/kurse";
import { spracheAktuell } from "@/lib/sprache-server";
import { artName } from "@/app/pruefungen/texte";
import { TEXTE } from "./texte";

type Props = { searchParams: Promise<{ bearbeiten?: string }> };

/** Admin: Prüfungen (Schularbeiten, Tests …) anlegen, ändern, löschen und Themen auswählen. */
export default async function AdminPruefungenSeite({ searchParams }: Props) {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  const ich = await adminPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const [faecher, alle, klassen] = await Promise.all([faecherLesen({ auchUnsichtbare: true }), pruefungenLesen({ auchUnsichtbare: true }), alleKlassen(ich)]);
  const { kommend, frueher } = aufteilen(alle);
  const bearbeitenId = (await searchParams).bearbeiten;
  const zuBearbeiten = alle.find((p) => p.quelle === "admin" && p.id === bearbeitenId) ?? null;

  const faecherFuerFormular = faecher.map((f) => ({
    slug: f.slug,
    name: f.name,
    themen: f.themen.filter((t) => !t.nachschlagen).map((t) => ({ slug: t.slug, titel: t.titel, datum: t.datum })),
  }));

  function Zeile({ p }: { p: Pruefung }) {
    return (
      <tr>
        <td className="klein mono">{datumKurz(p.datum)}</td>
        <td>
          <b>{p.titel}</b>
          <div className="leise klein">
            {p.fachName} · {artName(p.art, sprache)}
            {p.klassen.length > 0 && t.nur(p.klassen.map((k) => k.name).join(", "))}
          </div>
        </td>
        <td className="klein">{p.themen.length ? p.themen.map((th) => th.titel).join(", ") : <span className="leise">{t.keine}</span>}</td>
        <td>
          {p.quelle === "admin" ? (
            <div className="reihe" style={{ gap: 6, flexWrap: "nowrap" }}>
              <Link href={`/admin/pruefungen?bearbeiten=${p.id}`} className="knopf geist klein">
                {t.bearbeiten}
              </Link>
              <PruefungLoeschen id={p.dbId!} titel={p.titel} />
            </div>
          ) : (
            <span className="abzeichen grau" title={t.ausDateiTitel(p.fach)}>
              {t.ausDatei}
            </span>
          )}
        </td>
      </tr>
    );
  }

  return (
    <div className="stapel" style={{ gap: 20 }}>
      <PruefungFormular
        key={zuBearbeiten?.id ?? "neu"}
        faecher={faecherFuerFormular}
        arten={[...ARTEN]}
        klassen={klassen.map((k) => ({ id: k.id, name: k.name }))}
        vorlage={
          zuBearbeiten
            ? {
                id: zuBearbeiten.dbId!,
                fach: zuBearbeiten.fach,
                art: zuBearbeiten.art,
                titel: zuBearbeiten.titel,
                datum: zuBearbeiten.datum,
                notiz: zuBearbeiten.notiz,
                themen: zuBearbeiten.themenSlugs,
                klassen: zuBearbeiten.klassen.map((k) => k.id),
              }
            : null
        }
      />

      <section className="panel">
        <h2>{t.kommende}</h2>
        {kommend.length === 0 ? (
          <p className="leise">{t.keineKommenden}</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t.spalteDatum}</th>
                  <th>{t.spaltePruefung}</th>
                  <th>{t.spalteThemen}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {kommend.map((p) => (
                  <Zeile key={p.id} p={p} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {frueher.length > 0 && (
        <section className="panel">
          <h2>{t.fruehere}</h2>
          <div className="tabelle-wrap">
            <table>
              <tbody>
                {frueher.map((p) => (
                  <Zeile key={p.id} p={p} />
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <p className="leise klein">
        {t.dateiHinweisVor} <span className="mono">inhalte/&lt;fach&gt;/pruefungen.json</span> {t.dateiHinweisNach}
      </p>
    </div>
  );
}
