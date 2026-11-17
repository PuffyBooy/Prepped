import SchuelerEinladen from "../../SchuelerEinladen";
import { aktiveLinks } from "../../einladenDaten";
import { inhaltOptionen } from "@/lib/zugang";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import BlaetterBereich from "../../BlaetterBereich";
import { KursEinstellungen, KursMitteilungen, KursPruefungen, StoffZuweisen, type StoffEintrag } from "../../KursTeile";
import { mitteilungenLesen } from "@/lib/mitteilungen";
import { kursUebersicht } from "@/lib/abgaben";
import { db } from "@/lib/db";
import { pruefung } from "@/lib/db/schema";
import { faecherLesen } from "@/lib/inhalte";
import { alleKlassen, darfKurs, darfThemaZuweisen, kursLesen, kursSchueler, lehrkraefteLesen, themaInfosLesen } from "@/lib/kurse";
import { ARTEN } from "@/lib/pruefungen";
import { lehrkraftPflicht } from "@/lib/session";
import { datumMitZeit } from "@/lib/zeit";

export const metadata: Metadata = { title: "Kurs" };

type Props = { params: Promise<{ kursId: string }> };

/** Ein Kurs (Fach × Klasse): Stoff zuweisen, Aufgabenblätter, Prüfungen, Schüler, Einstellungen. */
export default async function KursSeite({ params }: Props) {
  const ich = await lehrkraftPflicht();
  const kursId = Number.parseInt((await params).kursId, 10);
  if (!Number.isInteger(kursId) || kursId <= 0 || !(await darfKurs(ich, kursId))) notFound();
  // Demo: nur der allgemeine Stoff (nichts, was Lehrkräfte selbst angelegt haben)
  const faecher = await faecherLesen(ich.demo ? await inhaltOptionen(ich) : { auchUnsichtbare: true });
  const namen = new Map(faecher.map((f) => [f.slug, f.name]));
  const k = await kursLesen(kursId, namen);
  if (!k) notFound();
  const [infos, lehrkraefte, uebersicht, schueler, pruefungen, klassen] = await Promise.all([
    themaInfosLesen(),
    lehrkraefteLesen(),
    kursUebersicht(kursId),
    kursSchueler(kursId),
    db.select().from(pruefung).where(eq(pruefung.kursId, kursId)).orderBy(asc(pruefung.datum)),
    alleKlassen(),
  ]);
  const mitteilungen = await mitteilungenLesen([kursId], 60);
  const lkName = new Map(lehrkraefte.map((l) => [l.id, l.name]));
  const zugewiesen = new Set(k.themen);

  // eigenes Fach zuerst, dann die anderen
  const sortiert = [...faecher].sort((a, b) => Number(b.slug === k.fach) - Number(a.slug === k.fach));
  const stoff: StoffEintrag[] = sortiert.flatMap((f) =>
    f.themen.map((t) => {
      const info = infos.get(t.id);
      return {
        id: t.id,
        titel: t.titel,
        fachName: f.name,
        besitzer: info?.besitzerId ? (lkName.get(info.besitzerId) ?? "?") : null,
        erlaubt: darfThemaZuweisen(ich, info),
        zugewiesen: zugewiesen.has(t.id),
        datum: t.datum ?? "",
      };
    }),
  );
  const eigeneThemen = (faecher.find((f) => f.slug === k.fach)?.themen ?? []).filter((t) => zugewiesen.has(t.id)).map((t) => ({ slug: t.slug, titel: t.titel }));

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 8 }}>
        <Link href="/unterricht" className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← Unterricht
        </Link>
        <span className="tag">Kurs</span>
        <h1>{k.anzeige}</h1>
        <p className="reihe" style={{ gap: 8 }}>
          {k.klassen.map((x) => (
            <Link key={x.id} href={`/unterricht/${x.id}`} className="abzeichen" style={{ textDecoration: "none" }}>
              Klasse {x.name}
            </Link>
          ))}
          <span className="leise klein">
            {schueler.length} Schüler · Lehrkraft: {k.lehrkraefte.map((l) => l.name).join(", ")}
          </span>
        </p>
      </header>

      <nav className="sprung-nav" aria-label="Bereiche des Kurses">
        <a href="#mitteilungen">Mitteilungen</a>
        <a href="#stoff">Stoff</a>
        <a href="#abgaben">Abgaben</a>
        <a href="#pruefungen">Prüfungen</a>
        <a href="#schueler">Schüler &amp; einladen</a>
        <a href="#einstellungen">Einstellungen</a>
      </nav>

      <section id="mitteilungen" className="panel einstellung-bereich">
        <header>
          <span className="tag">📣</span>
          <h2>Mitteilungen</h2>
        </header>
        <p className="leise klein">Eine kurze Nachricht an alle Schüler des Kurses. Sie steht 3 Wochen lang auf ihrer Startseite und bei „Meine Kurse“.</p>
        <KursMitteilungen
          kursId={k.id}
          liste={mitteilungen.map((m) => ({ id: m.id, text: m.text, von: m.von, perMail: m.perMail, zeit: datumMitZeit(m.erstelltAm) }))}
        />
      </section>

      <section id="stoff" className="panel einstellung-bereich">
        <header>
          <span className="tag">1</span>
          <h2>Stoff</h2>
        </header>
        <p className="leise klein">
          Häkchen = die Schüler dieses Kurses sehen das Thema. Zuweisen kannst du deinen eigenen Stoff und Stoff, den eine Lehrkraft „für alle“
          freigegeben hat. Wem welcher Stoff gehört, legt der Admin fest. Noch niemandem zugeordneter Stoff ist (wie bisher) für alle sichtbar.
          Eigene Themen anlegen und Seiten bauen: <Link href="/unterricht/stoff#neu">Mein Stoff → Neues Thema</Link>.
        </p>
        {stoff.length === 0 ? <p className="leise">Noch kein Stoff vorhanden.</p> : <StoffZuweisen kursId={k.id} eintraege={stoff} />}
      </section>

      <div id="abgaben" className="stapel einstellung-bereich">
        <BlaetterBereich blaetter={uebersicht.blaetter} schueler={uebersicht.schueler} stand={uebersicht.stand} neu={{ kursId: k.id }} titel="Abgaben (Aufgabenblätter)" />
      </div>

      <section id="pruefungen" className="panel einstellung-bereich">
        <header>
          <span className="tag">3</span>
          <h2>Prüfungen</h2>
        </header>
        <p className="leise klein">
          Schularbeiten, Tests, Wiederholungen dieses Kurses. Die Schüler sehen sie auf ihrer Startseite mit dem Stoff als Checkliste und werden 7, 3 und 1
          Tag vorher per Mail erinnert. Ganzen Schularbeitsplan einlesen: <Link href="/unterricht/termine">Termine</Link>.
        </p>
        <KursPruefungen
          kursId={k.id}
          arten={ARTEN}
          themen={eigeneThemen}
          pruefungen={pruefungen.map((p) => ({ id: p.id, art: p.art, titel: p.titel, datum: p.datum, notiz: p.notiz, themen: p.themen }))}
        />
      </section>

      <section id="schueler" className="panel einstellung-bereich">
        <header>
          <span className="tag">4</span>
          <h2>Schüler ({schueler.length})</h2>
        </header>
        <div className="stapel" style={{ gap: 6 }}>
          <b>Schüler einladen</b>
          <p className="leise klein">Link, Code oder QR-Code – wer sich damit registriert, ist sofort in der Klasse und damit im Kurs.</p>
          <SchuelerEinladen klassen={k.klassen} aktiv={await aktiveLinks(k.klassen)} />
        </div>
        {schueler.length > 0 && (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Klasse</th>
                  <th>Letzter Login</th>
                </tr>
              </thead>
              <tbody>
                {schueler.map((s) => (
                  <tr key={s.userId}>
                    <td>{s.name}</td>
                    <td>{s.klasse}</td>
                    <td className="klein">{datumMitZeit(s.letzterLogin)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section id="einstellungen" className="panel einstellung-bereich">
        <header>
          <span className="tag">5</span>
          <h2>Einstellungen</h2>
        </header>
        <KursEinstellungen
          kursId={k.id}
          name={k.name}
          klassen={k.klassen.map((x) => x.id)}
          alleKlassen={klassen.map((x) => ({ id: x.id, name: x.name }))}
          lehrkraefte={k.lehrkraefte}
          ichId={ich.id}
        />
      </section>
    </main>
  );
}
