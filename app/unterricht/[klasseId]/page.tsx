import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BlattFormular from "../BlattFormular";
import { CodeKarte, KlassenEinstellungen, LehrkraftDazu, MitgliedAktionen, SchuelerAnlegen } from "../KlassenVerwaltung";
import { klassenUebersicht } from "@/lib/abgaben";
import { darfKlasse, klasseLesen } from "@/lib/klassen";
import { lehrkraftPflicht } from "@/lib/session";
import { datumMitZeit } from "@/lib/zeit";

export const metadata: Metadata = { title: "Klasse" };

type Props = { params: Promise<{ klasseId: string }> };

/** Eine Klasse: Code, Aufgabenblätter, Übersicht, Schüler. Nur für Lehrkräfte dieser Klasse (und den Admin). */
export default async function KlassenSeite({ params }: Props) {
  const ich = await lehrkraftPflicht();
  const klasseId = Number.parseInt((await params).klasseId, 10);
  if (!Number.isInteger(klasseId) || klasseId <= 0 || !(await darfKlasse(ich, klasseId))) notFound();
  const k = await klasseLesen(klasseId);
  if (!k) notFound();
  const { schueler, blaetter, stand } = await klassenUebersicht(klasseId);
  const lehrkraefte = k.mitglieder.filter((m) => m.rolle === "lehrkraft");
  const schuelerListe = k.mitglieder.filter((m) => m.rolle === "schueler");

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 8 }}>
        <Link href="/unterricht" className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← Unterricht
        </Link>
        <h1>{k.name}</h1>
        {k.schuljahr && <p className="leise">{k.schuljahr}</p>}
      </header>

      <CodeKarte klasseId={k.id} code={k.code} />

      <section className="stapel">
        <h2>Aufgabenblätter</h2>
        {blaetter.length === 0 ? (
          <p className="panel leise">Noch keine Blätter. Leg unten das erste an.</p>
        ) : (
          <ul className="blatt-liste">
            {blaetter.map((b) => {
              const erfuellt = schueler.filter((s) => stand(b.id, s.userId).erfuellt).length;
              return (
                <li key={b.id}>
                  <Link href={`/unterricht/${k.id}/blatt/${b.id}`} className="panel blatt-karte">
                    <b>{b.titel}</b>
                    <span className="leise klein">
                      {b.beispiele.length} Beispiele · {b.frist ? `bis ${datumMitZeit(b.frist)}` : "ohne Frist"}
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
        <details className="aufklapp">
          <summary className="knopf">+ Neues Aufgabenblatt</summary>
          <BlattFormular klasseId={k.id} />
        </details>
      </section>

      {blaetter.length > 0 && schueler.length > 0 && (
        <section className="panel">
          <h2>Übersicht</h2>
          <p className="leise klein">✓ = genug Beispiele (Schwelle erreicht), sonst erledigt/nötig.</p>
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>Schüler</th>
                  {blaetter.map((b) => (
                    <th key={b.id} className="zahl" title={b.titel}>
                      <Link href={`/unterricht/${k.id}/blatt/${b.id}`}>{b.titel.length > 14 ? `${b.titel.slice(0, 13)}…` : b.titel}</Link>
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
                      return (
                        <td key={b.id} className={`zahl ${st.erfuellt ? "zelle-gut" : st.erledigt === 0 ? "zelle-leer" : "zelle-teil"}`}>
                          {st.erfuellt ? "✓" : `${st.erledigt}/${st.noetig}`}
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

      <section className="panel">
        <h2>Schüler ({schuelerListe.length})</h2>
        {schuelerListe.length === 0 ? (
          <p className="leise">Noch niemand. Gib den Klassen-Code weiter oder leg unten Accounts an.</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>Benutzername</th>
                  <th>Letzter Login</th>
                  <th>Aktionen</th>
                </tr>
              </thead>
              <tbody>
                {schuelerListe.map((m) => (
                  <tr key={m.userId}>
                    <td className="mono">
                      {m.benutzername}
                      {m.vonLehrkraftAngelegt && (
                        <span className="abzeichen grau" style={{ marginLeft: 6 }} title="Account wurde von einer Lehrkraft angelegt">
                          angelegt
                        </span>
                      )}
                    </td>
                    <td className="klein">{datumMitZeit(m.letzterLogin)}</td>
                    <td>
                      <MitgliedAktionen klasseId={k.id} userId={m.userId} name={m.benutzername} passwortErlaubt={m.vonLehrkraftAngelegt} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <SchuelerAnlegen klasseId={k.id} />
      </section>

      <section className="panel">
        <h2>Lehrkräfte</h2>
        <ul className="stapel" style={{ gap: 6, listStyle: "none", margin: 0, padding: 0 }}>
          {lehrkraefte.map((m) => (
            <li key={m.userId} className="reihe" style={{ justifyContent: "space-between" }}>
              <span className="mono">{m.benutzername}</span>
              {m.userId !== ich.id && <MitgliedAktionen klasseId={k.id} userId={m.userId} name={m.benutzername} passwortErlaubt={false} />}
            </li>
          ))}
        </ul>
        <LehrkraftDazu klasseId={k.id} />
      </section>

      <section className="panel">
        <h2>Klasse bearbeiten</h2>
        <KlassenEinstellungen klasseId={k.id} name={k.name} schuljahr={k.schuljahr} />
      </section>
    </main>
  );
}
