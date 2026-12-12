import type { Metadata } from "next";
import Link from "next/link";
import { ALARM_REGELN, alarmKonfigLesen, alarmZustandLesen, type AlarmRegel } from "@/lib/alarme";
import { langsameAbfragen, rangliste, verlauf, ZEITRAEUME, type Zeitraum } from "@/lib/messung";
import { seitenUrl } from "@/lib/mail";
import { adminPflicht } from "@/lib/session";
import { AbfragenZuruecksetzen, AlarmeJetzt, AlarmFormular, HerzschlagFormular, SammlerFormular, SammlerRatenFormular } from "./Formulare";
import { dsnAusUmgebung, dsnLesen, ratenLesen, serverSdk, zielJetzt } from "@/lib/fehler-sammler";
import { herzschlagUrlLesen } from "@/lib/herzschlag";
import Verlauf from "./Verlauf";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel };
}

type Props = { searchParams: Promise<{ z?: string }> };

const msIn = (komma: string) => (x: number) => (x >= 1000 ? `${(x / 1000).toFixed(1).replace(".", komma)} s` : `${x} ms`);

/** Admin → Server → Überwachung: Verläufe, langsame Seiten/Dienste/Abfragen, Alarme */
export default async function UeberwachungSeite({ searchParams }: Props) {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
  const t = TEXTE[await spracheAktuell()];
  const ms = msIn(t.komma);
  const regeln = t.regeln ?? ALARM_REGELN;
  const p = await searchParams;
  const z: Zeitraum = p.z && p.z in ZEITRAEUME ? (p.z as Zeitraum) : "24h";
  const [punkte, seiten, extern, abfragen, konfig, zustand, gesundUrl, herzschlagUrl, sammlerDsn, sammlerRaten, sammlerZiel] = await Promise.all([
    verlauf(z),
    rangliste(z, "anfrage"),
    rangliste(z, "extern"),
    langsameAbfragen(),
    alarmKonfigLesen(),
    alarmZustandLesen(),
    seitenUrl("/api/gesund"),
    herzschlagUrlLesen(),
    dsnLesen(),
    ratenLesen(),
    zielJetzt(),
  ]);
  const dsnUmgebung = dsnAusUmgebung();
  const reihe = (f: (q: (typeof punkte)[number]) => number | null) => punkte.map((q) => ({ t: q.t, v: f(q) }));
  const aktiv = (Object.keys(zustand) as AlarmRegel[]).filter((r) => zustand[r] && !zustand[r]!.weg);

  return (
    <>
      <section className="panel stapel">
        <h2>{t.titel}</h2>
        <p className="leise klein">{t.hilfe}</p>
        {aktiv.length > 0 && (
          <div className="meldung fehler klein" id="alarme-aktiv">
            <b>{t.geradeAlarm}</b>{" "}
            {aktiv.map((r) => (
              <span key={r}>
                {regeln[r].name} – {zustand[r]!.text}{" "}
              </span>
            ))}
          </div>
        )}
        <nav className="reihe" aria-label={t.zeitraum}>
          {(Object.keys(ZEITRAEUME) as Zeitraum[]).map((k) => (
            <Link key={k} href={`/admin/ueberwachung?z=${k}`} className={`knopf klein ${k === z ? "" : "geist"}`} aria-current={k === z ? "page" : undefined}>
              {t.zeitraeume?.[k] ?? ZEITRAEUME[k].name}
            </Link>
          ))}
        </nav>
        <div className="verlauf-raster">
          <Verlauf titel={t.vAnfragen} einheit="" punkte={reihe((q) => q.anfragen / ZEITRAEUME[z].schritt)} stellen={1} />
          <Verlauf
            titel={t.vFehlerquote}
            einheit="%"
            punkte={reihe((q) => (q.anfragen ? (q.fehler / q.anfragen) * 100 : 0))}
            schwelle={konfig.fehlerquote.an ? konfig.fehlerquote.schwelle : undefined}
            stellen={1}
          />
          <Verlauf titel={t.vAntwortzeit} einheit="ms" punkte={reihe((q) => q.p95)} schwelle={konfig.langsam.an ? konfig.langsam.schwelle : undefined} />
          <Verlauf titel={t.vDienste} einheit="ms" punkte={reihe((q) => q.extern)} />
          <Verlauf titel={t.vRam} einheit="%" punkte={reihe((q) => q.ram)} max={100} schwelle={konfig.ram.an ? konfig.ram.schwelle : undefined} />
          <Verlauf titel={t.vPlatte} einheit="%" punkte={reihe((q) => q.platte)} max={100} schwelle={konfig.platte.an ? konfig.platte.schwelle : undefined} />
          <Verlauf titel={t.vLast} einheit="" punkte={reihe((q) => q.last)} stellen={2} />
        </div>
      </section>

      <section className="panel stapel" id="langsam">
        <h2>{t.langsamste}</h2>
        {seiten.length === 0 ? (
          <p className="leise klein">{t.keineMesswerte}</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t.seite}</th>
                  <th>{t.aufrufe}</th>
                  <th>{t.schnitt}</th>
                  <th>95 %</th>
                  <th>{t.laengste}</th>
                  <th>{t.fehler}</th>
                </tr>
              </thead>
              <tbody>
                {seiten.map((s) => (
                  <tr key={s.name}>
                    <td className="mono">{s.name}</td>
                    <td className="mono">{s.anzahl}</td>
                    <td className="mono">{ms(s.schnitt)}</td>
                    <td className="mono">{ms(s.p95)}</td>
                    <td className="mono">{ms(s.max)}</td>
                    <td className="mono">{s.fehler || ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <h3>{t.andereDienste}</h3>
        {extern.length === 0 ? (
          <p className="leise klein">{t.keineDienste}</p>
        ) : (
          <div className="tabelle-wrap" id="extern">
            <table>
              <thead>
                <tr>
                  <th>{t.dienst}</th>
                  <th>{t.anfragen}</th>
                  <th>{t.schnitt}</th>
                  <th>95 %</th>
                  <th>{t.laengste}</th>
                  <th>{t.fehler}</th>
                </tr>
              </thead>
              <tbody>
                {extern.map((s) => (
                  <tr key={s.name}>
                    <td className="mono">{s.name}</td>
                    <td className="mono">{s.anzahl}</td>
                    <td className="mono">{ms(s.schnitt)}</td>
                    <td className="mono">{ms(s.p95)}</td>
                    <td className="mono">{ms(s.max)}</td>
                    <td className="mono">{s.fehler || ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <h3>{t.langsameAbfragen}</h3>
        {abfragen === null ? (
          <p className="leise klein">{t.abfragenFehlt}</p>
        ) : abfragen.length === 0 ? (
          <p className="leise klein">{t.nochKeine}</p>
        ) : (
          <>
            <div className="tabelle-wrap" id="abfragen">
              <table>
                <thead>
                  <tr>
                    <th>{t.abfrage}</th>
                    <th>{t.aufrufe}</th>
                    <th>{t.schnitt}</th>
                    <th>{t.gesamt}</th>
                  </tr>
                </thead>
                <tbody>
                  {abfragen.map((a, i) => (
                    <tr key={i}>
                      <td className="mono klein" style={{ wordBreak: "break-all" }}>
                        {a.abfrage}
                      </td>
                      <td className="mono">{a.aufrufe}</td>
                      <td className="mono">{ms(a.schnittMs)}</td>
                      <td className="mono">{ms(a.gesamtMs)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <AbfragenZuruecksetzen />
          </>
        )}
      </section>

      <section className="panel stapel" id="alarme">
        <h2>{t.alarme}</h2>
        <p className="leise klein">{t.alarmeHilfe}</p>
        <AlarmFormular
          regeln={(Object.keys(ALARM_REGELN) as AlarmRegel[]).map((r) => ({
            id: r,
            name: regeln[r].name,
            hilfe: regeln[r].hilfe,
            an: konfig[r].an,
            schwelle: konfig[r].schwelle,
            einheit: regeln[r].schwelle?.einheit,
            schwelleName: regeln[r].schwelle?.name,
            min: ALARM_REGELN[r].schwelle?.min,
            max: ALARM_REGELN[r].schwelle?.max,
            aktiv: zustand[r] && !zustand[r]!.weg ? zustand[r]!.text : null,
          }))}
        />
        <AlarmeJetzt />
        <h3>{t.vonAussen}</h3>
        <p className="leise klein">{t.vonAussenHilfe}</p>
        <p className="mono klein" id="gesund-adresse">
          {gesundUrl}
        </p>
        <p className="leise klein">{t.herzschlagHilfe}</p>
        <HerzschlagFormular url={herzschlagUrl} />
        <h3 id="fehler-sammler">{t.sammler}</h3>
        <p className="leise klein">{t.sammlerHilfe}</p>
        <p className="leise klein">
          {t.dazu1} <b>{t.leistungsdaten}</b> {t.dazu2} <b>{t.replays}</b>
          {t.dazu3}
        </p>
        {dsnUmgebung !== undefined && (
          <p className="meldung klein" id="sammler-umgebung">
            {dsnUmgebung ? t.dsnUmgebung : t.dsnAus}
          </p>
        )}
        <SammlerFormular dsn={sammlerDsn} />
        {sammlerZiel && (
          <p className="leise klein" id="sammler-status">
            {serverSdk() ? t.sdkLaeuft : t.sdkSpaeter}
            {process.env.SENTRY_RELEASE ? t.release(process.env.SENTRY_RELEASE.slice(0, 7)) : ""}
          </p>
        )}
        <SammlerRatenFormular {...sammlerRaten} />
      </section>
    </>
  );
}
