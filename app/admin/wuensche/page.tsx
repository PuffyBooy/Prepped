import Link from "next/link";
import { adminPflicht } from "@/lib/session";
import { wuenscheLesen, type Wunsch } from "@/lib/wuensche";
import { datumKurz } from "@/lib/zeit";
import WunschVerwalten from "./WunschVerwalten";

/** Admin: alle Stoff-Wünsche mit Namen, sortiert nach Stimmen. */
export default async function AdminWuenscheSeite() {
  const ich = await adminPflicht();
  const alle = await wuenscheLesen(ich.id, { mitAutor: true });
  const offen = alle.filter((w) => w.status === "offen");
  const erledigt = alle.filter((w) => w.status === "erledigt");

  function Eintrag({ w }: { w: Wunsch }) {
    return (
      <li className={`wunsch${w.status === "erledigt" ? " erledigt" : ""}`}>
        <div className="wunsch-kopf">
          <span className="abzeichen" title="Stimmen (inkl. der Person, die es gewünscht hat)">
            👍 {w.stimmen}
          </span>
          {w.link ? (
            <Link href={w.link} className="abzeichen grau" style={{ textDecoration: "none" }}>
              {w.wofuer}
            </Link>
          ) : (
            <span className="abzeichen grau">{w.wofuer}</span>
          )}
          <span className="leise klein">
            von <b className="mono">{w.autor}</b> · {datumKurz(w.erstelltAm)}
          </span>
        </div>
        <p className="wunsch-text">{w.text}</p>
        {w.antwort && <p className="wunsch-antwort">💬 {w.antwort}</p>}
        <WunschVerwalten id={w.id} erledigt={w.status === "erledigt"} />
      </li>
    );
  }

  return (
    <div className="stapel" style={{ gap: 20 }}>
      <section className="panel">
        <h2>Offene Wünsche ({offen.length})</h2>
        <p className="leise klein">
          Die meistgewünschten stehen oben. „Erledigt“ zeigt den Wunsch (mit deiner Antwort) bei allen unter „Erledigt“ an.
          Die Klasse sieht nicht, wer etwas gewünscht hat, nur du.
        </p>
        {offen.length === 0 ? (
          <p className="leise">Keine offenen Wünsche.</p>
        ) : (
          <ul className="wunsch-liste">
            {offen.map((w) => (
              <Eintrag key={w.id} w={w} />
            ))}
          </ul>
        )}
      </section>
      {erledigt.length > 0 && (
        <section className="panel">
          <h2>Erledigt ({erledigt.length})</h2>
          <ul className="wunsch-liste">
            {erledigt.map((w) => (
              <Eintrag key={w.id} w={w} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
