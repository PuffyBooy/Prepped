import ThemaSchalter from "./ThemaSchalter";
import { faecherLesen } from "@/lib/inhalte";
import { datumKurz } from "@/lib/zeit";

/** Admin: Themen und ihre Bereiche sichtbar/unsichtbar schalten. */
export default async function ThemenSeite() {
  const faecher = await faecherLesen({ auchUnsichtbare: true });
  return (
    <section className="panel">
      <h2>Themen sichtbar / unsichtbar</h2>
      <p className="leise klein">
        Unsichtbare Themen und Bereiche sehen nur Admins. Ohne Schalter gilt der Wert „sichtbar“ aus der thema.json bzw.
        meta.json. Ist ein Thema unsichtbar, sind alle seine Bereiche für Mitglieder weg. Neue Themen legst du als Ordner in
        inhalte/ an (siehe NEUES-THEMA.md).
      </p>
      {faecher.map((fach) => (
        <div key={fach.slug} className="stapel" style={{ gap: 8 }}>
          <h3>{fach.name}</h3>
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
                      {t.aktuelleSchularbeit && (
                        <span className="abzeichen" style={{ marginLeft: 6 }}>
                          aktuell
                        </span>
                      )}
                      <div className="leise klein mono">{t.id}</div>
                    </td>
                    <td className="klein">{datumKurz(t.datum)}</td>
                    <td className="klein">{t.sichtbarDatei ? "sichtbar" : "unsichtbar"}</td>
                    <td>
                      <ThemaSchalter themaId={t.id} sichtbar={t.sichtbar} ueberschrieben={t.sichtbarAdmin !== null} />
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
                      <td className="klein">{b.sichtbarDatei ? "sichtbar" : "unsichtbar"}</td>
                      <td>
                        <ThemaSchalter themaId={b.id} sichtbar={b.sichtbar} ueberschrieben={b.sichtbarAdmin !== null} />
                      </td>
                    </tr>
                  )),
                ])}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </section>
  );
}
