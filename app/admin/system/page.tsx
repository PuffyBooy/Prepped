import type { Metadata } from "next";
import Link from "next/link";
import { BackupDownload, BackupKnopf, BackupZielFormular, BannerFormular, Funktionstest, LeistungMessen } from "./SystemKnoepfe";
import { bannerRoh } from "@/lib/banner";
import { dollar } from "@/lib/ki-bau";
import { adminPflicht } from "@/lib/session";
import {
  backupAngefordert,
  backupDownloadStand,
  backupZielLesen,
  backupZielTestAngefordert,
  groesse,
  kiKosten,
  prozessInfo,
  statusLesen,
} from "@/lib/system";
import { datumMitZeit } from "@/lib/zeit";

export const metadata: Metadata = { title: "System" };

const FARBEN = ["#1e7a3c", "#c6f432", "#d9431f", "#55554f", "#6fd08c"];

function dauer(sek: number) {
  const t = Math.floor(sek / 86400);
  const h = Math.floor((sek % 86400) / 3600);
  const m = Math.floor((sek % 3600) / 60);
  return t ? `${t} T. ${h} Std.` : h ? `${h} Std. ${m} Min.` : `${m} Min.`;
}

/** Kommandozentrale: Zustand auf einen Blick, Funktionstest, Leistung, KI-Kosten, Backups, Banner. */
export default async function SystemSeite() {
  await adminPflicht();
  const [{ kacheln, server }, kosten, banner, angefordert, download, ziel, zielTest] = await Promise.all([
    statusLesen(),
    kiKosten(),
    bannerRoh(),
    backupAngefordert(),
    backupDownloadStand(),
    backupZielLesen(),
    backupZielTestAngefordert(),
  ]);
  const p = prozessInfo();
  const zwecke = [...new Set(kosten.monate.flatMap((m) => Object.keys(m.zwecke)))];
  const max = Math.max(1, ...kosten.monate.map((m) => m.summe));

  return (
    <div className="stapel" style={{ gap: 20 }}>
      <section className="panel stapel">
        <h2>Zustand</h2>
        <div className="ampel-raster">
          {kacheln.map((k) => (
            <div key={k.name} className={`ampel ${k.ampel}`}>
              <span className="name">{k.name}</span>
              <b>{k.wert}</b>
              <span className="leise klein">{k.hilfe}</span>
            </div>
          ))}
        </div>
        <p className="leise klein">
          App läuft seit {dauer(p.laufzeit)} · Arbeitsspeicher der App {groesse(p.ram)} · Server-Last {p.last} ({p.kerne} Kerne) · Node {p.node}
          {server && (
            <>
              {" "}
              · Server: {groesse(server.ramGesamt - server.ramFrei)} von {groesse(server.ramGesamt)} RAM belegt{server.swapGesamt ? `, Swap ${groesse(server.swapGesamt)}` : ", kein Swap"}, {server.betriebszeit}
            </>
          )}
        </p>
        {server && (
          <p className="klein">
            Version <span className="mono">{server.commit}</span> vom {datumMitZeit(server.commitZeit)}: „{server.commitText}“
            {server.updateFehler && <span className="meldung fehler klein"> Das letzte Update ist fehlgeschlagen – die vorige Version läuft weiter.</span>}
          </p>
        )}
      </section>

      <section className="panel stapel">
        <h2>Funktionstest</h2>
        <p className="leise klein">Prüft Datenbank, Migrationen, Upload-Ordner, Lerninhalte, Mailserver, KI-Schlüssel, Takt und Backups. Es wird nichts verschickt und nichts kostet etwas.</p>
        <Funktionstest />
      </section>

      <section className="panel stapel">
        <h2>Backups</h2>
        {server ? (
          <>
            <p className="klein">
              Letztes Backup: <b>{server.backupLetztes ? datumMitZeit(server.backupLetztes) : "noch keines"}</b>
              {server.backupLetztes && ` · Datenbank ${groesse(server.backupDbGroesse)}, Dateien ${groesse(server.backupUploadsGroesse)}`} · {server.backupAnzahl} Backups am
              Server (14 Tage)
            </p>
            {server.backupFehler && <p className="meldung fehler klein">{server.backupFehler}</p>}
            <p className="leise klein">
              Der Server macht jede Nacht zwischen 2 und 5 Uhr ein Backup (Datenbank und alle hochgeladenen Dateien). Tipp: ab und zu eines auf einen
              anderen Computer kopieren (README → Backup).
            </p>
          </>
        ) : (
          <p className="meldung fehler klein">
            Der Server meldet sich nicht. Backups und dieser Zustand laufen über das automatische Update – einmal am Server{" "}
            <span className="mono">sudo bash scripts/auto-update-einrichten.sh</span> ausführen (siehe README).
          </p>
        )}
        <BackupKnopf angefordert={Boolean(angefordert)} />
        <h3>Herunterladen</h3>
        <p className="leise klein">
          Holt eine frische Sicherung der Datenbank (alle Accounts, Kurse, Seiten, Statistik – ohne hochgeladene Dateien) auf deinen Computer. Die Datei ist nicht
          verschlüsselt: gut aufheben, nicht weitergeben. Einspielen: README → Backup zurückspielen.
        </p>
        <BackupDownload
          angefordert={Boolean(download.angefordert)}
          datei={download.datei && { name: download.datei.name, groesse: groesse(download.datei.groesse), zeit: datumMitZeit(download.datei.zeit) }}
        />
      </section>

      <section className="panel stapel" id="backup-ziel">
        <h2>Backup auf einen zweiten Server</h2>
        <p className="leise klein">
          Geht der Server kaputt, sind auch seine Backups weg. Darum kann Prepped jedes neue Backup (Datenbank und Dateien) per SSH auf einen anderen
          Linux-Server kopieren – z. B. einen zweiten Ubuntu-Server, einen Raspberry Pi zu Hause oder ein NAS mit SSH. Am Zielserver muss nichts installiert werden.
        </p>
        {server && ziel.aktiv && (
          <div className="stapel" style={{ gap: 6 }}>
            <p className="klein">
              Letzte Übertragung:{" "}
              <b>{server.zielLetztes ? datumMitZeit(server.zielLetztes) : "noch keine"}</b>
              {server.zielLetztesName && <span className="leise mono"> · {server.zielLetztesName}</span>}
              {server.zielAnzahl && <span className="leise"> · {server.zielAnzahl} Backups am Zielserver</span>}
              {server.zielLaeuft && <span className="abzeichen">überträgt gerade …</span>}
            </p>
            {server.zielFehler && <p className="meldung fehler klein">{server.zielFehler}</p>}
            {server.zielTest && (
              <p className={`meldung ${server.zielTestOk === "1" ? "ok" : "fehler"} klein`}>
                Test {server.zielTestZeit ? datumMitZeit(server.zielTestZeit) : ""}: {server.zielTest}
              </p>
            )}
            {server.zielFingerabdruck && <p className="leise klein">Fingerabdruck des Zielservers: <span className="mono">{server.zielFingerabdruck}</span></p>}
          </div>
        )}
        <BackupZielFormular
          werte={ziel}
          schluessel={server?.zielSchluessel ?? ""}
          testLaeuft={Boolean(zielTest)}
        />
      </section>

      <section className="panel stapel">
        <h2>KI-Kosten</h2>
        <p className="leise klein">
          Seitenbau und Termine genau pro Anfrage; der Tutor geschätzt aus den Tokens mit dem Preis von {kosten.tutorModell}. Genaue Abrechnung: console.anthropic.com.
        </p>
        {kosten.monate.length === 0 ? (
          <p className="leise">Noch keine KI-Nutzung.</p>
        ) : (
          <div className="stapel" style={{ gap: 6 }}>
            {kosten.monate.map((m) => (
              <div key={m.monat} className="balken-zeile">
                <span className="mono">{m.monat}</span>
                <span className="balken" aria-hidden style={{ width: `${Math.max(2, (m.summe / max) * 100)}%` }}>
                  {zwecke.map((z, i) => (m.zwecke[z]?.kosten ? <span key={z} style={{ width: `${(m.zwecke[z].kosten / m.summe) * 100}%`, background: FARBEN[i % FARBEN.length] }} /> : null))}
                </span>
                <b className="zahl">{dollar(m.summe)}</b>
              </div>
            ))}
            <p className="reihe klein" style={{ gap: 12 }}>
              {zwecke.map((z, i) => (
                <span key={z} className="reihe" style={{ gap: 4 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 3, background: FARBEN[i % FARBEN.length], display: "inline-block" }} />
                  {kosten.zweckName[z] ?? z}
                </span>
              ))}
            </p>
          </div>
        )}
        {kosten.proPerson.length > 0 && (
          <>
            <h3>Diesen Monat pro Person (ohne Tutor)</h3>
            <div className="tabelle-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Wer</th>
                    <th className="zahl">Anfragen</th>
                    <th className="zahl">Kosten</th>
                  </tr>
                </thead>
                <tbody>
                  {kosten.proPerson.map((x) => (
                    <tr key={x.name}>
                      <td className="mono">{x.name}</td>
                      <td className="zahl">{x.anfragen}</td>
                      <td className="zahl">{dollar(x.kosten)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <Link href="/admin/einstellungen#tutor" className="klein">
          Modelle und Budget einstellen →
        </Link>
      </section>

      <section className="panel stapel">
        <h2>Leistung</h2>
        <p className="leise klein">Misst, wie lange typische Abfragen gerade dauern, und zeigt die größten Tabellen der Datenbank.</p>
        <LeistungMessen />
      </section>

      <section className="panel stapel">
        <h2>Hinweis-Banner</h2>
        <p className="leise klein">Steht oben auf jeder Seite, für alle – z. B. vor einer Wartung oder in den Ferien.</p>
        <BannerFormular werte={banner} />
      </section>

      <section className="panel stapel">
        <h2>Als Nutzer ansehen</h2>
        <p className="leise klein">
          Unter <Link href="/admin/nutzer">Nutzer</Link> bei einer Person auf „👁 Ansehen“: Du siehst Prepped genau so wie sie (Kurse, Stoff, Abgaben), kannst
          aber nichts ändern. Endet nach 30 Minuten oder mit „Zurück zum Admin“. Wird im Protokoll vermerkt.
        </p>
      </section>
    </div>
  );
}
