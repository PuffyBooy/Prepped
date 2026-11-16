import Link from "next/link";
import EinstellungenFormulare from "./EinstellungenFormulare";
import { chatAufbewahrungLesen, klassenCodeLesen, STANDARD_TAGESLIMIT, tageslimitLesen } from "@/lib/einstellungen";
import RechtlichesFormular from "./RechtlichesFormular";
import { betreiberLesen, fehlendeAngaben, HOSTING_VORSCHLAG, kiAnbieterLesen } from "@/lib/rechtliches";
import { tutorEinstellungen } from "@/lib/tutor";

export default async function EinstellungenSeite() {
  const [code, limit, chatTage] = await Promise.all([klassenCodeLesen(), tageslimitLesen(), chatAufbewahrungLesen()]);
  const [fehlt, betreiber, ki] = await Promise.all([fehlendeAngaben(), betreiberLesen(), kiAnbieterLesen()]);
  return (
    <div className="stapel">
      {fehlt.length > 0 && (
        <section className="panel" style={{ borderColor: "var(--warn)" }}>
          <h2>Impressum und Datenschutzerklärung unvollständig</h2>
          <p>
            Es fehlen noch: <b>{fehlt.join(", ")}</b>. Bis dahin zeigen <Link href="/impressum">Impressum</Link> und{" "}
            <Link href="/datenschutz">Datenschutzerklärung</Link> einen Platzhalter. Trag die Angaben unten unter „Impressum &amp;
            Datenschutz“ ein.
          </p>
        </section>
      )}
      <RechtlichesFormular werte={betreiber} hostingVorschlag={HOSTING_VORSCHLAG} />
      <EinstellungenFormulare code={code ?? ""} limit={limit} standardLimit={STANDARD_TAGESLIMIT} chatTage={chatTage} />
      <section className="panel">
        <h2>KI-Tutor (aus der .env)</h2>
        <p className="leise klein">Diese Werte stehen in der Datei .env auf dem Server. Nach einer Änderung: deploy.sh ausführen.</p>
        <div className="tabelle-wrap">
          <table>
            <tbody>
              <tr>
                <th>API-Key</th>
                <td>{tutorEinstellungen.apiKeyVorhanden ? "eingetragen ✓" : "fehlt – der Tutor ist ausgeschaltet"}</td>
              </tr>
              <tr>
                <th>Anbieter</th>
                <td>{ki.name}</td>
              </tr>
              <tr>
                <th>Modell</th>
                <td className="mono">{tutorEinstellungen.modell}</td>
              </tr>
              <tr>
                <th>Max. Antwortlänge</th>
                <td className="mono">{tutorEinstellungen.maxTokens} Tokens</td>
              </tr>
              <tr>
                <th>Denk-Aufwand</th>
                <td className="mono">{tutorEinstellungen.effort}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
