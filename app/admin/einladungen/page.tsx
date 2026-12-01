import { asc, eq } from "drizzle-orm";
import EinladungAktionen from "./EinladungAktionen";
import { KlassenCodeFormular } from "../einstellungen/EinstellungenFormulare";
import { klassenCodeLesen } from "@/lib/einstellungen";
import { offeneRegistrierungLesen } from "@/lib/schulwahl";
import { OffeneRegistrierungFormular } from "../schulen/Formulare";
import EinladungFormular from "./EinladungFormular";
import KopierKnopf from "./KopierKnopf";
import { db } from "@/lib/db";
import { klasse } from "@/lib/db/schema";
import { EINLADUNG_ROLLEN, type EinladungRolle, zugangscodeAnzeige, einladungenLesen, einladungPfad, einladungStatus, STATUS_TEXT } from "@/lib/einladungen";
import { mailBereit, seitenUrl } from "@/lib/mail";
import { datumKurz, datumMitZeit } from "@/lib/zeit";
import { adminPflicht } from "@/lib/session";

export default async function EinladungenSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const [liste, klassen] = await Promise.all([einladungenLesen(), db.select({ id: klasse.id, name: klasse.name }).from(klasse).where(eq(klasse.art, "klasse")).orderBy(asc(klasse.name))]);
  const [basis, mailAn, code, offen] = await Promise.all([seitenUrl(), mailBereit(), klassenCodeLesen(), offeneRegistrierungLesen()]);
  const jetzt = new Date();
  return (
    <div className="stapel">
      <p className="leise">
        Drei Wege zu einem Account: eine <b>Einladung</b> (Link oder Code, bringt sofort Rolle und Klasse), der <b>Code einer Klasse</b> (unter
        „Klassen &amp; Kurse“) oder der <b>allgemeine Code</b> unten.
      </p>

      <EinladungFormular klassen={klassen} mailAn={mailAn} />

      <section className="panel" id="registrierung">
        <KlassenCodeFormular code={code ?? ""} />
      </section>

      <section className="panel">
        <OffeneRegistrierungFormular an={offen} />
      </section>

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
                  <th>Code</th>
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
                      <td className="mono" style={{ whiteSpace: "nowrap" }}>
                        {e.code ? (
                          <>
                            <b>{zugangscodeAnzeige(e.code)}</b> {st === "gueltig" && <KopierKnopf text={zugangscodeAnzeige(e.code)} beschriftung="kopieren" />}
                          </>
                        ) : (
                          <span className="leise">–</span>
                        )}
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
                          {st === "gueltig" && <KopierKnopf text={basis + einladungPfad(e.token)} beschriftung="Link kopieren" />}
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
