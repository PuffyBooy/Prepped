import type { Metadata } from "next";
import { fachNamen } from "@/lib/inhalte";
import { kurseDerLehrkraft, kurseDesSchuelers } from "@/lib/kurse";
import { ERLAUBT, ERLAUBT_TEXT, groesseText, MAX_GROESSE_MB, mitschriftenLesen } from "@/lib/mitschriften";
import { nutzerPflicht } from "@/lib/session";
import { wunschZiele } from "@/lib/wuensche";
import { datumKurz } from "@/lib/zeit";
import Hochladen from "./Hochladen";
import MitschriftKnoepfe from "./MitschriftKnoepfe";

export const metadata: Metadata = { title: "Mitschrift hochladen" };

/** Mitschriften hochladen. Man sieht nur die eigenen Dateien; der Admin sieht alle unter Admin → Mitschriften. */
export default async function MitschriftenSeite() {
  const ich = await nutzerPflicht();
  const namen = await fachNamen();
  const [ziele, meine, kurse] = await Promise.all([
    wunschZiele(ich.rolle === "admin"),
    mitschriftenLesen(ich.id, { nurVon: ich.id }),
    ich.rolle === "mitglied" ? kurseDesSchuelers(ich.id, namen) : kurseDerLehrkraft(ich, namen),
  ]);
  const accept = Object.keys(ERLAUBT)
    .map((e) => "." + e)
    .join(",");

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <h1>Mitschrift hochladen</h1>
        <p className="lead">
          Hast du eine gute Mitschrift, ein Arbeitsblatt oder Notizen aus GoodNotes? Lad sie hoch. Daraus werden neue Seiten mit Zusammenfassung,
          Lernkarten und Beispielen.
        </p>
        <p className="hinweis">
          Deine Datei geht an die Lehrkraft deines Kurses (oder an den Admin), die Klasse sieht sie nicht. Die Lehrkraft prüft sie und baut daraus
          vielleicht Lernstoff. Bitte nichts Privates hochladen (keine Fotos von Personen, keine Namen oder Adressen).
        </p>
      </header>

      <section className="panel">
        <Hochladen ziele={ziele} kurse={kurse.map((k) => ({ id: k.id, name: k.anzeige }))} accept={accept} maxMb={MAX_GROESSE_MB} erlaubtText={ERLAUBT_TEXT} />
      </section>

      <section className="stapel">
        <h2>Deine Dateien</h2>
        {meine.length === 0 ? (
          <p className="leise">Noch nichts hochgeladen.</p>
        ) : (
          <ul className="wunsch-liste">
            {meine.map((m) => (
              <li key={m.id} className={`wunsch${m.status === "verarbeitet" ? " erledigt" : ""}`}>
                <div className="wunsch-kopf">
                  {m.status === "verarbeitet" ? (
                    <span className="abzeichen gruen">✓ angenommen</span>
                  ) : m.status === "abgelehnt" ? (
                    <span className="abzeichen grau">nicht übernommen</span>
                  ) : (
                    <span className="abzeichen">wird geprüft</span>
                  )}
                  <span className="abzeichen grau">{m.wofuer}</span>
                  <span className="leise klein mono">
                    {datumKurz(m.erstelltAm)} · {groesseText(m.groesse)}
                  </span>
                </div>
                <p className="wunsch-text mono">{m.dateiname}</p>
                {m.notiz && <p className="wunsch-antwort">{m.notiz}</p>}
                {m.antwort && <p className="wunsch-antwort">💬 Lehrkraft: {m.antwort}</p>}
                {m.status === "neu" && <MitschriftKnoepfe id={m.id} admin={false} verarbeitet={false} loeschbar />}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
