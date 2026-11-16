import { asc } from "drizzle-orm";
import EinladungAktionen from "./EinladungAktionen";
import EinladungFormular from "./EinladungFormular";
import KopierKnopf from "./KopierKnopf";
import { db } from "@/lib/db";
import { klasse } from "@/lib/db/schema";
import { EINLADUNG_ROLLEN, type EinladungRolle, einladungenLesen, einladungPfad, einladungStatus, STATUS_TEXT } from "@/lib/einladungen";
import { mailBereit, seitenUrl } from "@/lib/mail";
import { datumKurz, datumMitZeit } from "@/lib/zeit";

export default async function EinladungenSeite() {
  const [liste, klassen] = await Promise.all([einladungenLesen(), db.select({ id: klasse.id, name: klasse.name }).from(klasse).orderBy(asc(klasse.name))]);
  const [basis, mailAn] = await Promise.all([seitenUrl(), mailBereit()]);
  const jetzt = new Date();
  return (
    <div className="stapel">
      <section className="panel stapel" style={{ gap: 6 }}>
        <h2>Einladungslinks</h2>
        <p className="leise">
          Mit einem Einladungslink registriert sich jemand <b>ohne Klassen-Code</b> und bekommt gleich die richtige Rolle, zum Beispiel
          Lehrkraft. Gib eine Klasse an, landet die Person auch gleich dort. Wer schon einen Account hat, öffnet den Link eingeloggt und nimmt
          die Einladung damit an.
        </p>
      </section>

      <EinladungFormular klassen={klassen} mailAn={mailAn} />

      <section className="panel">
        <h2>Bisherige Einladungen ({liste.length})</h2>
        {liste.length === 0 ? (
          <p className="leise">Noch keine.</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>Für</th>
                  <th>Notiz</th>
                  <th>Status</th>
                  <th className="zahl">Genutzt</th>
                  <th>Gültig bis</th>
                  <th>Aktionen</th>
                </tr>
              </thead>
              <tbody>
                {liste.map(({ e, klasseName }) => {
                  const st = einladungStatus(e, jetzt);
                  return (
                    <tr key={e.id} style={st === "gueltig" ? undefined : { opacity: 0.6 }}>
                      <td>
                        <b>{EINLADUNG_ROLLEN[e.rolle as EinladungRolle] ?? e.rolle}</b>
                        {klasseName && <span className="leise klein"> · {klasseName}</span>}
                      </td>
                      <td className="klein">{e.notiz || <span className="leise">–</span>}</td>
                      <td>
                        <span className={`abzeichen ${st === "gueltig" ? "gruen" : "grau"}`}>{STATUS_TEXT[st]}</span>
                      </td>
                      <td className="zahl">
                        {e.nutzungen}/{e.maxNutzungen === 0 ? "∞" : e.maxNutzungen}
                      </td>
                      <td className="klein" title={datumMitZeit(e.gueltigBis)}>
                        {datumKurz(e.gueltigBis)}
                      </td>
                      <td>
                        <span className="reihe" style={{ gap: 6, flexWrap: "nowrap" }}>
                          {st === "gueltig" && <KopierKnopf text={basis + einladungPfad(e.token)} />}
                          <EinladungAktionen id={e.id} gueltig={st === "gueltig"} />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
