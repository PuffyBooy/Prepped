import Link from "next/link";
import { ChatFristFormular, TageslimitFormular } from "../einstellungen/EinstellungenFormulare";
import KiFormular from "../einstellungen/KiFormular";
import StimmeFormular from "./StimmeFormular";
import { AUSDRUCK, STIMM_MODELLE, stimmEinstellungenLesen } from "@/lib/stimme";
import { chatAufbewahrungLesen, STANDARD_TAGESLIMIT, tageslimitLesen } from "@/lib/einstellungen";
import { kiAnbieterLesen } from "@/lib/rechtliches";
import { KI_MODELLE, tutorEinstellungenLesen } from "@/lib/tutor";
import { adminPflicht } from "@/lib/session";
import { transkriptKostenMonat } from "@/lib/transkript";
import { dollar } from "@/lib/ki-bau";
import { kiPruefungLesen } from "@/lib/ki-pruefung";
import { datumMitZeit } from "@/lib/zeit";
import Prueflauf from "./Prueflauf";
import Bedeutung from "./Bedeutung";
import { bedeutungStandLesen } from "@/lib/bedeutung";

export const metadata = { title: "KI" };

/** Admin → System → KI: Schlüssel, Modelle, Budgets, Grenzen pro Tag */
export default async function KiSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const [limit, chatTage, ki, werte, stimme, transkript, pruefung, bedeutung] = await Promise.all([
    tageslimitLesen(),
    chatAufbewahrungLesen(),
    kiAnbieterLesen(),
    tutorEinstellungenLesen(),
    stimmEinstellungenLesen(),
    transkriptKostenMonat(),
    kiPruefungLesen(),
    bedeutungStandLesen(),
  ]);
  return (
    <div className="stapel">
      <p className={`status-punkt ${werte.apiKeyVorhanden ? "ok" : "fehlt"}`}>
        <span aria-hidden>{werte.apiKeyVorhanden ? "✓" : "!"}</span> {werte.apiKeyVorhanden ? "KI ist an" : "KI ist aus: es fehlt der API-Key"}
      </p>
      <section className="panel stapel">
        <KiFormular werte={werte} modelle={KI_MODELLE.map((m) => ({ ...m }))} elevenKey={stimme.keyVorhanden} />
        <p className="leise klein">Verarbeitung: {ki.name}.</p>
      </section>
      <section className="panel stapel" id="bedeutung">
        <h2>Suche nach Bedeutung</h2>
        <p className="leise klein">
          Die Suche findet Lernstoff dann auch nach dem Sinn, nicht nur nach gleichen Wörtern („Wie steil ist eine Gerade?“ findet die Seite über die
          Steigung). Gerechnet wird am eigenen Server mit einem kleinen Sprachmodell – es geht kein Text an einen fremden Dienst. Beim ersten Einschalten
          lädt der Server das Modell einmal (ca. 130 MB). Gerechnet wird in einem eigenen Prozess: beim Aufbauen bis zu ca. 700 MB Arbeitsspeicher,
          danach weniger, und nach 10 Minuten ohne Suche wieder ganz frei. Empfohlen ab 2 GB Arbeitsspeicher am Server. Geänderte Lernseiten werden
          jede Stunde nachgerechnet.
        </p>
        <p className="klein" id="bedeutung-stand">
          {bedeutung.an ? <b>Eingeschaltet.</b> : <b>Ausgeschaltet.</b>}{" "}
          {bedeutung.zeit ? `${bedeutung.abschnitte ?? 0} Abschnitte, zuletzt aktualisiert ${datumMitZeit(bedeutung.zeit)}.` : bedeutung.an ? "Wird aufgebaut …" : ""}
        </p>
        {bedeutung.fehler && <p className="meldung fehler klein">Letzter Aufbau fehlgeschlagen: {bedeutung.fehler}</p>}
        <Bedeutung an={bedeutung.an} />
      </section>
      <section className="panel stapel" id="prueflauf">
        <h2>Prüflauf</h2>
        <p className="leise klein">
          Schickt zwei kleine, feste Probe-Aufträge an die eingestellten Modelle (Tutor und Seitenbau) und prüft die Antworten. Gut nach einem
          Modellwechsel oder Update. Kostet ein paar Cent.
        </p>
        {pruefung && (
          <div className="tabelle-wrap">
            <table>
              <caption className="leise klein" style={{ textAlign: "left" }}>
                Letzter Lauf {datumMitZeit(pruefung.zeit)}
              </caption>
              <thead>
                <tr>
                  <th>Prüfung</th>
                  <th>Modell</th>
                  <th>Ergebnis</th>
                  <th>Dauer</th>
                  <th>Kosten</th>
                </tr>
              </thead>
              <tbody>
                {pruefung.faelle.map((f) => (
                  <tr key={f.name}>
                    <td>
                      {f.ok ? "✓" : "✗"} {f.name}
                    </td>
                    <td className="mono klein">{f.modell}</td>
                    <td className="klein">{f.text}</td>
                    <td className="mono">{(f.ms / 1000).toFixed(1).replace(".", ",")} s</td>
                    <td className="mono">{dollar(f.kostenMikro)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Prueflauf bereit={werte.apiKeyVorhanden} />
      </section>
      <section className="panel stapel" id="podcasts">
        <StimmeFormular werte={stimme} modelle={STIMM_MODELLE.map((m) => ({ id: m.id, name: m.name }))} ausdruecke={Object.entries(AUSDRUCK).map(([id, x]) => ({ id, name: x.name }))} />
      </section>
      <section className="panel stapel">
        <TageslimitFormular limit={limit} standardLimit={STANDARD_TAGESLIMIT} />
        <ChatFristFormular chatTage={chatTage} />
      </section>
      <section className="panel stapel" id="transkription" aria-label="Transkription">
        <h2>Videos transkribieren</h2>
        <p style={{ margin: 0 }}>
          Diesen Monat: <b>{dollar(transkript.kosten)}</b> für {transkript.videos} {transkript.videos === 1 ? "Video" : "Videos"} ({transkript.minuten} Minuten Ton). Läuft über
          ElevenLabs mit dem Key oben.
        </p>
        <p className="klein" style={{ margin: 0 }}>
          <Link href="/admin/material">Ein/aus, Sprache und Video-Grenze: Medien → Einstellungen →</Link>
        </p>
      </section>
      <p className="klein">
        <Link href="/admin/system#ki-kosten">Was die KI bisher gekostet hat →</Link>
      </p>
    </div>
  );
}
