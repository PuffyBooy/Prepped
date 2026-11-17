import Link from "next/link";
import FachNeu from "./FachNeu";
import ThemaSchalter from "./ThemaSchalter";
import { faecherLesen } from "@/lib/inhalte";
import { datumKurz } from "@/lib/zeit";

/** Admin: Themen und ihre Bereiche sichtbar/unsichtbar schalten. */
export const metadata = { title: "Fächer & Themen" };

export default async function ThemenSeite() {
  const faecher = await faecherLesen({
    auchUnsichtbare: true,
    auchLeere: true,
  });
  return (
    <div className="stapel" style={{ gap: 20 }}>
      <FachNeu />
      <section className="panel">
        <h2>Fächer und Themen</h2>
        <p className="leise klein">
          Unsichtbare Themen und Bereiche sehen nur Admins. Ohne Schalter gilt
          der Wert „sichtbar“ aus der thema.json bzw. meta.json. Ist ein Thema
          unsichtbar, sind alle seine Bereiche für Mitglieder weg. Neuen Stoff
          bringst du mit „Stoff hochladen“ ins Fach.
        </p>
        {faecher.map((fach) => (
          <div key={fach.slug} className="stapel" style={{ gap: 8 }}>
            <div className="reihe" style={{ justifyContent: "space-between" }}>
              <h3>{fach.name}</h3>
              <Link
                href={`/admin/hochladen?fach=${fach.slug}`}
                className="knopf geist klein"
              >
                Stoff hochladen
              </Link>
            </div>
            {fach.themen.length === 0 ? (
              <p className="leise klein">Noch kein Stoff in diesem Fach.</p>
            ) : (
              <div className="tabelle-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Thema / Bereich</th>
                      <th>Datum</th>
                      <th>Datei</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fach.themen.flatMap((t) => [
                      <tr key={t.id}>
                        <td>
                          <b>{t.titel}</b>
                          <div className="leise klein mono">{t.id}</div>
                        </td>
                        <td className="klein">{datumKurz(t.datum)}</td>
                        <td className="klein">
                          {t.sichtbarDatei ? "sichtbar" : "unsichtbar"}
                        </td>
                        <td>
                          <ThemaSchalter
                            themaId={t.id}
                            sichtbar={t.sichtbar}
                            ueberschrieben={t.sichtbarAdmin !== null}
                          />
                        </td>
                      </tr>,
                      ...t.bereiche.map((b) => (
                        <tr key={b.id}>
                          <td style={{ paddingLeft: 28 }}>
                            <span aria-hidden>↳ </span>
                            {b.symbol ? `${b.symbol} ` : ""}
                            {b.titel}
                            <div className="leise klein mono">{b.id}</div>
                          </td>
                          <td />
                          <td className="klein">
                            {b.sichtbarDatei ? "sichtbar" : "unsichtbar"}
                          </td>
                          <td>
                            <ThemaSchalter
                              themaId={b.id}
                              sichtbar={b.sichtbar}
                              ueberschrieben={b.sichtbarAdmin !== null}
                            />
                          </td>
                        </tr>
                      )),
                    ])}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}
