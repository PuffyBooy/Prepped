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
import { zugangscodeAnzeige, einladungenLesen, einladungPfad, einladungStatus } from "@/lib/einladungen";
import { mailBereit, seitenUrl } from "@/lib/mail";
import { spracheAktuell } from "@/lib/sprache-server";
import { datumKurzIn, datumMitZeitIn } from "../texte";
import { TEXTE } from "./texte";
import { adminPflicht } from "@/lib/session";

export default async function EinladungenSeite() {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const [liste, klassen] = await Promise.all([einladungenLesen(), db.select({ id: klasse.id, name: klasse.name }).from(klasse).where(eq(klasse.art, "klasse")).orderBy(asc(klasse.name))]);
  const [basis, mailAn, code, offen] = await Promise.all([seitenUrl(), mailBereit(), klassenCodeLesen(), offeneRegistrierungLesen()]);
  const jetzt = new Date();
  return (
    <div className="stapel">
      <p className="leise">
        {t.wege1}
        <b>{t.einladung}</b>
        {t.wege2}
        <b>{t.klassenCode}</b>
        {t.wege3}
        <b>{t.allgemein}</b>
        {t.wege4}
      </p>

      <EinladungFormular klassen={klassen} mailAn={mailAn} />

      <section className="panel" id="registrierung">
        <KlassenCodeFormular code={code ?? ""} />
      </section>

      <section className="panel">
        <OffeneRegistrierungFormular an={offen} />
      </section>

      <section className="panel">
        <h2>{t.bisher(liste.length)}</h2>
        {liste.length === 0 ? (
          <p className="leise">{t.nochKeine}</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t.spalte.fuer}</th>
                  <th>{t.spalte.code}</th>
                  <th>{t.spalte.notiz}</th>
                  <th>{t.spalte.status}</th>
                  <th className="zahl">{t.spalte.genutzt}</th>
                  <th>{t.spalte.bis}</th>
                  <th>{t.spalte.aktionen}</th>
                </tr>
              </thead>
              <tbody>
                {liste.map(({ e, klasseName }) => {
                  const st = einladungStatus(e, jetzt);
                  return (
                    <tr key={e.id} style={st === "gueltig" ? undefined : { opacity: 0.6 }}>
                      <td>
                        <b>{t.rolleListe[e.rolle] ?? e.rolle}</b>
                        {klasseName && <span className="leise klein"> · {klasseName}</span>}
                      </td>
                      <td className="mono" style={{ whiteSpace: "nowrap" }}>
                        {e.code ? (
                          <>
                            <b>{zugangscodeAnzeige(e.code)}</b> {st === "gueltig" && <KopierKnopf text={zugangscodeAnzeige(e.code)} beschriftung={t.kopieren} />}
                          </>
                        ) : (
                          <span className="leise">–</span>
                        )}
                      </td>
                      <td className="klein">{e.notiz || <span className="leise">–</span>}</td>
                      <td>
                        <span className={`abzeichen ${st === "gueltig" ? "gruen" : "grau"}`}>{t.status[st]}</span>
                      </td>
                      <td className="zahl">
                        {e.nutzungen}/{e.maxNutzungen === 0 ? "∞" : e.maxNutzungen}
                      </td>
                      <td className="klein" title={datumMitZeitIn(e.gueltigBis, sprache)}>
                        {datumKurzIn(e.gueltigBis, sprache)}
                      </td>
                      <td>
                        <span className="reihe" style={{ gap: 6, flexWrap: "nowrap" }}>
                          {st === "gueltig" && <KopierKnopf text={basis + einladungPfad(e.token)} beschriftung={t.linkKopieren} />}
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
