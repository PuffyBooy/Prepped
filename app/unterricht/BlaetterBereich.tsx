import Link from "next/link";
import BlattFormular from "./BlattFormular";
import type { Blatt, Stand } from "@/lib/abgaben";
import { datumMitZeit } from "@/lib/zeit";
import { belohnungKurz } from "@/lib/aufgaben-parser";

type Props = {
  blaetter: Blatt[];
  schueler: { userId: string; name: string }[];
  stand: (blattId: number, userId: string) => Stand;
  /** verdiente Bonus-Belohnungen (z. B. ["Plus"]) */
  bonus?: (blattId: number, userId: string) => string[];
  /** wofür neue Blätter angelegt werden; ohne = keine neuen (ältere Klassen-Blätter) */
  neu?: { kursId: number } | { klasseId: number };
  titel?: string;
};

/** Liste der Aufgabenblätter, Formular für ein neues und die Übersicht Schüler × Blätter. */
export default function BlaetterBereich({ blaetter, schueler, stand, bonus, neu, titel = "Aufgabenblätter" }: Props) {
  return (
    <>
      <section className="stapel">
        <h2>{titel}</h2>
        {blaetter.length === 0 ? (
          <p className="panel leise">Noch keine Blätter.{neu ? " Leg unten das erste an." : ""}</p>
        ) : (
          <ul className="blatt-liste">
            {blaetter.map((b) => {
              const erfuellt = schueler.filter((s) => stand(b.id, s.userId).erfuellt).length;
              return (
                <li key={b.id}>
                  <Link href={`/unterricht/blatt/${b.id}`} className="panel blatt-karte">
                    <b>{b.titel}</b>
                    <span className="leise klein">
                      {b.beispiele.length} Beispiele · {b.frist ? `bis ${datumMitZeit(b.frist)}` : "ohne Frist"}
                      {b.dateiAbgabe ? " · mit Datei-Abgabe" : ""}
                      {b.bonus.length ? ` · Bonus: ${b.bonus.map((g) => g.belohnung).join(", ")}` : ""}
                    </span>
                    <span className={`abzeichen ${erfuellt === schueler.length && schueler.length > 0 ? "gruen" : "grau"}`}>
                      {erfuellt}/{schueler.length} erfüllt
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {neu && (
          <details className="aufklapp">
            <summary className="knopf">+ Neues Aufgabenblatt</summary>
            <BlattFormular ziel={neu} />
          </details>
        )}
      </section>

      {blaetter.length > 0 && schueler.length > 0 && (
        <section className="panel">
          <h2>Übersicht</h2>
          <p className="leise klein">✓ = genug Beispiele (Schwelle erreicht), sonst erledigt/nötig. Gold = Bonus verdient (z. B. + oder ++).</p>
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>Schüler</th>
                  {blaetter.map((b) => (
                    <th key={b.id} className="zahl" title={b.titel}>
                      <Link href={`/unterricht/blatt/${b.id}`}>{b.titel.length > 14 ? `${b.titel.slice(0, 13)}…` : b.titel}</Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {schueler.map((s) => (
                  <tr key={s.userId}>
                    <td className="mono">{s.name}</td>
                    {blaetter.map((b) => {
                      const st = stand(b.id, s.userId);
                      const extra = bonus?.(b.id, s.userId) ?? [];
                      return (
                        <td key={b.id} className={`zahl ${st.erfuellt ? "zelle-gut" : st.erledigt === 0 ? "zelle-leer" : "zelle-teil"}`}>
                          {st.erfuellt ? "✓" : `${st.erledigt}/${st.noetig}`}
                          {extra.map((x) => (
                            <span key={x} className="abzeichen gold" title={`Bonus: ${x}`} style={{ marginLeft: 4 }}>
                              {belohnungKurz(x)}
                            </span>
                          ))}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
