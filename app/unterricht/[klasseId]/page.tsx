import SchuelerEinladen from "../SchuelerEinladen";
import { aktiveLinks } from "../einladenDaten";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import BlaetterBereich from "../BlaetterBereich";
import SchuljahrWechsel from "../SchuljahrWechsel";
import { CodeKarte, KlassenEinstellungen, LehrkraftDazu, MitgliedAktionen, SchuelerAnlegen } from "../KlassenVerwaltung";
import { klassenUebersicht } from "@/lib/abgaben";
import { fachNamen } from "@/lib/inhalte";
import { darfKlasse, klasseLesen } from "@/lib/klassen";
import { kurseDerKlasse } from "@/lib/kurse";
import { lehrkraftPflicht } from "@/lib/session";
import { datumMitZeit } from "@/lib/zeit";

export const metadata: Metadata = { title: "Klasse" };

type Props = { params: Promise<{ klasseId: string }>; searchParams: Promise<{ schon?: string }> };

/** Eine Klasse: Code, Aufgabenblätter, Übersicht, Schüler. Nur für Lehrkräfte dieser Klasse (und den Admin). */
export default async function KlassenSeite({ params, searchParams }: Props) {
  const ich = await lehrkraftPflicht();
  const klasseId = Number.parseInt((await params).klasseId, 10);
  if (!Number.isInteger(klasseId) || klasseId <= 0 || !(await darfKlasse(ich, klasseId))) notFound();
  const k = await klasseLesen(klasseId);
  if (!k) notFound();
  const [{ schueler, blaetter, stand, bonus }, kurse] = await Promise.all([klassenUebersicht(klasseId), kurseDerKlasse(klasseId, await fachNamen())]);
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
        {(await searchParams).schon && (
          <p className="meldung ok">Die Klasse {k.name} gab es schon – du bist jetzt als Lehrkraft dabei. Jede Klasse gibt es nur einmal.</p>
        )}
      </header>

      <section className="panel einstellung-bereich" id="einladen">
        <h2>Schüler einladen</h2>
        <p className="leise klein">Link, Code oder QR-Code – wer sich damit registriert, ist sofort in der Klasse {k.name}.</p>
        <SchuelerEinladen klassen={[{ id: k.id, name: k.name }]} aktiv={await aktiveLinks([{ id: k.id, name: k.name }])} />
      </section>

      <CodeKarte klasseId={k.id} code={k.code} />

      <section className="stapel">
        <div className="reihe" style={{ justifyContent: "space-between" }}>
          <h2>Kurse dieser Klasse</h2>
          <Link href={`/unterricht/kurs-neu?klasse=${k.id}`} className="knopf klein">
            + Kurs anlegen
          </Link>
        </div>
        {kurse.length === 0 ? (
          <p className="panel leise">Noch keine Kurse. Ein Kurs ist ein Fach in dieser Klasse, z. B. „Mathematik {k.name}“.</p>
        ) : (
          <ul className="klassen-liste">
            {kurse.map((ku) => (
              <li key={ku.id}>
                <Link href={`/unterricht/kurs/${ku.id}`} className="panel klassen-karte">
                  <b>{ku.anzeige}</b>
                  <span className="leise klein">{ku.lehrkraefte.map((l) => l.name).join(", ") || "ohne Lehrkraft"}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {blaetter.length > 0 && <BlaetterBereich titel="Ältere Aufgabenblätter (ohne Kurs)" blaetter={blaetter} schueler={schueler} stand={stand} bonus={bonus} />}

      <SchuljahrWechsel klasseId={k.id} name={k.name} schuljahr={k.schuljahr} />

      <section className="panel">
        <h2>Schüler ({schuelerListe.length})</h2>
        {schuelerListe.length === 0 ? (
          <p className="leise">Noch niemand. Gib den Klassen-Code weiter oder leg unten Accounts an.</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Letzter Login</th>
                  <th>Aktionen</th>
                </tr>
              </thead>
              <tbody>
                {schuelerListe.map((m) => (
                  <tr key={m.userId}>
                    <td>
                      <b>{m.name}</b> <span className="mono leise klein">#{m.nummer}</span>
                      {m.name !== m.benutzername && <div className="mono leise klein">{m.benutzername}</div>}
                      {m.vonLehrkraftAngelegt && (
                        <span className="abzeichen grau" style={{ marginLeft: 6 }} title="Account wurde von einer Lehrkraft angelegt">
                          angelegt
                        </span>
                      )}
                    </td>
                    <td className="klein">{datumMitZeit(m.letzterLogin)}</td>
                    <td>
                      <MitgliedAktionen klasseId={k.id} userId={m.userId} name={m.name} passwortErlaubt={m.vonLehrkraftAngelegt} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <SchuelerAnlegen klasseId={k.id} ohne={k.mitglieder.map((m) => m.userId)} />
      </section>

      <section className="panel">
        <h2>Lehrkräfte</h2>
        <ul className="stapel" style={{ gap: 6, listStyle: "none", margin: 0, padding: 0 }}>
          {lehrkraefte.map((m) => (
            <li key={m.userId} className="reihe" style={{ justifyContent: "space-between" }}>
              <span>
                <b>{m.name}</b> <span className="mono leise klein">#{m.nummer}</span>
              </span>
              {m.userId !== ich.id && <MitgliedAktionen klasseId={k.id} userId={m.userId} name={m.name} passwortErlaubt={false} />}
            </li>
          ))}
        </ul>
        <LehrkraftDazu klasseId={k.id} ohne={lehrkraefte.map((m) => m.userId)} />
      </section>

      <section className="panel">
        <h2>Klasse bearbeiten</h2>
        <KlassenEinstellungen klasseId={k.id} name={k.name} schuljahr={k.schuljahr} />
      </section>
    </main>
  );
}
