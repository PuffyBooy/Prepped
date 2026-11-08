import type { Metadata } from "next";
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
  const [ziele, meine] = await Promise.all([wunschZiele(ich.rolle === "admin"), mitschriftenLesen(ich.id, { nurVon: ich.id })]);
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
          Nur der Admin sieht deine Dateien, die Klasse nicht. Bitte nichts Privates hochladen (keine Fotos von Personen, keine Namen oder
          Adressen).
        </p>
      </header>

      <section className="panel">
        <Hochladen ziele={ziele} accept={accept} maxMb={MAX_GROESSE_MB} erlaubtText={ERLAUBT_TEXT} />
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
                  {m.status === "verarbeitet" ? <span className="abzeichen gruen">✓ verarbeitet</span> : <span className="abzeichen">neu</span>}
                  <span className="abzeichen grau">{m.wofuer}</span>
                  <span className="leise klein mono">
                    {datumKurz(m.erstelltAm)} · {groesseText(m.groesse)}
                  </span>
                </div>
                <p className="wunsch-text mono">{m.dateiname}</p>
                {m.notiz && <p className="wunsch-antwort">{m.notiz}</p>}
                {m.status === "neu" && <MitschriftKnoepfe id={m.id} admin={false} verarbeitet={false} loeschbar />}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
