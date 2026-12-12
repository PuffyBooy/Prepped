import MitschriftKnoepfe from "@/app/mitschriften/MitschriftKnoepfe";
import { groesseText, mitschriftenLesen, type Mitschrift } from "@/lib/mitschriften";
import { adminPflicht } from "@/lib/session";
import { datumKurz } from "@/lib/zeit";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

/** Admin: alle hochgeladenen Mitschriften herunterladen, als verarbeitet markieren, löschen. */
export default async function AdminMitschriftenSeite() {
  const ich = await adminPflicht();
  const t = TEXTE[await spracheAktuell()];
  const alle = await mitschriftenLesen(ich.id);
  const neu = alle.filter((m) => m.status === "neu");
  const fertig = alle.filter((m) => m.status !== "neu");

  function Eintrag({ m }: { m: Mitschrift }) {
    return (
      <li className={`wunsch${m.status === "verarbeitet" ? " erledigt" : ""}`}>
        <div className="wunsch-kopf">
          <span className="abzeichen grau">{m.wofuer === "Allgemein" ? t.allgemein : m.wofuer}</span>
          <span className="leise klein">
            {t.von} <b className="mono">{m.autor}</b> · {datumKurz(m.erstelltAm)} · {groesseText(m.groesse)}
          </span>
        </div>
        <p className="wunsch-text mono">{m.dateiname}</p>
        {m.notiz && <p className="wunsch-antwort">📝 {m.notiz}</p>}
        {m.status === "abgelehnt" && <span className="abzeichen grau">{t.abgelehnt}</span>}
        {m.antwort && <p className="wunsch-antwort">💬 {m.antwort}</p>}
        <MitschriftKnoepfe id={m.id} admin verarbeitet={m.status === "verarbeitet"} loeschbar />
      </li>
    );
  }

  return (
    <div className="stapel" style={{ gap: 20 }}>
      <section className="panel">
        <h2>{t.neu(neu.length)}</h2>
        <p className="leise klein">{t.hinweis}</p>
        {neu.length === 0 ? (
          <p className="leise">{t.nichtsNeues}</p>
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
          <h2>{t.erledigt(fertig.length)}</h2>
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
