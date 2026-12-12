import Link from "next/link";
import BlattFormular from "./BlattFormular";
import type { Blatt, Stand } from "@/lib/abgaben";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE, zeitText } from "./sprachtexte";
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
export default async function BlaetterBereich({ blaetter, schueler, stand, bonus, neu, titel }: Props) {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].blaetter;
  return (
    <>
      <section className="stapel">
        <h2>{titel ?? t.titel}</h2>
        {blaetter.length === 0 ? (
          <p className="panel leise">
            {t.keine}
            {neu ? t.ersteUnten : ""}
          </p>
        ) : (
          <ul className="blatt-liste">
            {blaetter.map((b) => {
              const erfuellt = schueler.filter((s) => stand(b.id, s.userId).erfuellt).length;
              return (
                <li key={b.id}>
                  <Link href={`/unterricht/blatt/${b.id}`} className="panel blatt-karte">
                    <b>{b.titel}</b>
                    <span className="leise klein">
                      {t.beispiele(b.beispiele.length)} · {b.frist ? t.bis(zeitText(b.frist, sprache)) : t.ohneFrist}
                      {b.dateiAbgabe ? t.mitDatei : ""}
                      {b.bonus.length ? t.bonus(b.bonus.map((g) => g.belohnung).join(", ")) : ""}
                    </span>
                    <span className={`abzeichen ${erfuellt === schueler.length && schueler.length > 0 ? "gruen" : "grau"}`}>
                      {t.erfuellt(erfuellt, schueler.length)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {neu && (
          <details className="aufklapp">
            <summary className="knopf">{t.neu}</summary>
            <BlattFormular ziel={neu} />
          </details>
        )}
      </section>

      {blaetter.length > 0 && schueler.length > 0 && (
        <section className="panel">
          <h2>{t.uebersicht}</h2>
          <p className="leise klein">{t.legende}</p>
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t.schueler}</th>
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
                            <span key={x} className="abzeichen gold" title={t.bonusTitel(x)} style={{ marginLeft: 4 }}>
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
