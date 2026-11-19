import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BlattFormular from "../../BlattFormular";
import { BlattLoeschen, FrageBeantwortet } from "../../BlattKnoepfe";
import { belohnungKurz, beispielText } from "@/lib/aufgaben-parser";
import { abgabeDateienDesBlatts, blattLesen, blattOrt, blattUebersicht, darfBlatt, fristVorbei } from "@/lib/abgaben";
import TeamsAufgabe from "../TeamsAufgabe";
import { seitenUrl } from "@/lib/mail";
import { lehrkraftPflicht } from "@/lib/session";
import { dateZuWienEingabe, datumMitZeit } from "@/lib/zeit";

export const metadata: Metadata = { title: "Aufgabenblatt" };

type Props = { params: Promise<{ blattId: string }> };

/** Ein Aufgabenblatt aus Sicht der Lehrkraft: wer hat was, Fragen, Kommentare, CSV. */
export default async function BlattSeite({ params }: Props) {
  const ich = await lehrkraftPflicht();
  const blattId = Number.parseInt((await params).blattId, 10);
  const blatt = Number.isInteger(blattId) && blattId > 0 ? await blattLesen(blattId) : null;
  if (!blatt || !(await darfBlatt(ich, blatt))) notFound();
  const [{ zeilen, fragenNachBeispiel, proBeispiel }, ort, dateien, link] = await Promise.all([
    blattUebersicht(blatt),
    blattOrt(blatt),
    abgabeDateienDesBlatts(blatt.id),
    seitenUrl(`/abgaben/${blatt.id}`),
  ]);
  const anleitung = [
    `Öffne das Aufgabenblatt „${blatt.titel}“ in Prepped und hake jedes Beispiel ab, das du gerechnet hast.`,
    blatt.dateiAbgabe ? "Lade deine Ausarbeitung als Foto oder PDF hoch." : "",
    `Nötig: ${blatt.schwelle} % der Beispiele.`,
    blatt.frist ? `Frist in Prepped: ${datumMitZeit(blatt.frist)}.` : "",
    "Fragen zu einzelnen Beispielen kannst du direkt dort stellen.",
  ]
    .filter(Boolean)
    .join(" ");
  const zurueck = blatt.kursId ? `/unterricht/kurs/${blatt.kursId}` : `/unterricht/${blatt.klasseId}`;
  const dateienVon = (userId: string) => dateien.filter((d) => d.userId === userId);
  const erfuellt = zeilen.filter((z) => z.stand.erfuellt).length;
  const kommentare = zeilen.filter((z) => z.kommentar);
  const offeneFragen = fragenNachBeispiel.reduce((s, g) => s + g.offen, 0);
  const bonusBsp = blatt.bonus.flatMap((g) => g.beispiele.map((b) => ({ ...b, belohnung: g.belohnung })));
  const alleBsp = [...blatt.beispiele, ...bonusBsp];

  return (
    <main className="seite seite-breit">
      <header className="stapel" style={{ gap: 8 }}>
        <Link href={zurueck} className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← {ort}
        </Link>
        <h1>{blatt.titel}</h1>
        <p className="leise">
          {blatt.beispiele.length} Beispiele · nötig {blatt.schwelle} % ·{" "}
          {blatt.frist ? `Frist ${datumMitZeit(blatt.frist)}${fristVorbei(blatt) ? " (vorbei)" : ""}` : "ohne Frist"}
          {blatt.frist && ` · danach ${blatt.nachFrist === "sperren" ? "gesperrt" : "verspätet möglich"}`}
        </p>
        {blatt.bonus.length > 0 && (
          <div className="beispiel-chips">
            {blatt.bonus.map((g) => (
              <span key={g.belohnung + g.eingabe} className="abzeichen gold">
                Freiwillig für {g.belohnung}: {g.beispiele.map((b) => beispielText(b)).join(", ")}
              </span>
            ))}
          </div>
        )}
      </header>

      <TeamsAufgabe link={link} titel={blatt.titel} anleitung={anleitung} frist={blatt.frist ? datumMitZeit(blatt.frist) : null} />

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
        {blatt.bonus.map((g) => (
          <div key={g.belohnung + g.eingabe} className="zahl-kachel">
            <b style={{ color: "var(--gold)" }}>{zeilen.filter((z) => z.bonus.includes(g.belohnung)).length}</b>
            <span>haben das {g.belohnung}</span>
          </div>
        ))}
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
                  {bonusBsp.map((b) => (
                    <th key={b.id} className="mitte mono bonus-kopf" title={`Freiwillig für ${b.belohnung}: ${beispielText(b)}`}>
                      {b.id}
                      <small>{belohnungKurz(b.belohnung)}</small>
                    </th>
                  ))}
                  <th className="zahl">Stand</th>
                  {bonusBsp.length > 0 && <th className="mitte bonus-kopf">Bonus</th>}
                  {blatt.dateiAbgabe && <th>Dateien</th>}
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
                    {bonusBsp.map((b) => {
                      const e = z.bonusErledigt.get(b.id);
                      const f = z.fragen.get(b.id);
                      return (
                        <td key={b.id} className={`mitte ${e ? "zelle-bonus" : ""}`} title={f ? `Frage: ${f.text}` : undefined}>
                          {e ? (e.verspaetet ? "✓ⱽ" : "✓") : ""}
                          {f && <span className="frage-punkt">?</span>}
                        </td>
                      );
                    })}
                    <td className={`zahl ${z.stand.erfuellt ? "zelle-gut" : z.stand.erledigt === 0 ? "zelle-leer" : ""}`}>
                      {z.stand.erledigt === 0 ? "nichts" : z.stand.erfuellt ? `✓ ${z.stand.erledigt}` : `fehlt ${z.stand.noetig - z.stand.erledigt}`}
                    </td>
                    {bonusBsp.length > 0 && (
                      <td className={`mitte ${z.bonus.length ? "zelle-bonus" : ""}`} title={z.bonus.length ? `Verdient: ${z.bonus.join(", ")}` : "kein Bonus"}>
                        <span className="reihe" style={{ gap: 4, justifyContent: "center", flexWrap: "nowrap" }}>
                          {z.bonus.map((x) => (
                            <span key={x} className="abzeichen gold">
                              {belohnungKurz(x)}
                            </span>
                          ))}
                        </span>
                      </td>
                    )}
                    {blatt.dateiAbgabe && (
                      <td className="klein">
                        {dateienVon(z.userId).map((d) => (
                          <a key={d.id} href={`/api/abgaben/datei/${d.id}`} target="_blank" rel="noopener" className="datei-link" title={d.dateiname}>
                            📎 {d.dateiname.length > 14 ? `${d.dateiname.slice(0, 12)}…` : d.dateiname}
                          </a>
                        ))}
                      </td>
                    )}
                  </tr>
                ))}
                <tr>
                  <td className="leise klein">so viele haben es</td>
                  {alleBsp.map((b) => (
                    <td key={b.id} className="mitte leise klein">
                      {proBeispiel.get(b.id)}
                    </td>
                  ))}
                  <td />
                  {bonusBsp.length > 0 && <td />}
                  {blatt.dateiAbgabe && <td />}
                </tr>
              </tbody>
            </table>
          </div>
        )}
        <p className="leise klein">
          ✓ abgehakt · ✓ⱽ nach der Frist abgehakt · ? Frage zu diesem Beispiel
          {bonusBsp.length > 0 && " · Gold = freiwillig (Bonus), zählt nicht zum Stand; „Bonus“ zeigt, wer die Belohnung verdient hat"}
        </p>
      </section>

      <section className="panel">
        <h2>Fragen</h2>
        {fragenNachBeispiel.length === 0 ? (
          <p className="leise">Keine Fragen zu diesem Blatt.</p>
        ) : (
          fragenNachBeispiel.map((g) => {
            const b = alleBsp.find((x) => x.id === g.beispiel);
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
                      <FrageBeantwortet blattId={blatt.id} userId={f.userId} beispiel={g.beispiel} beantwortet={f.beantwortet} />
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
          ziel={blatt.kursId ? { kursId: blatt.kursId } : { klasseId: blatt.klasseId! }}
          zurueck={zurueck}
          vorlage={{
            id: blatt.id,
            titel: blatt.titel,
            eingabe: blatt.eingabe,
            frist: dateZuWienEingabe(blatt.frist),
            nachFrist: blatt.nachFrist,
            schwelle: blatt.schwelle,
            dateiAbgabe: blatt.dateiAbgabe,
            bonus: blatt.bonus.map((g) => ({ belohnung: g.belohnung, eingabe: g.eingabe })),
          }}
        />
        <div className="reihe" style={{ marginTop: 12 }}>
          <BlattLoeschen blattId={blatt.id} titel={blatt.titel} />
        </div>
      </details>
    </main>
  );
}
