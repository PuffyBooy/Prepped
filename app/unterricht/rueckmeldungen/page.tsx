import type { Metadata } from "next";
import Link from "next/link";
import WunschVerwalten from "@/app/admin/wuensche/WunschVerwalten";
import FrageKnoepfe from "@/app/fragen/FrageKnoepfe";
import { fachNamen } from "@/lib/inhalte";
import { kurseDerLehrkraft, sichtbareKursIds } from "@/lib/kurse";
import { lehrerFragenLesen } from "@/lib/lehrerfragen";
import { lehrkraftPflicht } from "@/lib/session";
import { wuenscheLesen } from "@/lib/wuensche";
import { datumKurz } from "@/lib/zeit";

export const metadata: Metadata = { title: "Wünsche & Fragen" };

/** Was die Schüler der eigenen Kurse sich wünschen und fragen – beantworten, erledigen, als geklärt markieren. */
export default async function RueckmeldungenSeite() {
  const ich = await lehrkraftPflicht();
  const kursIds = await sichtbareKursIds(ich);
  const kurse = await kurseDerLehrkraft(ich, await fachNamen());
  const kursName = new Map(kurse.map((k) => [k.id, k.anzeige]));
  const nurKurse = kursIds !== null;
  const [wuensche, fragen] = await Promise.all([
    wuenscheLesen(ich.id, { mitAutor: true, kursIds: kursIds ?? null, nurKurse }),
    lehrerFragenLesen(ich.id, { mitAutor: true, kursIds: kursIds ?? null, nurKurse }),
  ]);
  const offeneWuensche = wuensche.filter((w) => w.status === "offen");
  const offeneFragen = fragen.filter((f) => f.status === "offen");
  const kursText = (id: number | null) => (id ? (kursName.get(id) ?? `Kurs ${id}`) : "ohne Kurs");

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <Link href="/unterricht" className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← Unterricht
        </Link>
        <h1>Wünsche &amp; Fragen</h1>
        <p className="lead">Was sich die Schüler deiner Kurse an Stoff wünschen und was sie in der Stunde fragen wollen. Du siehst, von wem es ist – die Klasse nicht.</p>
      </header>

      <nav className="sprung-nav" aria-label="Bereiche">
        <a href="#wuensche">Wünsche ({offeneWuensche.length})</a>
        <a href="#fragen">Fragen ({offeneFragen.length})</a>
        <Link href="/fragen?zeigen=alle">Fragen groß herzeigen</Link>
      </nav>

      <section id="wuensche" className="panel stapel einstellung-bereich">
        <h2>Stoff-Wünsche</h2>
        {wuensche.length === 0 ? (
          <p className="leise">Noch keine Wünsche aus deinen Kursen.</p>
        ) : (
          <ul className="wunsch-liste">
            {wuensche.map((w) => (
              <li key={w.id} className={`wunsch${w.status === "erledigt" ? " erledigt" : ""}`}>
                <div className="wunsch-kopf">
                  <span className="abzeichen" title="Stimmen">
                    👍 {w.stimmen}
                  </span>
                  <span className="abzeichen grau">{kursText(w.kursId)}</span>
                  <span className="abzeichen grau">{w.wofuer}</span>
                  <span className="leise klein">
                    von <b className="mono">{w.autor}</b> · {datumKurz(w.erstelltAm)}
                  </span>
                </div>
                <p className="wunsch-text">{w.text}</p>
                {w.antwort && <p className="wunsch-antwort">💬 {w.antwort}</p>}
                <WunschVerwalten id={w.id} erledigt={w.status === "erledigt"} />
              </li>
            ))}
          </ul>
        )}
        <p className="leise klein">
          Tipp: Material zum Wunsch hochladen und die KI eine Seite bauen lassen – unter <Link href="/unterricht/stoff">Mein Stoff</Link>.
        </p>
      </section>

      <section id="fragen" className="panel stapel einstellung-bereich">
        <h2>Fragen für die Stunde</h2>
        {fragen.length === 0 ? (
          <p className="leise">Noch keine Fragen aus deinen Kursen.</p>
        ) : (
          <ul className="wunsch-liste">
            {[...offeneFragen, ...fragen.filter((f) => f.status === "geklaert").slice(0, 30)].map((f) => (
              <li key={f.id} className={`wunsch${f.status === "geklaert" ? " erledigt" : ""}`}>
                <div className="wunsch-kopf">
                  <span className="abzeichen grau">{kursText(f.kursId)}</span>
                  <span className="abzeichen grau">
                    {f.fachName}
                    {f.themaTitel ? ` · ${f.themaTitel}` : ""}
                  </span>
                  <span className="leise klein">
                    von <b className="mono">{f.autor}</b> · {datumKurz(f.erstelltAm)}
                  </span>
                </div>
                <p className="wunsch-text">{f.text}</p>
                <FrageKnoepfe id={f.id} geklaert={f.status === "geklaert"} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
