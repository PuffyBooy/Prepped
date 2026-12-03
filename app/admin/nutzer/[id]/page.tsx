import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import BetaAbzeichen from "@/components/BetaAbzeichen";
import KopierWert from "@/components/KopierWert";
import { kurzIdAnzeigen, kurzIdLesen } from "@/lib/kurz-id";
import { personenkarte, personZuKennung } from "@/lib/personenkarte";
import { SCHUL_ROLLEN, type SchulRolle } from "@/lib/schulen";
import { adminPflicht } from "@/lib/session";
import { datumKurz, datumMitZeit } from "@/lib/zeit";
import NutzerAktionen from "../NutzerAktionen";
import KontenZusammenfuehren from "./KontenZusammenfuehren";

export const metadata: Metadata = { title: "Person" };

const ROLLE: Record<string, string> = { mitglied: "Schüler:in", lehrkraft: "Lehrkraft", admin: "Admin" };
const GRUPPEN_ROLLE: Record<string, string> = { gruppen_admin: "Gruppen-Admin", schueler: "Mitglied", lehrkraft: "Lehrkraft" };

/**
 * Etappe 8: Personenkarte im Admin (/admin/nutzer/<kurz-id>): alle Kennungen mit Kopier-Knopf (P-ID, #Nummer,
 * Benutzername, Mail, interne ID), Anmeldewege und Passkeys, Schulen, Klassen/Gruppen, frühere Benutzernamen,
 * die üblichen Knöpfe – und „Doppel-Konto zusammenführen“. Andere Kennungen in der Adresse (#Nummer, interne ID)
 * leiten auf die Kurz-ID um.
 */
export default async function PersonSeite({ params }: { params: Promise<{ id: string }> }) {
  const ich = await adminPflicht();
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

  return (
    <div className="stapel" style={{ gap: 18 }} data-person={p.id}>
      <div className="stapel" style={{ gap: 4 }}>
        <p className="klein">
          <Link href="/admin/nutzer">← Alle Personen</Link>
        </p>
        <h2 style={{ margin: 0 }}>
          {p.name || p.benutzername} {p.tester && <BetaAbzeichen titel="Tester: sieht neue Funktionen zuerst" />}
        </h2>
        <p className="reihe klein" style={{ gap: 8 }}>
          <span className="abzeichen">{ROLLE[p.rolle] ?? p.rolle}</span>
          {p.gesperrt && <span className="abzeichen grau">gesperrt</span>}
          <span className="leise">
            registriert {datumKurz(p.registriert)} · letzter Login {datumMitZeit(p.letzterLogin)}
          </span>
          <Link href={`/admin/protokoll?person=${encodeURIComponent(p.id)}`}>Protokoll zu dieser Person →</Link>
        </p>
      </div>

      <div className="admin-spalten">
        <section className="panel stapel" style={{ gap: 8 }} id="kennungen">
          <h2>Kennungen</h2>
          <div className="tabelle-wrap">
            <table>
              <tbody>
                <tr>
                  <th>ID</th>
                  <td>
                    <KopierWert wert={pId} name="P-ID" />
                  </td>
                </tr>
                <tr>
                  <th>Nummer</th>
                  <td>
                    <KopierWert wert={`#${p.nummer}`} name="Nummer" />
                  </td>
                </tr>
                <tr>
                  <th>Benutzername</th>
                  <td>{p.benutzername ? <KopierWert wert={p.benutzername} anzeige={`@${p.benutzername}`} name="Benutzername" /> : <span className="leise">–</span>}</td>
                </tr>
                <tr>
                  <th>Mail</th>
                  <td>
                    {p.email ? (
                      <>
                        <KopierWert wert={p.email} name="Mail" /> {p.emailBestaetigt ? <span className="klein">✓ bestätigt</span> : <span className="leise klein">unbestätigt</span>}
                      </>
                    ) : (
                      <span className="leise">– noch keine –</span>
                    )}
                  </td>
                </tr>
                <tr>
                  <th>Anmeldewege</th>
                  <td data-feld="anmeldewege">
                    {p.anmeldewege.length ? p.anmeldewege.map((w) => w.text).join(", ") : <span className="leise">keine</span>}
                    {" · "}
                    {p.passkeys === 1 ? "1 Passkey" : `${p.passkeys} Passkeys`}
                    {p.zweiFaktor && " · Zwei-Faktor an"}
                  </td>
                </tr>
                <tr>
                  <th>Intern</th>
                  <td>
                    <KopierWert wert={p.id} name="interne ID" />
                  </td>
                </tr>
                {p.einlader && (
                  <tr>
                    <th>Eingeladen von</th>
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
          <h2>Schule</h2>
          {p.schulen.length === 0 ? (
            <p className="leise klein">Ohne Schule.</p>
          ) : (
            <ul className="stapel klein" style={{ gap: 4, margin: 0, paddingLeft: 16 }}>
              {p.schulen.map((s) => (
                <li key={s.id}>
                  <Link href={`/admin/schulen/${s.id}`}>{s.name}</Link>
                  {s.ort && <span className="leise">, {s.ort}</span>} <span className="mono leise">{kurzIdAnzeigen("S", s.kurzId)}</span>
                  {s.rolle && <span className="leise"> · {SCHUL_ROLLEN[s.rolle as SchulRolle] ?? s.rolle}</span>}
                  {s.rolle && !s.bestaetigt && <span className="leise"> · unbestätigt</span>}
                  {s.haupt && <span className="abzeichen grau"> Hauptschule</span>}
                </li>
              ))}
            </ul>
          )}
          <h2>Klassen &amp; Gruppen</h2>
          {p.gruppen.length === 0 ? (
            <p className="leise klein">In keiner Klasse oder Gruppe.</p>
          ) : (
            <ul className="stapel klein" style={{ gap: 4, margin: 0, paddingLeft: 16 }} data-feld="gruppen">
              {p.gruppen.map((g) => (
                <li key={g.id}>
                  <Link href={`/admin/klassen/${g.id}`}>{g.name}</Link> <span className="mono leise">{kurzIdAnzeigen("G", g.kurzId)}</span>
                  <span className="leise">
                    {" "}
                    · {g.art === "gruppe" ? "Gruppe" : "Klasse"}
                    {g.schuljahr ? ` ${g.schuljahr}` : ""} · {GRUPPEN_ROLLE[g.rolle] ?? g.rolle}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel stapel" style={{ gap: 8 }} id="verlauf">
        <h2>Frühere Benutzernamen</h2>
        {p.verlauf.length === 0 ? (
          <p className="leise klein">Noch nie umbenannt.</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Abgelegt am</th>
                  <th>Reserviert bis</th>
                </tr>
              </thead>
              <tbody>
                {p.verlauf.map((v, i) => (
                  <tr key={i}>
                    <td className="mono">@{v.name}</td>
                    <td className="klein">{datumKurz(v.am)}</td>
                    <td className="klein">{v.bis > new Date() ? datumKurz(v.bis) : <span className="leise">frei seit {datumKurz(v.bis)}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel stapel" style={{ gap: 8 }}>
        <h2>Aktionen</h2>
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
        <h2>Doppel-Konto zusammenführen</h2>
        <p className="leise klein">
          Hat diese Person aus Versehen ein zweites Konto? Such es hier über eine Kennung. Danach siehst du beide nebeneinander und entscheidest, welches
          bleibt.
        </p>
        <KontenZusammenfuehren hierId={p.id} />
      </section>
    </div>
  );
}
