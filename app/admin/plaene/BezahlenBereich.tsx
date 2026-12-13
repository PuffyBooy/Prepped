import Link from "next/link";
import Ikon from "@/components/Ikon";
import { STUFE_TEXT, type SchalterStufe } from "@/lib/schalter";
import { spracheAktuell } from "@/lib/sprache-server";
import { adminBezahlUebersicht } from "@/lib/zahlung-dienst";
import type { AdminBezahlUebersicht } from "@/lib/zahlung-vertrag";
import { datumKurzIn, datumMitZeitIn } from "../system/datum";
import { TEXTE } from "./texte";

/**
 * Admin → Pläne: Abschnitt „Bezahlen (Stripe)“ (Schalter „bezahlen“, lib/zahlung-dienst.ts). Nur zum Ansehen: Stufe
 * des Schalters, was eingerichtet ist, Abos und die letzten Webhook-Ereignisse. Anleitung: docs/bezahlen.md.
 */
export default async function BezahlenBereich() {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache].bezahlen;
  let u: AdminBezahlUebersicht | null = null;
  try {
    u = await adminBezahlUebersicht();
  } catch {
    u = null;
  }
  const stufe = u ? (STUFE_TEXT[u.schalterStufe as SchalterStufe] ?? u.schalterStufe) : null;
  const punkte: [string, boolean][] = u
    ? [
        [t.schluessel, u.schluessel],
        [t.webhook, u.webhookGeheimnis],
        [t.preis, u.preisId],
        [t.managed, u.managedPayments],
      ]
    : [];

  return (
    <section className="panel stapel" id="bezahlen" data-bezahlen={u ? "da" : "fehlt"}>
      <h2>
        {t.titel}{" "}
        {u?.schluessel && <span className={`abzeichen ${u.testmodus ? "warn" : "gruen"}`} data-modus={u.testmodus ? "test" : "live"}>{u.testmodus ? t.testmodus : t.live}</span>}
      </h2>
      <p className="leise klein">{t.hilfe}</p>
      {!u ? (
        <p className="leise klein" id="bezahlen-fehlt">
          {t.fehler}{" "}
          <Link href="/admin/tester#schalter">{t.schalter}</Link>
        </p>
      ) : (
        <>
          <p className="klein" id="bezahlen-schalter" data-stufe={u.schalterStufe}>
            <b>{t.schalter}</b> · {t.stufe(stufe ?? "")} · <Link href="/admin/tester#schalter">{t.zumSchalter}</Link>
          </p>
          <ul className="stapel klein" style={{ gap: 6, listStyle: "none", margin: 0, padding: 0 }} id="bezahlen-einrichtung">
            {punkte.map(([name, ok]) => (
              <li key={name} className="reihe" style={{ gap: 8 }} data-ok={ok ? "ja" : "nein"}>
                <span style={{ color: ok ? "var(--good)" : "var(--warn)", display: "inline-flex" }} aria-hidden="true">
                  <Ikon name={ok ? "haken" : "warnung"} groesse={16} strich={2.6} />
                </span>
                <span>
                  {name}: <b>{ok ? t.ja : t.nein}</b>
                </span>
              </li>
            ))}
          </ul>

          <h3>{t.abos}</h3>
          {u.abos.length === 0 ? (
            <p className="leise klein">{t.keineAbos}</p>
          ) : (
            <div className="tabelle-wrap">
              <table id="bezahlen-abos">
                <thead>
                  <tr>
                    <th>{t.benutzer}</th>
                    <th>{t.plan}</th>
                    <th>{t.status}</th>
                    <th>{t.zahler}</th>
                    <th>{t.bis}</th>
                    <th>{t.seit}</th>
                  </tr>
                </thead>
                <tbody>
                  {u.abos.map((a, i) => (
                    <tr key={`${a.benutzername}-${i}`} data-abo={a.status}>
                      <td className="mono">{a.benutzername}</td>
                      <td>{a.plan === "plus" ? "Plus" : a.plan}</td>
                      <td className="klein">{t.statusText[a.status] ?? a.status}</td>
                      <td className="klein">{t.zahlerText[a.zahler] ?? a.zahler}</td>
                      <td className="klein">{a.bis ? datumKurzIn(a.bis, sprache) : "–"}</td>
                      <td className="klein">{datumKurzIn(a.seit, sprache)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h3>{t.ereignisse}</h3>
          {u.letzteEreignisse.length === 0 ? (
            <p className="leise klein">{t.keineEreignisse}</p>
          ) : (
            <div className="tabelle-wrap">
              <table id="bezahlen-ereignisse">
                <thead>
                  <tr>
                    <th>{t.am}</th>
                    <th>{t.art}</th>
                    <th>{t.ok}</th>
                    <th>{t.text}</th>
                  </tr>
                </thead>
                <tbody>
                  {u.letzteEreignisse.map((e, i) => (
                    <tr key={i} className={e.ok ? undefined : "leise"} data-ok={e.ok ? "ja" : "nein"}>
                      <td className="klein">{datumMitZeitIn(e.am, sprache)}</td>
                      <td className="mono klein">{e.art}</td>
                      <td>{e.ok ? "✓" : "✗"}</td>
                      <td className="klein">{e.text}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}
