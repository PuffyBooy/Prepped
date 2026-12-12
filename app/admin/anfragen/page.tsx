import AnfrageVerwalten from "./AnfrageVerwalten";
import SchuleZuAnfrage from "./SchuleZuAnfrage";
import { ANFRAGE_AUFBEWAHRUNG_MONATE, anfragenLesen } from "@/lib/anfragen";
import { adminPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { datumMitZeitIn } from "../texte";
import { TEXTE } from "./texte";

/** Admin: Anfragen von Schulen (Formular auf der öffentlichen Startseite). */
export default async function AdminAnfragenSeite() {
  await adminPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const alle = await anfragenLesen();
  const offen = alle.filter((a) => a.status !== "erledigt").length;
  return (
    <section className="stapel">
      <div className="panel">
        <h2>{t.titel(alle.length)}</h2>
        <p className="leise klein">{t.erklaerung(offen, ANFRAGE_AUFBEWAHRUNG_MONATE)}</p>
      </div>
      {alle.length === 0 && <p className="panel leise">{t.keine}</p>}
      <ul className="wunsch-liste">
        {alle.map((a) => (
          <li key={a.id} className={`wunsch${a.status === "erledigt" ? " erledigt" : ""}`}>
            <div className="wunsch-kopf">
              <span className={`abzeichen${a.status === "neu" ? "" : " grau"}`}>{t.status[a.status] ?? a.status}</span>
              <b>{a.schule}</b>
              {a.ort && <span className="leise">{a.ort}</span>}
              <span className="leise klein">· {datumMitZeitIn(a.erstelltAm, sprache)}</span>
            </div>
            <p className="klein">
              {a.name} ({a.rolle}) · <span className="mono" style={{ userSelect: "all" }}>{a.email}</span>
            </p>
            {a.nachricht && <p className="wunsch-text">{a.nachricht}</p>}
            <AnfrageVerwalten id={a.id} status={a.status} />
            {a.status !== "erledigt" && <SchuleZuAnfrage id={a.id} schule={a.schule} ort={a.ort} />}
          </li>
        ))}
      </ul>
    </section>
  );
}
