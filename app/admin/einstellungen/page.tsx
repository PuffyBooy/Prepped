import EinstellungenFormulare from "./EinstellungenFormulare";
import { klassenCodeLesen, STANDARD_TAGESLIMIT, tageslimitLesen } from "@/lib/einstellungen";
import { tutorEinstellungen } from "@/lib/tutor";

export default async function EinstellungenSeite() {
  const [code, limit] = await Promise.all([klassenCodeLesen(), tageslimitLesen()]);
  return (
    <div className="stapel">
      <EinstellungenFormulare code={code ?? ""} limit={limit} standardLimit={STANDARD_TAGESLIMIT} />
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
