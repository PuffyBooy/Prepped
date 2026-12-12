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
import { spracheAktuell } from "@/lib/sprache-server";
import type { Sprache } from "@/lib/sprache";
import { datumMitZeitIn } from "./datum";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel };
}

const FARBEN = ["#1e7a3c", "#c6f432", "#d9431f", "#55554f", "#6fd08c"];

function dauer(sek: number, sprache: Sprache) {
  const t = Math.floor(sek / 86400);
  const h = Math.floor((sek % 86400) / 3600);
  const m = Math.floor((sek % 3600) / 60);
  return TEXTE[sprache].dauer(t, h, m);
}

/** Kommandozentrale: Zustand auf einen Blick, Funktionstest, Leistung, KI-Kosten, Backups, Banner. */
export default async function SystemSeite() {
  await adminPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const datumMitZeit = (d: Parameters<typeof datumMitZeitIn>[0]) => datumMitZeitIn(d, sprache);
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
        <h2>{t.zustand}</h2>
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
          {t.appLaeuft(dauer(p.laufzeit, sprache), groesse(p.ram), String(p.last), p.kerne, p.node)}
          {server && (
            <>
              {" "}
              {t.serverRam(groesse(server.ramGesamt - server.ramFrei), groesse(server.ramGesamt), server.swapGesamt ? groesse(server.swapGesamt) : null, server.betriebszeit)}
            </>
          )}
        </p>
        {server && (
          <p className="klein">
            {t.version} <span className="mono">{server.commit}</span>
            {t.vom(datumMitZeit(server.commitZeit), server.commitText)}
            {server.updateFehler && <span className="meldung fehler klein">{t.updateFehler}</span>}
          </p>
        )}
      </section>

      <section className="panel stapel">
        <h2>{t.funktionstest}</h2>
        <p className="leise klein">{t.funktionstestHilfe}</p>
        <Funktionstest />
      </section>

      <section className="panel stapel">
        <h2>{t.backups}</h2>
        {server ? (
          <>
            <p className="klein">
              {t.letztesBackup} <b>{server.backupLetztes ? datumMitZeit(server.backupLetztes) : t.nochKeines}</b>
              {server.backupLetztes && t.datenbankGroesse(groesse(server.backupDbGroesse))}
              {t.dbBackups(server.backupAnzahl, aufheben.dbTage)}
              {server.backupDateienAnzahl !== undefined && t.dateienKopien(server.backupDateienAnzahl, groesse(server.backupUploadsGroesse))}
            </p>
            {server.backupOrdnerGroesse !== undefined && (
              <p className="klein">
                {t.platzBackups} <b>{groesse(server.backupOrdnerGroesse)}</b> {t.freiPlatte} <b>{groesse(server.platteFrei)}</b> {t.von}{" "}
                {groesse(server.platteGesamt)}
              </p>
            )}
            {server.backupFehler && <p className="meldung fehler klein">{server.backupFehler}</p>}
            <p className="leise klein">{t.backupHilfe}</p>
          </>
        ) : (
          <div className="la-warn-kachel" role="alert">
            <span className="la-warn-ikon" aria-hidden>
              <Ikon name="warnung" groesse={20} />
            </span>
            <div>
              <b>{t.serverStill}</b>
              <p>{t.serverStillHilfe}</p>
              <div className="la-befehl">
                <code>sudo bash scripts/auto-update-einrichten.sh</code>
                <KopierKnopf text="sudo bash scripts/auto-update-einrichten.sh" beschriftung={t.befehlKopieren} />
              </div>
            </div>
          </div>
        )}
        <BackupKnopf angefordert={Boolean(angefordert)} />
        <h3>{t.aufheben}</h3>
        <BackupAufhebenFormular werte={aufheben} zweiterServer={ziel.aktiv && ziel.verschluesselt} />
        <h3>{t.herunterladen}</h3>
        <p className="leise klein">{t.herunterladenHilfe}</p>
        <BackupDownload
          angefordert={Boolean(download.angefordert)}
          datei={download.datei && { name: download.datei.name, groesse: groesse(download.datei.groesse), zeit: datumMitZeit(download.datei.zeit) }}
        />
      </section>

      <section className="panel stapel" id="lueckenlos">
        <h2>{t.lueckenlos}</h2>
        <p className="leise klein">{t.lueckenlosHilfe}</p>
        {!server ? (
          <p className="leise klein">{t.serverStillOben}</p>
        ) : !ll ? (
          <p className="meldung klein">{t.naechstesUpdate}</p>
        ) : !ll.archiv ? (
          <p className="meldung fehler klein">
            {t.archivAus1} <span className="mono">bash scripts/deploy.sh</span> {t.archivAus2}
          </p>
        ) : (
          <div className="stapel" style={{ gap: 6 }}>
            <p className="klein">
              {t.wiederherstellbarAb} <b>{ll.aelteste ? datumMitZeit(new Date(ll.aelteste * 1000)) : t.nachGrundsicherung}</b>
              {ll.walZeit && <span className="leise">{t.letzteAenderung(datumMitZeit(new Date(ll.walZeit * 1000)))}</span>}
              <span className="leise">
                {" "}
                {t.grundsicherungen(ll.grundAnzahl, ll.walMb)}
              </span>
            </p>
            {sich?.test && (
              <p className={`meldung ${sich.test.ok ? "ok" : "fehler"} klein`} id="wiederherstellungstest">
                {t.wiederherstellungstest(datumMitZeit(sich.test.zeit))}
                {sich.test.ok ? "✓ " : ""}
                {sich.test.text}
              </p>
            )}
            {sich?.grund && !sich.grund.ok && <p className="meldung fehler klein">
                {t.grundsicherung(datumMitZeit(sich.grund.zeit))}
                {sich.grund.text}
              </p>}
            {sich?.zurueck && (
              <p className={`meldung ${sich.zurueck.ok ? "ok" : "fehler"} klein`}>
                {t.zurueckgesetzt(datumMitZeit(sich.zurueck.zeit))}
                {sich.zurueck.text}
              </p>
            )}
          </div>
        )}
        {ll?.archiv && (
          <>
            <h3>{t.zeitpunktTitel}</h3>
            <p className="leise klein">
              <b>{t.achtung}</b> {t.zeitpunktHilfe}
            </p>
            <ZurueckFormular frueheste={ll.aelteste ? datumMitZeit(new Date(ll.aelteste * 1000)) : null} angefordert={zurueck} />
          </>
        )}
      </section>

      <section className="panel stapel" id="backup-ziel">
        <h2>{t.zielTitel}</h2>
        <p className="leise klein">{t.zielHilfe}</p>
        {server && ziel.aktiv && (
          <div className="stapel" style={{ gap: 6 }}>
            <p className="klein">
              {t.letzteUebertragung} <b>{server.zielLetztes ? datumMitZeit(server.zielLetztes) : t.nochKeine}</b>
              {server.zielLetztesName && <span className="leise mono"> · {server.zielLetztesName}</span>}
              {server.zielAnzahl && <span className="leise">{t.backupsAmZiel(server.zielAnzahl)}</span>}
              {server.zielLaeuft && <span className="abzeichen">{t.uebertraegt}</span>}
            </p>
            {server.zielFehler && <p className="meldung fehler klein">{server.zielFehler}</p>}
            {server.zielTest && (
              <p className={`meldung ${server.zielTestOk === "1" ? "ok" : "fehler"} klein`}>
                {t.test(server.zielTestZeit ? datumMitZeit(server.zielTestZeit) : "")}
                {server.zielTest}
              </p>
            )}
            {server.zielFingerabdruck && <p className="leise klein">{t.fingerabdruck} <span className="mono">{server.zielFingerabdruck}</span></p>}
          </div>
        )}
        <BackupZielFormular
          werte={ziel}
          schluessel={server?.zielSchluessel ?? ""}
          testLaeuft={Boolean(zielTest)}
        />
        {server && ziel.aktiv && (
          <div className="stapel" id="verschluesselt" style={{ gap: 8 }}>
            <h3>{t.verschluesseltTitel}</h3>
            <p className="leise klein">
              {t.verschluesseltHilfe1} <span className="mono">{ziel.ordner}/verschluesselt</span>
              {t.verschluesseltHilfe2}
            </p>
            <p className="klein">
              {t.letzteVerschluesselt} <b>{server.resticZeit ? datumMitZeit(server.resticZeit) : t.nochKeine}</b>
              {server.resticText && <span className="leise"> · {server.resticText}</span>}
              {server.resticPruefung && <span className="leise">{t.geprueft(datumMitZeit(server.resticPruefung))}</span>}
              {server.resticLaeuft && <span className="abzeichen">{t.laeuftGerade}</span>}
            </p>
            {server.resticFehler && <p className="meldung fehler klein">{server.resticFehler}</p>}
            <ResticKnoepfe angefordert={Boolean(resticAuftrag)} />
          </div>
        )}
      </section>

      <section className="panel stapel" id="ki-kosten">
        <h2>{t.kiKosten}</h2>
        <p className="leise klein">{t.kiKostenHilfe(kosten.tutorModell)}</p>
        {kosten.monate.length === 0 ? (
          <p className="leise">{t.keineKi}</p>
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
            <h3>{t.proPerson}</h3>
            <div className="tabelle-wrap">
              <table>
                <thead>
                  <tr>
                    <th>{t.wer}</th>
                    <th className="zahl">{t.anfragen}</th>
                    <th className="zahl">{t.kosten}</th>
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
          {t.modelleEinstellen}
        </Link>
      </section>

      <section className="panel stapel">
        <h2>{t.leistung}</h2>
        <p className="leise klein">{t.leistungHilfe}</p>
        <LeistungMessen />
      </section>

      <section className="panel stapel">
        <h2>{t.banner}</h2>
        <p className="leise klein">{t.bannerHilfe}</p>
        <BannerFormular werte={banner} />
      </section>

      <section className="panel stapel">
        <h2>{t.alsNutzer}</h2>
        <p className="leise klein">
          {t.alsNutzer1} <Link href="/admin/nutzer">{t.alsNutzerLink}</Link> {t.alsNutzer2}
        </p>
      </section>
    </div>
  );
}
