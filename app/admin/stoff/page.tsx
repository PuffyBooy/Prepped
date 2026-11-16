import { BesitzerWahl, FuerAlle } from "./StoffZeile";
import { faecherLesen } from "@/lib/inhalte";
import { kurseDerLehrkraft, lehrkraefteLesen, themaInfosLesen, themenZuweisungen } from "@/lib/kurse";
import { adminPflicht } from "@/lib/session";

/** Wem gehört welcher Stoff, welchen Kursen ist er zugewiesen, darf ihn jeder sehen? */
export default async function StoffSeite() {
  const ich = await adminPflicht();
  const faecher = await faecherLesen({ auchUnsichtbare: true });
  const namen = new Map(faecher.map((f) => [f.slug, f.name]));
  const [infos, zuweisungen, lehrkraefte, kurse] = await Promise.all([themaInfosLesen(), themenZuweisungen(), lehrkraefteLesen(), kurseDerLehrkraft(ich, namen)]);
  const kursName = new Map(kurse.map((k) => [k.id, k.anzeige]));
  const lk = lehrkraefte.map((l) => ({ id: l.id, name: l.name }));

  return (
    <div className="stapel">
      <section className="panel stapel" style={{ gap: 6 }}>
        <h2>Stoff zuordnen</h2>
        <p className="leise">
          Jeder Stoff gehört einer Lehrkraft. Die weist ihn dann auf der Seite ihres Kurses den Kursen zu (z. B. Mathematik 8a). Schüler sehen nur
          den Stoff ihrer Kurse, Stoff „für alle“ und Stoff, der noch niemandem gehört und keinem Kurs zugewiesen ist (so wie bisher).
        </p>
      </section>
      {faecher.map((f) => (
        <section key={f.slug} className="panel">
          <div className="reihe" style={{ justifyContent: "space-between" }}>
            <h2>
              {f.symbol ? `${f.symbol} ` : ""}
              {f.name}
            </h2>
            <BesitzerWahl themaIds={f.themen.map((t) => t.id)} wert="" lehrkraefte={lk} label={`Ganzes Fach ${f.name} zuordnen`} />
          </div>
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>Thema</th>
                  <th>Gehört</th>
                  <th>Kurse</th>
                  <th>Sichtbar</th>
                </tr>
              </thead>
              <tbody>
                {f.themen.map((t) => {
                  const info = infos.get(t.id);
                  const ks = zuweisungen.get(t.id) ?? [];
                  const offen = !info?.besitzerId && ks.length === 0;
                  return (
                    <tr key={t.id}>
                      <td>{t.titel}</td>
                      <td>
                        <BesitzerWahl themaIds={[t.id]} wert={info?.besitzerId ?? ""} lehrkraefte={lk} label={`Lehrkraft für ${t.titel}`} />
                      </td>
                      <td className="klein">
                        {ks.length === 0 ? (
                          <span className="leise">–</span>
                        ) : (
                          ks.map((k) => (
                            <span key={k} className="abzeichen grau" style={{ marginRight: 4 }}>
                              {kursName.get(k) ?? `Kurs ${k}`}
                            </span>
                          ))
                        )}
                      </td>
                      <td>
                        {offen ? <span className="leise klein">alle (nicht zugeordnet)</span> : <FuerAlle themaId={t.id} wert={info?.fuerAlle ?? false} />}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
