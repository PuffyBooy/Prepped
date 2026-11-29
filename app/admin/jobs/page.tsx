import type { Metadata } from "next";
import { JOB_ARTEN, istJobArt, jobUebersicht } from "@/lib/jobs";
import { GESAMT, jobEinstellungenLesen, MINUTEN, STANDARD_MINUTEN, standardGesamt, workerZustand } from "@/lib/job-einstellungen";
import { lesen } from "@/lib/einstellungen";
import { adminPflicht } from "@/lib/session";
import { datumMitZeit } from "@/lib/zeit";
import JobKnoepfe, { Aktualisieren } from "./JobKnoepfe";
import JobEinstellungenFormular from "./JobEinstellungenFormular";

export const metadata: Metadata = { title: "Hintergrund" };

const STATUS_TEXT: Record<string, string> = {
  wartet: "wartet",
  laeuft: "läuft",
  fertig: "fertig",
  fehler: "Fehler",
  abgebrochen: "abgebrochen",
};

function dauer(von: Date | null, bis: number) {
  if (!von) return "";
  const s = Math.max(0, Math.round((bis - von.getTime()) / 1000));
  if (s < 60) return `${s} s`;
  if (s < 3600) return `${Math.floor(s / 60)} min ${s % 60} s`;
  return `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`;
}

/** Admin → Einstellungen → Hintergrund: was im Hintergrund läuft, wartet oder gescheitert ist (lib/jobs.ts) */
export default async function JobsSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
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
      <h2>Hintergrund</h2>
      <p className="leise klein">
        Transkripte, PDF-Aufbereitung, KI-Seitenbau, Podcasts und Ähnliches laufen hier nacheinander im Hintergrund. Die
        Warteschlange steht in der Datenbank: Startet der Server neu, geht nichts verloren – laufende Arbeit startet danach
        wieder. Ist die KI oder ElevenLabs kurz überlastet, versucht Prepped es nach 1, 5 und 15 Minuten nochmal.
      </p>
      <p className={`meldung ${worker.still ? "fehler" : worker.rolle === "web" && worker.zuletzt ? "ok" : ""} klein`} id="worker-zustand">
        <b>Worker:</b> {worker.text}
        {worker.still && (
          <>
            {" "}
            Solange er nicht läuft, bleibt die Arbeit hier liegen. Auf dem Server: <code>docker compose logs --tail 50 worker</code>, neu starten mit{" "}
            <code>docker compose up -d worker</code>.
          </>
        )}
      </p>
      <Aktualisieren aktiv={aktiv} />

      <div className="tabelle-wrap">
        <table>
          <thead>
            <tr>
              <th>Art</th>
              <th>gleichzeitig</th>
              <th>wartet</th>
              <th>läuft</th>
              <th>fertig</th>
              <th>Fehler</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(JOB_ARTEN).map(([art, a]) => (
              <tr key={art}>
                <td>{a.name}</td>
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
      <p className="leise klein">Zahlen der letzten 30 Tage. Erledigtes wird nach 30 Tagen gelöscht, Gescheitertes nach 90.</p>

      <h3>Wie viel gleichzeitig, wie lange</h3>
      <JobEinstellungenFormular
        gesamt={einst.gesamt}
        gespeichert={gesamtGespeichert}
        vorgabe={standardGesamt()}
        grenzen={{ min: GESAMT.min, max: GESAMT.max, minutenMin: MINUTEN.min, minutenMax: MINUTEN.max }}
        arten={Object.entries(JOB_ARTEN).map(([id, a]) => ({ id, name: a.name, minuten: einst.minuten[id as keyof typeof STANDARD_MINUTEN], standard: STANDARD_MINUTEN[id as keyof typeof STANDARD_MINUTEN] }))}
      />

      <h3>Die letzten 100</h3>
      {liste.length === 0 ? (
        <p className="leise">Noch nichts im Hintergrund gelaufen.</p>
      ) : (
        <div className="tabelle-wrap">
          <table className="protokoll">
            <thead>
              <tr>
                <th>#</th>
                <th>Art</th>
                <th>Status</th>
                <th>Versuche</th>
                <th>Eingereiht</th>
                <th>Dauer</th>
                <th>Meldung</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {liste.map((j) => (
                <tr key={j.id} className={j.status === "fehler" ? "stufe-fehler" : undefined}>
                  <td className="klein mono">{j.id}</td>
                  <td>{istJobArt(j.art) ? JOB_ARTEN[j.art].name : j.art}</td>
                  <td>
                    <span className={`abzeichen ${j.status === "fertig" || j.status === "abgebrochen" ? "grau" : ""}`}>{STATUS_TEXT[j.status] ?? j.status}</span>
                    {j.status === "wartet" && j.faelligAm.getTime() > jetzt + 5000 && <div className="leise klein">ab {datumMitZeit(j.faelligAm)}</div>}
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
