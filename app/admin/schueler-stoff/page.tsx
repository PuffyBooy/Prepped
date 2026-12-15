import Link from "next/link";
import { fachNamen } from "@/lib/inhalte";
import { selbstGeteilteThemen } from "@/lib/klasse-teilen";
import { schalterStufe } from "@/lib/schalter";
import { schuelerStoffEintraege } from "@/lib/schueler-stoff-admin";
import { adminPflicht } from "@/lib/session";
import { datumKurz, datumMitZeit } from "@/lib/zeit";
import GeteiltZurueckziehen from "./GeteiltZurueckziehen";
import SchuelerStoffKnoepfe from "./SchuelerStoffKnoepfe";

export const metadata = { title: "Lernseiten von Schüler:innen" };

/** „20.1.“ aus JJJJ-MM-TT */
const tagMonat = (d: string) => `${Number(d.slice(8, 10))}.${Number(d.slice(5, 7))}.`;

/**
 * Admin → Inhalte → Von Schüler:innen (Selbst bauen): Lernseiten, die Schüler:innen über „+ Hochladen“ nur für sich
 * gebaut haben. Sichtbar sind sie bisher nur für die Person, den Admin und die Lehrkräfte ihrer Kurse im Fach.
 * Hier: für alle freigeben, für die Klasse freigeben (die eigene Prüfung wird dann eine Klassen-Prüfung) oder löschen.
 * Darunter (Schalter klasse_teilen, lib/klasse-teilen.ts): was Schüler:innen selbst mit ihrer Klasse geteilt haben – zurückziehen.
 */
export default async function SchuelerStoffSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const [eintraege, faecher, geteilt, teilenStufe] = await Promise.all([schuelerStoffEintraege(), fachNamen(), selbstGeteilteThemen(), schalterStufe("klasse_teilen")]);

  return (
    <div className="stapel" style={{ gap: 20 }}>
      <p className="leise">
        Schüler:innen laden ihren Stoff selbst hoch, die KI baut daraus sofort Lernseiten. Die sieht bisher nur die Person selbst, du und die
        Lehrkräfte ihrer Kurse im Fach. Niemand hat sie geprüft – schau kurz rein, bevor du sie freigibst.
      </p>
      {eintraege.length === 0 && <p className="panel leise">Keine neuen Lernseiten von Schüler:innen.</p>}
      {eintraege.map((e) => {
        const klasse = e.klassen[0];
        const zeile = [
          e.person?.name ?? "(Konto gelöscht)",
          klasse?.name,
          faecher.get(e.fach) ?? e.fach,
          e.pruefung && `${e.pruefung.art} am ${tagMonat(e.pruefung.datum)}`,
        ].filter(Boolean);
        return (
          <article key={e.schluessel} className="panel stapel" data-eintrag={e.schluessel}>
            <h2 style={{ margin: 0 }} className="schueler-stoff-kopf">
              {zeile.join(" · ")}
            </h2>
            <p className="leise klein" style={{ margin: 0 }}>
              {e.person && (
                <>
                  <Link href={`/admin/nutzer/${e.person.id}`} className="mono">
                    @{e.person.benutzername}
                  </Link>{" "}
                  ·{" "}
                </>
              )}
              {datumMitZeit(e.erstelltAm)}
              {e.wofuer && <> · Wofür: „{e.wofuer}“</>}
            </p>
            {e.pruefung && (
              <p className="klein" style={{ margin: 0 }}>
                Eigene Prüfung: <b>{e.pruefung.titel}</b> ({e.pruefung.art}, {datumKurz(e.pruefung.datum)})
                {e.pruefung.notiz && <span className="leise"> – {e.pruefung.notiz}</span>}
              </p>
            )}
            <ul className="einfach-liste">
              {e.themen.map((t) => (
                <li key={t.themaId}>
                  <Link href={`/${t.themaId}`}>{t.titel}</Link>{" "}
                  <span className="leise klein">
                    · {t.seiten === 1 ? "1 Seite" : `${t.seiten} Seiten`} · <span className="mono">{t.themaId}</span>
                  </span>
                </li>
              ))}
            </ul>
            {e.klassen.length === 0 && <p className="leise klein">Die Person ist in keiner offiziellen Klasse – nur „Für alle“ oder „Löschen“.</p>}
            <SchuelerStoffKnoepfe themaIds={e.themen.map((t) => t.themaId)} klassen={e.klassen} mitPruefung={Boolean(e.pruefung)} />
          </article>
        );
      })}
      {(teilenStufe !== "aus" || geteilt.length > 0) && (
        <section className="stapel" style={{ gap: 12 }} data-test="selbst-geteilt">
          <h2 style={{ margin: "12px 0 0" }}>Selbst mit der Klasse geteilt</h2>
          <p className="leise" style={{ margin: 0 }}>
            Diese Lernseiten haben Schüler:innen selbst mit ihrer Klasse geteilt – ohne Freigabe. Du kannst sie zurückziehen (dann wieder nur für die
            Person sichtbar).
          </p>
          {geteilt.length === 0 && (
            <p className="leise" data-test="selbst-geteilt-leer">
              Gerade nichts selbst geteilt.
            </p>
          )}
          {geteilt.map((g) => (
            <article key={g.themaId} className="panel stapel" data-geteilt={g.themaId}>
              <h3 style={{ margin: 0 }}>
                <Link href={`/${g.themaId}`}>{g.titel}</Link>
              </h3>
              <p className="leise klein" style={{ margin: 0 }}>
                {g.person ? (
                  <>
                    {g.person.name} (
                    <Link href={`/admin/nutzer/${g.person.id}`} className="mono">
                      @{g.person.benutzername}
                    </Link>
                    )
                  </>
                ) : (
                  "(Konto gelöscht)"
                )}{" "}
                · Klasse {g.klasse} · {g.seiten === 1 ? "1 Seite" : `${g.seiten} Seiten`} · geteilt {datumMitZeit(g.geteiltAm)} ·{" "}
                <span className="mono">{g.themaId}</span>
              </p>
              <GeteiltZurueckziehen themaId={g.themaId} titel={g.titel} />
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
