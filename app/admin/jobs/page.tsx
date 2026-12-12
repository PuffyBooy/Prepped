import type { Metadata } from "next";
import { JOB_ARTEN, istJobArt, jobUebersicht } from "@/lib/jobs";
import { GESAMT, jobEinstellungenLesen, MINUTEN, STANDARD_MINUTEN, standardGesamt, workerZustand } from "@/lib/job-einstellungen";
import { lesen } from "@/lib/einstellungen";
import { adminPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { meldung } from "@/lib/texte/meldungen";
import { datumMitZeitIn } from "../system/datum";
import { TEXTE } from "./texte";
import JobKnoepfe, { Aktualisieren } from "./JobKnoepfe";
import JobEinstellungenFormular from "./JobEinstellungenFormular";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel };
}

function dauer(von: Date | null, bis: number) {
  if (!von) return "";
  const s = Math.max(0, Math.round((bis - von.getTime()) / 1000));
  if (s < 60) return `${s} s`;
  if (s < 3600) return `${Math.floor(s / 60)} min ${s % 60} s`;
  return `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`;
}

/** Admin → Server → Hintergrund: was im Hintergrund läuft, wartet oder gescheitert ist (lib/jobs.ts) */
export default async function JobsSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const STATUS_TEXT = t.status;
  const datumMitZeit = (d: Date) => datumMitZeitIn(d, sprache);
  const artName = (art: string, name: string) => t.arten?.[art as keyof typeof JOB_ARTEN] ?? name;
  const [{ zaehler, liste, jetzt }, worker, einst, roh] = await Promise.all([jobUebersicht(), workerZustand(), jobEinstellungenLesen(), lesen("job_konfig")]);
  const gesamtGespeichert = (() => {
    try {
      return typeof (JSON.parse(roh ?? "{}") as { gesamt?: unknown }).gesamt === "number";
    } catch {
      return false;
    }
  })();
  const anzahl = (art: string, status: string) => zaehler.find((z) => z.art === art && z.status === status)?.n ?? 0;
  const aktiv = liste.some((j) => j.status === "wartet" || j.status === "laeuft");

  return (
    <section className="panel">
      <h2>{t.titel}</h2>
      <p className="leise klein">{t.hilfe}</p>
      <p className={`meldung ${worker.still ? "fehler" : worker.rolle === "web" && worker.zuletzt ? "ok" : ""} klein`} id="worker-zustand">
        <b>{t.worker}</b> {meldung(worker.text, sprache)}
        {worker.still && (
          <>
            {" "}
            {t.still1} <code>docker compose logs --tail 50 worker</code>
            {t.still2}{" "}
            <code>docker compose up -d worker</code>.
          </>
        )}
      </p>
      <Aktualisieren aktiv={aktiv} />

      <div className="tabelle-wrap">
        <table>
          <thead>
            <tr>
              <th>{t.art}</th>
              <th>{t.gleichzeitig}</th>
              <th>{t.status.wartet}</th>
              <th>{t.status.laeuft}</th>
              <th>{t.status.fertig}</th>
              <th>{t.fehlerSpalte}</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(JOB_ARTEN).map(([art, a]) => (
              <tr key={art}>
                <td>{artName(art, a.name)}</td>
                <td className="mono">{a.gleichzeitig}</td>
                <td className="mono">{anzahl(art, "wartet") || ""}</td>
                <td className="mono">{anzahl(art, "laeuft") || ""}</td>
                <td className="mono leise">{anzahl(art, "fertig") || ""}</td>
                <td className="mono">{anzahl(art, "fehler") ? <span className="abzeichen">{anzahl(art, "fehler")}</span> : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="leise klein">{t.letzte30}</p>

      <h3>{t.wieViel}</h3>
      <JobEinstellungenFormular
        gesamt={einst.gesamt}
        gespeichert={gesamtGespeichert}
        vorgabe={standardGesamt()}
        grenzen={{ min: GESAMT.min, max: GESAMT.max, minutenMin: MINUTEN.min, minutenMax: MINUTEN.max }}
        arten={Object.entries(JOB_ARTEN).map(([id, a]) => ({ id, name: artName(id, a.name), minuten: einst.minuten[id as keyof typeof STANDARD_MINUTEN], standard: STANDARD_MINUTEN[id as keyof typeof STANDARD_MINUTEN] }))}
      />

      <h3>{t.letzten100}</h3>
      {liste.length === 0 ? (
        <p className="leise">{t.nochNichts}</p>
      ) : (
        <div className="tabelle-wrap">
          <table className="protokoll">
            <thead>
              <tr>
                <th>#</th>
                <th>{t.art}</th>
                <th>{t.statusSpalte}</th>
                <th>{t.versuche}</th>
                <th>{t.eingereiht}</th>
                <th>{t.dauer}</th>
                <th>{t.meldung}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {liste.map((j) => (
                <tr key={j.id} className={j.status === "fehler" ? "stufe-fehler" : undefined}>
                  <td className="klein mono">{j.id}</td>
                  <td>{istJobArt(j.art) ? artName(j.art, JOB_ARTEN[j.art].name) : j.art}</td>
                  <td>
                    <span className={`abzeichen ${j.status === "fertig" || j.status === "abgebrochen" ? "grau" : ""}`}>{STATUS_TEXT[j.status] ?? j.status}</span>
                    {j.status === "wartet" && j.faelligAm.getTime() > jetzt + 5000 && <div className="leise klein">{t.ab(datumMitZeit(j.faelligAm))}</div>}
                  </td>
                  <td className="klein mono">
                    {j.versuche}/{j.maxVersuche}
                  </td>
                  <td className="klein mono" style={{ whiteSpace: "nowrap" }}>
                    {datumMitZeit(j.erstelltAm)}
                  </td>
                  <td className="klein mono" style={{ whiteSpace: "nowrap" }}>
                    {j.status === "laeuft" || j.fertigAm ? dauer(j.gestartetAm, j.status === "laeuft" || !j.fertigAm ? jetzt : j.fertigAm.getTime()) : ""}
                  </td>
                  <td className="klein">{j.fehler}</td>
                  <td>
                    <JobKnoepfe id={j.id} status={j.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
