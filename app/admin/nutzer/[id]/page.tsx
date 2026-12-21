import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import KopierWert from "@/components/KopierWert";
import { kurzIdAnzeigen, kurzIdLesen } from "@/lib/kurz-id";
import { personenkarte, personZuKennung } from "@/lib/personenkarte";
import { SCHUL_ROLLEN, type SchulRolle } from "@/lib/schulen";
import { spracheAktuell } from "@/lib/sprache-server";
import { adminPflicht } from "@/lib/session";
import { einsichtAktiv } from "@/lib/hq/einsicht";
import { datumKurzIn, datumMitZeitIn } from "../../texte";
import { TEXTE } from "../texte";
import NutzerAktionen from "../NutzerAktionen";
import KontenZusammenfuehren from "./KontenZusammenfuehren";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel };
}

/**
 * Etappe 8: Personenkarte im Admin (/admin/nutzer/<kurz-id>): alle Kennungen mit Kopier-Knopf (P-ID, #Nummer,
 * Benutzername, Mail, interne ID), Anmeldewege und Passkeys, Schulen, Klassen/Gruppen, frühere Benutzernamen,
 * die üblichen Knöpfe – und „Doppel-Konto zusammenführen“. Andere Kennungen in der Adresse (#Nummer, interne ID)
 * leiten auf die Kurz-ID um.
 */
export default async function PersonSeite({ params }: { params: Promise<{ id: string }> }) {
  const ich = await adminPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const datumKurz = (d: Date | string | null | undefined) => datumKurzIn(d, sprache);
  const ROLLE = t.rolle;
  const GRUPPEN_ROLLE = t.gruppenRolle;
  let roh = (await params).id;
  try {
    roh = decodeURIComponent(roh);
  } catch {
    notFound();
  }
  const kurz = kurzIdLesen(roh);
  const id = await personZuKennung(kurz && (!kurz.art || kurz.art === "P") ? `P-${kurz.id}` : roh);
  const p = id ? await personenkarte(id) : null;
  if (!p) notFound();
  if (roh !== p.kurzId.toLowerCase()) redirect(`/admin/nutzer/${p.kurzId.toLowerCase()}`);
  const pId = kurzIdAnzeigen("P", p.kurzId);
  const einsicht = await einsichtAktiv(p.id);

  return (
    <div className="stapel" style={{ gap: 18 }} data-person={p.id}>
      <div className="stapel" style={{ gap: 4 }}>
        <p className="klein">
          <Link href="/admin/nutzer">{t.allePersonen}</Link>
        </p>
        <h2 style={{ margin: 0 }}>
          {p.name || p.benutzername} {p.tester && <BetaAbzeichen titel={t.tester} />}
        </h2>
        <p className="reihe klein" style={{ gap: 8 }}>
          <span className="abzeichen">{ROLLE[p.rolle] ?? p.rolle}</span>
          {p.gesperrt && <span className="abzeichen grau">{t.gesperrt}</span>}
          <span className="leise">
            {t.registriert(datumKurz(p.registriert), datumMitZeitIn(p.letzterLogin, sprache))}
          </span>
          <Link href={`/admin/protokoll?person=${encodeURIComponent(p.id)}`}>{t.protokollLink}</Link>
        </p>
      </div>

      {einsicht && (
        <p className="meldung klein" role="status" data-test="notfall-einsicht">
          {t.notfallEinsicht(datumMitZeitIn(einsicht.bis, sprache), einsicht.grund)}
        </p>
      )}

      <div className="admin-spalten">
        <section className="panel stapel" style={{ gap: 8 }} id="kennungen">
          <h2>{t.kennungen}</h2>
          <div className="tabelle-wrap">
            <table>
              <tbody>
                <tr>
                  <th>{t.id}</th>
                  <td>
                    <KopierWert wert={pId} name="P-ID" />
                  </td>
                </tr>
                <tr>
                  <th>{t.nummer}</th>
                  <td>
                    <KopierWert wert={`#${p.nummer}`} name={t.nummer} />
                  </td>
                </tr>
                <tr>
                  <th>{t.benutzername}</th>
                  <td>{p.benutzername ? <KopierWert wert={p.benutzername} anzeige={`@${p.benutzername}`} name={t.benutzername} /> : <span className="leise">–</span>}</td>
                </tr>
                <tr>
                  <th>{t.mail}</th>
                  <td>
                    {p.email ? (
                      <>
                        <KopierWert wert={p.email} name={t.mail} /> {p.emailBestaetigt ? <span className="klein">{t.bestaetigtHaken}</span> : <span className="leise klein">{t.unbestaetigt}</span>}
                      </>
                    ) : (
                      <span className="leise">{t.nochKeine}</span>
                    )}
                  </td>
                </tr>
                <tr>
                  <th>{t.anmeldewege}</th>
                  <td data-feld="anmeldewege">
                    {p.anmeldewege.length ? p.anmeldewege.map((w) => t.anmeldeweg[w.text] ?? w.text).join(", ") : <span className="leise">{t.keine}</span>}
                    {" · "}
                    {t.passkeyAnzahl(p.passkeys)}
                    {p.zweiFaktor && t.zweiFaktorAn}
                  </td>
                </tr>
                <tr>
                  <th>{t.intern}</th>
                  <td>
                    <KopierWert wert={p.id} name={t.internId} />
                  </td>
                </tr>
                {p.einlader && (
                  <tr>
                    <th>{t.eingeladenVon}</th>
                    <td>
                      <Link href={`/admin/nutzer/${p.einlader.kurzId.toLowerCase()}`}>
                        @{p.einlader.benutzername} · #{p.einlader.nummer}
                      </Link>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel stapel" style={{ gap: 8 }} id="schulen">
          <h2>{t.schule}</h2>
          {p.schulen.length === 0 ? (
            <p className="leise klein">{t.ohneSchule}</p>
          ) : (
            <ul className="stapel klein" style={{ gap: 4, margin: 0, paddingLeft: 16 }}>
              {p.schulen.map((s) => (
                <li key={s.id}>
                  <Link href={`/admin/schulen/${s.id}`}>{s.name}</Link>
                  {s.ort && <span className="leise">, {s.ort}</span>} <span className="mono leise kurz-id">{kurzIdAnzeigen("S", s.kurzId)}</span>
                  {s.rolle && <span className="leise"> · {sprache === "de" ? (SCHUL_ROLLEN[s.rolle as SchulRolle] ?? s.rolle) : (t.schulRolle[s.rolle] ?? s.rolle)}</span>}
                  {s.rolle && !s.bestaetigt && <span className="leise"> · {t.unbestaetigt}</span>}
                  {s.haupt && <span className="abzeichen grau">{t.hauptschule}</span>}
                </li>
              ))}
            </ul>
          )}
          <h2>{t.klassenGruppen}</h2>
          {p.gruppen.length === 0 ? (
            <p className="leise klein">{t.keineGruppe}</p>
          ) : (
            <ul className="stapel klein" style={{ gap: 4, margin: 0, paddingLeft: 16 }} data-feld="gruppen">
              {p.gruppen.map((g) => (
                <li key={g.id}>
                  <Link href={`/admin/klassen/${g.id}`}>{g.name}</Link> <span className="mono leise kurz-id">{kurzIdAnzeigen("G", g.kurzId)}</span>
                  <span className="leise">
                    {" "}
                    · {g.art === "gruppe" ? t.gruppe : t.klasse}
                    {g.schuljahr ? ` ${g.schuljahr}` : ""} · {GRUPPEN_ROLLE[g.rolle] ?? g.rolle}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel stapel" style={{ gap: 8 }} id="verlauf">
        <h2>{t.frueher}</h2>
        {p.verlauf.length === 0 ? (
          <p className="leise klein">{t.nieUmbenannt}</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t.name}</th>
                  <th>{t.abgelegt}</th>
                  <th>{t.reserviert}</th>
                </tr>
              </thead>
              <tbody>
                {p.verlauf.map((v, i) => (
                  <tr key={i}>
                    <td className="mono">@{v.name}</td>
                    <td className="klein">{datumKurz(v.am)}</td>
                    <td className="klein">{v.bis > new Date() ? datumKurz(v.bis) : <span className="leise">{t.freiSeit(datumKurz(v.bis))}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel stapel" style={{ gap: 8 }}>
        <h2>{t.aktionen}</h2>
        <NutzerAktionen
          userId={p.id}
          name={p.benutzername}
          gesperrt={p.gesperrt}
          istIch={p.id === ich.id}
          hatEmail={Boolean(p.email)}
          istAdmin={p.rolle === "admin"}
          bestaetigt={Boolean(p.emailBestaetigt)}
          zweiFaktor={p.zweiFaktor}
          passkeys={p.passkeys}
          tester={p.tester}
          protokoll={`/admin/protokoll?person=${encodeURIComponent(p.id)}`}
        />
      </section>

      <section className="panel stapel" style={{ gap: 8 }} id="zusammenfuehren">
        <h2>{t.zusammenTitel}</h2>
        <p className="leise klein">{t.zusammenText}</p>
        <KontenZusammenfuehren hierId={p.id} />
      </section>
    </div>
  );
}
