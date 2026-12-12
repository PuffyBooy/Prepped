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
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE, zeitText } from "../sprachtexte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].klasse.meta };
}

type Props = { params: Promise<{ klasseId: string }>; searchParams: Promise<{ schon?: string }> };

/** Eine Klasse: Code, Aufgabenblätter, Übersicht, Schüler. Nur für Lehrkräfte dieser Klasse (und den Admin). */
export default async function KlassenSeite({ params, searchParams }: Props) {
  const ich = await lehrkraftPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].klasse;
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
          {TEXTE[sprache].zurueckUnterricht}
        </Link>
        <h1>{k.name}</h1>
        {k.schuljahr && <p className="leise">{k.schuljahr}</p>}
        {(await searchParams).schon && (
          <p className="meldung ok">{t.schon(k.name)}</p>
        )}
      </header>

      <CodeKarte klasseId={k.id} code={k.code} />

      <section className="panel einstellung-bereich" id="einladen">
        <h2>{t.einladen}</h2>
        <p className="leise klein">{t.einladenText(k.name)}</p>
        <SchuelerEinladen klassen={[{ id: k.id, name: k.name }]} aktiv={await aktiveLinks([{ id: k.id, name: k.name }])} />
      </section>

      <section className="stapel">
        <div className="reihe" style={{ justifyContent: "space-between" }}>
          <h2>{t.kurse}</h2>
          <Link href={`/unterricht/kurs-neu?klasse=${k.id}`} className="knopf klein">
            {t.kursAnlegen}
          </Link>
        </div>
        {kurse.length === 0 ? (
          <p className="panel leise">{t.keineKurse(k.name)}</p>
        ) : (
          <ul className="klassen-liste">
            {kurse.map((ku) => (
              <li key={ku.id}>
                <Link href={`/unterricht/kurs/${ku.id}`} className="panel klassen-karte">
                  <b>{ku.anzeige}</b>
                  <span className="leise klein">{ku.lehrkraefte.map((l) => l.name).join(", ") || t.ohneLehrkraft}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {blaetter.length > 0 && <BlaetterBereich titel={t.aeltere} blaetter={blaetter} schueler={schueler} stand={stand} bonus={bonus} />}

      <SchuljahrWechsel klasseId={k.id} name={k.name} schuljahr={k.schuljahr} />

      <section className="panel">
        <h2>{t.schueler(schuelerListe.length)}</h2>
        {schuelerListe.length === 0 ? (
          <p className="leise">{t.niemand}</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t.name}</th>
                  <th>{t.letzterLogin}</th>
                  <th>{t.aktionen}</th>
                </tr>
              </thead>
              <tbody>
                {schuelerListe.map((m) => (
                  <tr key={m.userId}>
                    <td>
                      <b>{m.name}</b> <span className="mono leise klein">#{m.nummer}</span>
                      {m.name !== m.benutzername && <div className="mono leise klein">{m.benutzername}</div>}
                      {m.vonLehrkraftAngelegt && (
                        <span className="abzeichen grau" style={{ marginLeft: 6 }} title={t.angelegtTitel}>
                          {t.angelegt}
                        </span>
                      )}
                    </td>
                    <td className="klein">{zeitText(m.letzterLogin, sprache)}</td>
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
        <h2>{t.lehrkraefte}</h2>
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
        <h2>{t.bearbeiten}</h2>
        <KlassenEinstellungen klasseId={k.id} name={k.name} schuljahr={k.schuljahr} />
      </section>
    </main>
  );
}
