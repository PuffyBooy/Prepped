import MitschriftKnoepfe from "@/app/mitschriften/MitschriftKnoepfe";
import { groesseText, mitschriftenLesen, type Mitschrift } from "@/lib/mitschriften";
import { adminPflicht } from "@/lib/session";
import { datumKurz } from "@/lib/zeit";

/** Admin: alle hochgeladenen Mitschriften herunterladen, als verarbeitet markieren, löschen. */
export default async function AdminMitschriftenSeite() {
  const ich = await adminPflicht();
  const alle = await mitschriftenLesen(ich.id);
  const neu = alle.filter((m) => m.status === "neu");
  const fertig = alle.filter((m) => m.status !== "neu");

  function Eintrag({ m }: { m: Mitschrift }) {
    return (
      <li className={`wunsch${m.status === "verarbeitet" ? " erledigt" : ""}`}>
        <div className="wunsch-kopf">
          <span className="abzeichen grau">{m.wofuer}</span>
          <span className="leise klein">
            von <b className="mono">{m.autor}</b> · {datumKurz(m.erstelltAm)} · {groesseText(m.groesse)}
          </span>
        </div>
        <p className="wunsch-text mono">{m.dateiname}</p>
        {m.notiz && <p className="wunsch-antwort">📝 {m.notiz}</p>}
        {m.status === "abgelehnt" && <span className="abzeichen grau">abgelehnt</span>}
        {m.antwort && <p className="wunsch-antwort">💬 {m.antwort}</p>}
        <MitschriftKnoepfe id={m.id} admin verarbeitet={m.status === "verarbeitet"} loeschbar />
      </li>
    );
  }

  return (
    <div className="stapel" style={{ gap: 20 }}>
      <section className="panel">
        <h2>Neue Mitschriften ({neu.length})</h2>
        <p className="leise klein">
          Alle Uploads von Schülern. Was an einen Kurs geht, prüft normalerweise die Lehrkraft unter Unterricht → Einreichungen (dort auch
          annehmen/ablehnen mit Nachricht). Die Klasse sieht die Dateien nicht.
        </p>
        {neu.length === 0 ? (
          <p className="leise">Nichts Neues.</p>
        ) : (
          <ul className="wunsch-liste">
            {neu.map((m) => (
              <Eintrag key={m.id} m={m} />
            ))}
          </ul>
        )}
      </section>
      {fertig.length > 0 && (
        <section className="panel">
          <h2>Erledigt ({fertig.length})</h2>
          <ul className="wunsch-liste">
            {fertig.map((m) => (
              <Eintrag key={m.id} m={m} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
