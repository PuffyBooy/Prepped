import type { Metadata } from "next";
import Link from "next/link";
import Ikon from "@/components/Ikon";
import KopierKnopf from "../einladungen/KopierKnopf";
import { BackupAufhebenFormular, BackupDownload, BackupKnopf, BackupZielFormular, BannerFormular, Funktionstest, LeistungMessen } from "./SystemKnoepfe";
import { ResticKnoepfe, ZurueckFormular } from "./Sicherung";
import { resticAngefordert, zurueckAngefordert } from "@/lib/sicherung";
import { bannerRoh } from "@/lib/banner";
import { dollar } from "@/lib/ki-bau";
import { adminPflicht } from "@/lib/session";
import {
  backupAngefordert,
  backupAufhebenLesen,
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
  const [{ kacheln, server }, kosten, banner, angefordert, download, ziel, zielTest, zurueck, resticAuftrag, aufheben] = await Promise.all([
    statusLesen(),
    kiKosten(),
    bannerRoh(),
    backupAngefordert(),
    backupDownloadStand(),
    backupZielLesen(),
    backupZielTestAngefordert(),
    zurueckAngefordert(),
    resticAngefordert(),
    backupAufhebenLesen(),
  ]);
  const ll = server?.lueckenlos ?? null;
  const sich = server?.sicherung ?? null;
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
              {server.backupLetztes && ` · Datenbank ${groesse(server.backupDbGroesse)}`} · {server.backupAnzahl} Datenbank-Backups ({aufheben.dbTage} Tage)
              {server.backupDateienAnzahl !== undefined &&
                ` · ${server.backupDateienAnzahl === 0 ? "keine Kopie der Dateien hier" : `${server.backupDateienAnzahl} ${server.backupDateienAnzahl === 1 ? "Kopie" : "Kopien"} der Dateien (${groesse(server.backupUploadsGroesse)})`}`}
            </p>
            {server.backupOrdnerGroesse !== undefined && (
              <p className="klein">
                Platz für Backups am Server: <b>{groesse(server.backupOrdnerGroesse)}</b> · frei auf der Platte: <b>{groesse(server.platteFrei)}</b> von{" "}
                {groesse(server.platteGesamt)}
              </p>
            )}
            {server.backupFehler && <p className="meldung fehler klein">{server.backupFehler}</p>}
            <p className="leise klein">
              Der Server macht jede Nacht zwischen 2 und 5 Uhr ein Backup: die Datenbank und – je nach Einstellung unten – eine Kopie aller hochgeladenen
              Dateien. Ist zu wenig Platz frei, wird zuerst die alte Kopie gelöscht. Tipp: ab und zu eines auf einen anderen Computer kopieren (README → Backup).
            </p>
          </>
        ) : (
          <div className="la-warn-kachel" role="alert">
            <span className="la-warn-ikon" aria-hidden>
              <Ikon name="warnung" groesse={20} />
            </span>
            <div>
              <b>Der Server meldet sich nicht.</b>
              <p>Backups und dieser Zustand laufen über das automatische Update. Einmal am Server ausführen (siehe README):</p>
              <div className="la-befehl">
                <code>sudo bash scripts/auto-update-einrichten.sh</code>
                <KopierKnopf text="sudo bash scripts/auto-update-einrichten.sh" beschriftung="Befehl kopieren" />
              </div>
            </div>
          </div>
        )}
        <BackupKnopf angefordert={Boolean(angefordert)} />
        <h3>Aufheben</h3>
        <BackupAufhebenFormular werte={aufheben} zweiterServer={ziel.aktiv && ziel.verschluesselt} />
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

      <section className="panel stapel" id="lueckenlos">
        <h2>Lückenlose Sicherung</h2>
        <p className="leise klein">
          Zusätzlich zum nächtlichen Backup legt die Datenbank alle paar Minuten ihre Änderungen ab. Damit lässt sich jeder Zeitpunkt der letzten 8 Tage
          wiederherstellen – z. B. 14:31, kurz bevor jemand versehentlich etwas gelöscht hat. Jede Nacht spielt der Server die Sicherung testweise in
          einen Wegwerf-Container ein und prüft, ob sie sich wirklich wiederherstellen lässt.
        </p>
        {!server ? (
          <p className="leise klein">Der Server meldet sich nicht (siehe oben).</p>
        ) : !ll ? (
          <p className="meldung klein">Kommt mit dem nächsten Update des Servers.</p>
        ) : !ll.archiv ? (
          <p className="meldung fehler klein">
            Das Archiv ist noch aus – die Datenbank läuft mit alten Einstellungen. Einmal am Server <span className="mono">bash scripts/deploy.sh</span>{" "}
            ausführen (startet die Datenbank mit den neuen Einstellungen neu).
          </p>
        ) : (
          <div className="stapel" style={{ gap: 6 }}>
            <p className="klein">
              Wiederherstellbar ab: <b>{ll.aelteste ? datumMitZeit(new Date(ll.aelteste * 1000)) : "nach der ersten Grundsicherung (heute Nacht)"}</b>
              {ll.walZeit && <span className="leise"> · letzte Änderung gesichert {datumMitZeit(new Date(ll.walZeit * 1000))}</span>}
              <span className="leise">
                {" "}
                · {ll.grundAnzahl} Grundsicherungen, Archiv {ll.walMb} MB
              </span>
            </p>
            {sich?.test && (
              <p className={`meldung ${sich.test.ok ? "ok" : "fehler"} klein`} id="wiederherstellungstest">
                Wiederherstellungstest {datumMitZeit(sich.test.zeit)}: {sich.test.ok ? "✓ " : ""}
                {sich.test.text}
              </p>
            )}
            {sich?.grund && !sich.grund.ok && <p className="meldung fehler klein">Grundsicherung {datumMitZeit(sich.grund.zeit)}: {sich.grund.text}</p>}
            {sich?.zurueck && (
              <p className={`meldung ${sich.zurueck.ok ? "ok" : "fehler"} klein`}>
                Zurückgesetzt {datumMitZeit(sich.zurueck.zeit)}: {sich.zurueck.text}
              </p>
            )}
          </div>
        )}
        {ll?.archiv && (
          <>
            <h3>Auf einen Zeitpunkt zurücksetzen</h3>
            <p className="leise klein">
              <b>Achtung:</b> Alles, was nach diesem Zeitpunkt passiert ist (neue Accounts, Abgaben, Seiten …), ist danach weg. Der jetzige Stand wird vorher
              gesichert (30 Tage aufgehoben). Die Seite ist dabei 1–2 Minuten nicht erreichbar. Hochgeladene Dateien bleiben, wie sie sind.
            </p>
            <ZurueckFormular frueheste={ll.aelteste ? datumMitZeit(new Date(ll.aelteste * 1000)) : null} angefordert={zurueck} />
          </>
        )}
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
        {server && ziel.aktiv && (
          <div className="stapel" id="verschluesselt" style={{ gap: 8 }}>
            <h3>Verschlüsselt, nur Änderungen</h3>
            <p className="leise klein">
              Zusätzlich sichert der Server stündlich alle hochgeladenen Dateien, das Änderungs-Archiv der Datenbank und die neueste Grundsicherung
              verschlüsselt auf den Zielserver (mit restic, Ordner <span className="mono">{ziel.ordner}/verschluesselt</span>). Übertragen wird nur, was
              neu ist. Am Zielserver ist ohne das Passwort nichts lesbar.
            </p>
            <p className="klein">
              Letzte verschlüsselte Sicherung: <b>{server.resticZeit ? datumMitZeit(server.resticZeit) : "noch keine"}</b>
              {server.resticText && <span className="leise"> · {server.resticText}</span>}
              {server.resticPruefung && <span className="leise"> · geprüft {datumMitZeit(server.resticPruefung)}</span>}
              {server.resticLaeuft && <span className="abzeichen">läuft gerade …</span>}
            </p>
            {server.resticFehler && <p className="meldung fehler klein">{server.resticFehler}</p>}
            <ResticKnoepfe angefordert={Boolean(resticAuftrag)} />
          </div>
        )}
      </section>

      <section className="panel stapel" id="ki-kosten">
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
        <Link href="/admin/ki" className="klein">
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
