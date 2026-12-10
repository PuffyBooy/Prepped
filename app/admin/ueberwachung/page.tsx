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

export const metadata: Metadata = { title: "Überwachung" };

type Props = { searchParams: Promise<{ z?: string }> };

const ms = (x: number) => (x >= 1000 ? `${(x / 1000).toFixed(1).replace(".", ",")} s` : `${x} ms`);

/** Admin → Server → Überwachung: Verläufe, langsame Seiten/Dienste/Abfragen, Alarme */
export default async function UeberwachungSeite({ searchParams }: Props) {
  // Eigene Prüfung je Seite – das Admin-Layout allein schützt die Seite nicht zuverlässig
  await adminPflicht();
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
        <h2>Überwachung</h2>
        <p className="leise klein">
          Wie schnell antwortet die Seite, wie oft gibt es Fehler, wie lange brauchen KI und ElevenLabs, wie voll sind Arbeitsspeicher und Festplatte. Gemessen
          wird im Server selbst, ohne Personen, IPs oder Inhalte – nur Zeiten und Seitengruppen. Minuten bleiben 2 Tage, danach Stunden für 60 Tage.
        </p>
        {aktiv.length > 0 && (
          <div className="meldung fehler klein" id="alarme-aktiv">
            <b>Gerade Alarm:</b>{" "}
            {aktiv.map((r) => (
              <span key={r}>
                {ALARM_REGELN[r].name} – {zustand[r]!.text}{" "}
              </span>
            ))}
          </div>
        )}
        <nav className="reihe" aria-label="Zeitraum">
          {(Object.keys(ZEITRAEUME) as Zeitraum[]).map((k) => (
            <Link key={k} href={`/admin/ueberwachung?z=${k}`} className={`knopf klein ${k === z ? "" : "geist"}`} aria-current={k === z ? "page" : undefined}>
              {ZEITRAEUME[k].name}
            </Link>
          ))}
        </nav>
        <div className="verlauf-raster">
          <Verlauf titel="Anfragen je Minute" einheit="" punkte={reihe((q) => q.anfragen / ZEITRAEUME[z].schritt)} stellen={1} />
          <Verlauf
            titel="Fehlerquote"
            einheit="%"
            punkte={reihe((q) => (q.anfragen ? (q.fehler / q.anfragen) * 100 : 0))}
            schwelle={konfig.fehlerquote.an ? konfig.fehlerquote.schwelle : undefined}
            stellen={1}
          />
          <Verlauf titel="Antwortzeit (95 % schneller als)" einheit="ms" punkte={reihe((q) => q.p95)} schwelle={konfig.langsam.an ? konfig.langsam.schwelle : undefined} />
          <Verlauf titel="KI und andere Dienste (95 %)" einheit="ms" punkte={reihe((q) => q.extern)} />
          <Verlauf titel="Arbeitsspeicher frei" einheit="%" punkte={reihe((q) => q.ram)} max={100} schwelle={konfig.ram.an ? konfig.ram.schwelle : undefined} />
          <Verlauf titel="Festplatte frei" einheit="%" punkte={reihe((q) => q.platte)} max={100} schwelle={konfig.platte.an ? konfig.platte.schwelle : undefined} />
          <Verlauf titel="Server-Last je Kern" einheit="" punkte={reihe((q) => q.last)} stellen={2} />
        </div>
      </section>

      <section className="panel stapel" id="langsam">
        <h2>Langsamste Seiten</h2>
        {seiten.length === 0 ? (
          <p className="leise klein">Noch keine Messwerte im Zeitraum.</p>
        ) : (
          <div className="tabelle-wrap">
            <table>
              <thead>
                <tr>
                  <th>Seite</th>
                  <th>Aufrufe</th>
                  <th>Schnitt</th>
                  <th>95 %</th>
                  <th>längste</th>
                  <th>Fehler</th>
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
        <h3>Andere Dienste</h3>
        {extern.length === 0 ? (
          <p className="leise klein">Keine Anfragen an andere Dienste im Zeitraum.</p>
        ) : (
          <div className="tabelle-wrap" id="extern">
            <table>
              <thead>
                <tr>
                  <th>Dienst</th>
                  <th>Anfragen</th>
                  <th>Schnitt</th>
                  <th>95 %</th>
                  <th>längste</th>
                  <th>Fehler</th>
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
        <h3>Langsame Datenbank-Abfragen</h3>
        {abfragen === null ? (
          <p className="leise klein">
            Noch nicht eingerichtet – kommt nach dem nächsten Update des Servers (die Datenbank startet dabei mit der Messung).
          </p>
        ) : abfragen.length === 0 ? (
          <p className="leise klein">Noch keine.</p>
        ) : (
          <>
            <div className="tabelle-wrap" id="abfragen">
              <table>
                <thead>
                  <tr>
                    <th>Abfrage</th>
                    <th>Aufrufe</th>
                    <th>Schnitt</th>
                    <th>gesamt</th>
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
        <h2>Alarme</h2>
        <p className="leise klein">
          Alle 5 Minuten geprüft. Bei einem Problem geht eine Mail an die Admin-Adresse (Admin → E-Mail, Ereignis „Server-Alarm“) – einmal, dann erst nach 24
          Stunden wieder, und eine Entwarnung, wenn es wieder passt.
        </p>
        <AlarmFormular
          regeln={(Object.keys(ALARM_REGELN) as AlarmRegel[]).map((r) => ({
            id: r,
            name: ALARM_REGELN[r].name,
            hilfe: ALARM_REGELN[r].hilfe,
            an: konfig[r].an,
            schwelle: konfig[r].schwelle,
            einheit: ALARM_REGELN[r].schwelle?.einheit,
            schwelleName: ALARM_REGELN[r].schwelle?.name,
            min: ALARM_REGELN[r].schwelle?.min,
            max: ALARM_REGELN[r].schwelle?.max,
            aktiv: zustand[r] && !zustand[r]!.weg ? zustand[r]!.text : null,
          }))}
        />
        <AlarmeJetzt />
        <h3>Von außen prüfen</h3>
        <p className="leise klein">
          Fällt der ganze Server aus, kann er selbst keine Mail mehr schicken. Dafür einen kostenlosen Prüfdienst (z. B. einen Uptime-Monitor oder einen
          Raspberry Pi zu Hause) alle paar Minuten diese Adresse aufrufen lassen – sie antwortet mit „ok“, solange App und Datenbank laufen, und verrät
          sonst nichts:
        </p>
        <p className="mono klein" id="gesund-adresse">
          {gesundUrl}
        </p>
        <p className="leise klein">
          Zusätzlich kann sich Prepped alle 5 Minuten selbst beim Prüfdienst melden („Heartbeat“ bzw. „Cron-Monitor“, z. B. bei UptimeRobot oder Better Stack).
          Bleibt die Meldung aus, weil Server, Datenbank oder Zeitplan hängen, schickt der Dienst dir eine Nachricht. Trag hier die Adresse ein, die der Dienst
          dir dafür gibt (leer = aus). Es wird nur diese Adresse aufgerufen, ohne Daten.
        </p>
        <HerzschlagFormular url={herzschlagUrl} />
        <h3 id="fehler-sammler">Fehler-Sammler</h3>
        <p className="leise klein">
          Unerwartete Fehler aus Server und Browser gehen zusätzlich an einen Sentry-kompatiblen Dienst (Sentry mit EU-Standort oder GlitchTip). Dort siehst du
          sie gruppiert, mit Stelle im Code, Seite und Browser, und bekommst eine Mail. Es werden keine Namen, Konten, IP-Adressen oder Eingaben geschickt.
          Trag den DSN aus den Projekt-Einstellungen des Dienstes ein (leer = aus).
        </p>
        <p className="leise klein">
          Dazu kommen <b>Leistungsdaten</b> (wie lange Seiten laden, Web Vitals wie LCP/INP/CLS, langsame Server-Anfragen und Datenbank-Abfragen) und – nur
          bei Personen, die im Cookie-Banner „Statistik“ erlaubt haben – <b>Session-Replays</b>: eine Aufnahme der Seite, in der alle Texte und Eingaben
          unkenntlich sind und Bilder fehlen. Personen erscheinen dort nur als zufällig wirkende Kennung.
        </p>
        {dsnUmgebung !== undefined && (
          <p className="meldung klein" id="sammler-umgebung">
            {dsnUmgebung ? "Der DSN kommt aus der Umgebungsvariable SENTRY_DSN – das Feld unten gilt erst, wenn sie leer ist." : "Abgeschaltet über SENTRY_DSN=aus."}
          </p>
        )}
        <SammlerFormular dsn={sammlerDsn} />
        {sammlerZiel && (
          <p className="leise klein" id="sammler-status">
            {serverSdk()
              ? "Am Server läuft das Sentry-SDK (Fehler mit Stacktrace, Leistungsdaten, Datenbank-Abfragen)."
              : "Am Server läuft das Sentry-SDK erst nach dem nächsten Neustart (Update) – bis dahin werden Fehler einfach weitergeleitet, Leistungsdaten gibt es nur aus dem Browser."}
            {process.env.SENTRY_RELEASE ? ` Release ${process.env.SENTRY_RELEASE.slice(0, 7)}.` : ""}
          </p>
        )}
        <SammlerRatenFormular {...sammlerRaten} />
      </section>
    </>
  );
}
