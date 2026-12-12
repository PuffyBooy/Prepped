import Link from "next/link";
import { adminPflicht } from "@/lib/session";
import { wuenscheLesen, type Wunsch } from "@/lib/wuensche";
import { datumKurz } from "@/lib/zeit";
import { spracheAktuell } from "@/lib/sprache-server";
import WunschVerwalten from "./WunschVerwalten";
import { TEXTE } from "./texte";

/** Admin: alle Stoff-Wünsche mit Namen, sortiert nach Stimmen. */
export default async function AdminWuenscheSeite() {
  const ich = await adminPflicht();
  const t = TEXTE[await spracheAktuell()];
  const wofuer = (w: string) => (w === "Allgemein" ? t.allgemein : w);
  const alle = await wuenscheLesen(ich.id, { mitAutor: true });
  const offen = alle.filter((w) => w.status === "offen");
  const erledigt = alle.filter((w) => w.status === "erledigt");

  function Eintrag({ w }: { w: Wunsch }) {
    return (
      <li className={`wunsch${w.status === "erledigt" ? " erledigt" : ""}`}>
        <div className="wunsch-kopf">
          <span className="abzeichen" title={t.stimmenTitel}>
            👍 {w.stimmen}
          </span>
          {w.link ? (
            <Link href={w.link} className="abzeichen grau" style={{ textDecoration: "none" }}>
              {wofuer(w.wofuer)}
            </Link>
          ) : (
            <span className="abzeichen grau">{wofuer(w.wofuer)}</span>
          )}
          <span className="leise klein">
            {t.von} <b className="mono">{w.autor}</b> · {datumKurz(w.erstelltAm)}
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
        <h2>{t.offen(offen.length)}</h2>
        <p className="leise klein">{t.hinweis}</p>
        {offen.length === 0 ? (
          <p className="leise">{t.keineOffenen}</p>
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
          <h2>{t.erledigtTitel(erledigt.length)}</h2>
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
