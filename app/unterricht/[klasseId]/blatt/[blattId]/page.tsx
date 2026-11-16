import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BlattFormular from "../../../BlattFormular";
import { BlattLoeschen, FrageBeantwortet } from "../../../BlattKnoepfe";
import { beispielText } from "@/lib/aufgaben-parser";
import { blattLesen, blattUebersicht, fristVorbei } from "@/lib/abgaben";
import { darfKlasse, klasseLesen } from "@/lib/klassen";
import { lehrkraftPflicht } from "@/lib/session";
import { dateZuWienEingabe, datumMitZeit } from "@/lib/zeit";

export const metadata: Metadata = { title: "Aufgabenblatt" };

type Props = { params: Promise<{ klasseId: string; blattId: string }> };

/** Ein Aufgabenblatt aus Sicht der Lehrkraft: wer hat was, Fragen, Kommentare, CSV. */
export default async function BlattSeite({ params }: Props) {
  const ich = await lehrkraftPflicht();
  const p = await params;
  const klasseId = Number.parseInt(p.klasseId, 10);
  const blattId = Number.parseInt(p.blattId, 10);
  if (!Number.isInteger(klasseId) || !Number.isInteger(blattId) || !(await darfKlasse(ich, klasseId))) notFound();
  const [blatt, k] = await Promise.all([blattLesen(blattId), klasseLesen(klasseId)]);
  if (!blatt || !k || blatt.klasseId !== klasseId) notFound();
  const { zeilen, fragenNachBeispiel, proBeispiel } = await blattUebersicht(blatt);
  const erfuellt = zeilen.filter((z) => z.stand.erfuellt).length;
  const kommentare = zeilen.filter((z) => z.kommentar);
  const offeneFragen = fragenNachBeispiel.reduce((s, g) => s + g.offen, 0);

  return (
    <main className="seite seite-breit">
      <header className="stapel" style={{ gap: 8 }}>
        <Link href={`/unterricht/${k.id}`} className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← {k.name}
        </Link>
        <h1>{blatt.titel}</h1>
        <p className="leise">
          {blatt.beispiele.length} Beispiele · nötig {blatt.schwelle} % ·{" "}
          {blatt.frist ? `Frist ${datumMitZeit(blatt.frist)}${fristVorbei(blatt) ? " (vorbei)" : ""}` : "ohne Frist"}
          {blatt.frist && ` · danach ${blatt.nachFrist === "sperren" ? "gesperrt" : "verspätet möglich"}`}
        </p>
      </header>

      <div className="zahlen">
        <div className="zahl-kachel">
          <b>
            {erfuellt}/{zeilen.length}
          </b>
          <span>haben genug</span>
        </div>
        <div className="zahl-kachel">
          <b>{zeilen.filter((z) => z.stand.erledigt === 0).length}</b>
          <span>noch nichts abgehakt</span>
        </div>
        <div className="zahl-kachel">
          <b>{offeneFragen}</b>
          <span>offene Fragen</span>
        </div>
      </div>

      <section className="panel">
        <div className="reihe" style={{ justifyContent: "space-between" }}>
          <h2>Wer hat was?</h2>
          <a href={`/api/unterricht/blatt/${blatt.id}/csv`} className="knopf geist klein" download>
            Als CSV (Excel)
          </a>
        </div>
        {zeilen.length === 0 ? (
          <p className="leise">Die Klasse hat noch keine Schüler.</p>
        ) : (
          <div className="tabelle-wrap">
            <table className="abgabe-tabelle">
              <thead>
                <tr>
                  <th>Schüler</th>
                  {blatt.beispiele.map((b) => (
                    <th key={b.id} className="mitte mono" title={beispielText(b)}>
                      {b.id}
                    </th>
                  ))}
                  <th className="zahl">Stand</th>
                </tr>
              </thead>
              <tbody>
                {zeilen.map((z) => (
                  <tr key={z.userId}>
                    <td className="mono">{z.name}</td>
                    {blatt.beispiele.map((b) => {
                      const e = z.erledigt.get(b.id);
                      const f = z.fragen.get(b.id);
                      return (
                        <td key={b.id} className={`mitte ${e ? (e.verspaetet ? "zelle-teil" : "zelle-gut") : ""}`} title={f ? `Frage: ${f.text}` : undefined}>
                          {e ? (e.verspaetet ? "✓ⱽ" : "✓") : ""}
                          {f && <span className="frage-punkt">?</span>}
                        </td>
                      );
                    })}
                    <td className={`zahl ${z.stand.erfuellt ? "zelle-gut" : z.stand.erledigt === 0 ? "zelle-leer" : ""}`}>
                      {z.stand.erledigt === 0 ? "nichts" : z.stand.erfuellt ? `✓ ${z.stand.erledigt}` : `fehlt ${z.stand.noetig - z.stand.erledigt}`}
                    </td>
                  </tr>
                ))}
                <tr>
                  <td className="leise klein">so viele haben es</td>
                  {blatt.beispiele.map((b) => (
                    <td key={b.id} className="mitte leise klein">
                      {proBeispiel.get(b.id)}
                    </td>
                  ))}
                  <td />
                </tr>
              </tbody>
            </table>
          </div>
        )}
        <p className="leise klein">✓ abgehakt · ✓ⱽ nach der Frist abgehakt · ? Frage zu diesem Beispiel</p>
      </section>

      <section className="panel">
        <h2>Fragen</h2>
        {fragenNachBeispiel.length === 0 ? (
          <p className="leise">Keine Fragen zu diesem Blatt.</p>
        ) : (
          fragenNachBeispiel.map((g) => {
            const b = blatt.beispiele.find((x) => x.id === g.beispiel);
            return (
              <div key={g.beispiel} className="stapel frage-gruppe" style={{ gap: 6 }}>
                <h3 className="mono">
                  {b ? beispielText(b) : g.beispiel} <span className="abzeichen grau">{g.liste.length}×</span>
                </h3>
                <ul className="stapel" style={{ gap: 6 }}>
                  {g.liste.map((f) => (
                    <li key={f.userId} className="reihe frage-zeile" style={{ opacity: f.beantwortet ? 0.55 : 1 }}>
                      <span className="mono klein">{f.name}</span>
                      <span style={{ flex: 1, minWidth: 160 }}>{f.text || <i className="leise">(ohne Text)</i>}</span>
                      <FrageBeantwortet klasseId={k.id} blattId={blatt.id} userId={f.userId} beispiel={g.beispiel} beantwortet={f.beantwortet} />
                    </li>
                  ))}
                </ul>
              </div>
            );
          })
        )}
      </section>

      {kommentare.length > 0 && (
        <section className="panel">
          <h2>Kommentare</h2>
          <ul className="stapel" style={{ gap: 8 }}>
            {kommentare.map((z) => (
              <li key={z.userId}>
                <span className="mono klein">{z.name}:</span> {z.kommentar}
              </li>
            ))}
          </ul>
        </section>
      )}

      <details className="aufklapp">
        <summary className="knopf geist">Blatt bearbeiten</summary>
        <BlattFormular
          klasseId={k.id}
          vorlage={{
            id: blatt.id,
            titel: blatt.titel,
            eingabe: blatt.eingabe,
            frist: dateZuWienEingabe(blatt.frist),
            nachFrist: blatt.nachFrist,
            schwelle: blatt.schwelle,
          }}
        />
        <div className="reihe" style={{ marginTop: 12 }}>
          <BlattLoeschen klasseId={k.id} blattId={blatt.id} titel={blatt.titel} />
        </div>
      </details>
    </main>
  );
}
