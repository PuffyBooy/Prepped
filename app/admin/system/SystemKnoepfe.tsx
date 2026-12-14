"use client";
import Auswahl from "@/components/Auswahl";
import { useActionState, useState, useTransition } from "react";
import KopierKnopf from "../einladungen/KopierKnopf";
import { GrosserDownload, useGrosseAktion } from "@/components/GrosseAktion";
import {
  backupAnfordernAktion,
  backupAufhebenAktion,
  backupDownloadAktion,
  backupZielSpeichernAktion,
  backupZielTestAktion,
  bannerSpeichernAktion,
  funktionstestAktion,
  leistungAktion,
  type Ergebnis,
} from "../aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

type Pruefpunkt = { name: string; ok: boolean | null; text: string; ms: number };
type Leistung = { zeiten: { name: string; ms: number }[]; tabellen: { name: string; groesse: number; zeilen: number }[] };

const mb = (b: number, komma = ",") => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1).replace(".", komma)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

/** Funktionstest auf Knopfdruck */
export function Funktionstest() {
  const [ergebnis, setErgebnis] = useState<Pruefpunkt[] | null>(null);
  const [laeuft, starten] = useTransition();
  const t = TEXTE[useSprache()];
  return (
    <div className="stapel" style={{ gap: 10 }}>
      <button type="button" className="knopf" style={{ justifySelf: "start" }} disabled={laeuft} onClick={() => starten(async () => setErgebnis(await funktionstestAktion()))}>
        {laeuft ? t.prueft : t.funktionstestStarten}
      </button>
      {ergebnis && (
        <ul className="pruef-liste">
          {ergebnis.map((p) => (
            <li key={p.name} className={p.ok === false ? "fehler" : p.ok ? "gut" : "aus"}>
              <span aria-hidden>{p.ok === false ? "✗" : p.ok ? "✓" : "–"}</span>
              <b>{p.name}</b>
              <span className="klein">{p.text}</span>
              <span className="leise klein mono">{p.ms} ms</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Leistung messen: wie lange typische Abfragen dauern, größte Tabellen */
export function LeistungMessen() {
  const [l, setL] = useState<Leistung | null>(null);
  const [laeuft, starten] = useTransition();
  const tx = TEXTE[useSprache()];
  return (
    <div className="stapel" style={{ gap: 10 }}>
      <button type="button" className="knopf geist" style={{ justifySelf: "start" }} disabled={laeuft} onClick={() => starten(async () => setL(await leistungAktion()))}>
        {laeuft ? tx.misst : tx.leistungMessen}
      </button>
      {l && (
        <div className="formular-raster" style={{ alignItems: "start" }}>
          <table>
            <tbody>
              {l.zeiten.map((z) => (
                <tr key={z.name}>
                  <td className="klein">{z.name}</td>
                  <td className={`zahl mono ${z.ms > 500 ? "warn-text" : ""}`}>{z.ms} ms</td>
                </tr>
              ))}
            </tbody>
          </table>
          <table>
            <thead>
              <tr>
                <th>{tx.tabelle}</th>
                <th className="zahl">{tx.zeilen}</th>
                <th className="zahl">{tx.groesse}</th>
              </tr>
            </thead>
            <tbody>
              {l.tabellen.map((t) => (
                <tr key={t.name}>
                  <td className="mono klein">{t.name}</td>
                  <td className="zahl">{tx.zahl(t.zeilen)}</td>
                  <td className="zahl">{mb(t.groesse, tx.komma)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function BackupKnopf({ angefordert }: { angefordert: boolean }) {
  const [e, setE] = useState<Ergebnis | null>(null);
  const [laeuft, starten] = useTransition();
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <button type="button" className="knopf geist" style={{ justifySelf: "start" }} disabled={laeuft || angefordert} onClick={() => starten(async () => setE(await backupAnfordernAktion()))}>
        {angefordert ? t.backupAngefordert : t.backupJetzt}
      </button>
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{m(e.text)}</p>}
    </div>
  );
}

/** Datenbank-Sicherung anfordern; ist sie bereit, erscheint der Download-Link */
export function BackupDownload({ angefordert, datei }: { angefordert: boolean; datei: { name: string; groesse: string; zeit: string } | null }) {
  const [e, setE] = useState<Ergebnis | null>(null);
  const [laeuft, starten] = useTransition();
  // die ganze Datenbank = große Aktion: Pflicht-2FA (lib/grosse-aktion.ts) – fürs Vorbereiten und fürs Herunterladen
  const bestaetigt = useGrosseAktion();
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <div className="stapel" style={{ gap: 8 }}>
      {datei && (
        <p className="reihe klein" style={{ gap: 10 }}>
          <GrosserDownload className="knopf klein" href={`/api/admin/backup?name=${encodeURIComponent(datei.name)}`}>
            {t.dbHerunterladen}
          </GrosserDownload>
          <span className="leise">
            {t.bereitSeit(datei.name, datei.groesse, datei.zeit)}
          </span>
        </p>
      )}
      <button type="button" className="knopf geist" style={{ justifySelf: "start" }} disabled={laeuft || angefordert} onClick={() => starten(async () => {
            const r = await bestaetigt(() => backupDownloadAktion());
            if (r) setE(r);
          })}>
        {angefordert ? t.wirdVorbereitet : datei ? t.neueSicherung : t.sicherungVorbereiten}
      </button>
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{m(e.text)}</p>}
    </div>
  );
}

type Ziel = { aktiv: boolean; host: string; port: number; nutzer: string; ordner: string; behalten: number; verschluesselt: boolean };

/** Backup per SSH auf einen zweiten Server: Einstellungen, Schlüssel zum Eintragen, Test */
export function BackupZielFormular({ werte, schluessel, testLaeuft }: { werte: Ziel; schluessel: string; testLaeuft: boolean }) {
  // kein <form action>: das würde nach einer Fehlermeldung alle Felder leeren
  const [e, setE] = useState<Ergebnis | null>(null);
  const [laeuft, speichern] = useTransition();
  const [t, setT] = useState<Ergebnis | null>(null);
  const [testet, starten] = useTransition();
  // Ziel speichern und neuen Server kennenlernen = große Aktionen: Pflicht-2FA (lib/grosse-aktion.ts)
  const bestaetigt = useGrosseAktion();
  const tx = TEXTE[useSprache()];
  const m = useMeldung();
  const befehl = schluessel
    ? `mkdir -p ~/.ssh && chmod 700 ~/.ssh && echo 'restrict ${schluessel}' >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys`
    : "";
  return (
    <div className="stapel" style={{ gap: 14 }}>
      <div className="stapel" style={{ gap: 6 }}>
        <b className="klein">{tx.schritt1}</b>
        {schluessel ? (
          <>
            <p className="leise klein">{tx.schritt1Hilfe}</p>
            <pre className="mono klein befehl-kasten">{befehl}</pre>
            <div className="reihe" style={{ gap: 8 }}>
              <KopierKnopf text={befehl} beschriftung={tx.befehlKopieren} />
              <KopierKnopf text={schluessel} beschriftung={tx.nurSchluessel} />
            </div>
          </>
        ) : (
          <p className="meldung fehler klein">{tx.keinSchluessel}</p>
        )}
      </div>
      <form
        className="stapel"
        style={{ gap: 10 }}
        onSubmit={(ev) => {
          ev.preventDefault();
          const daten = new FormData(ev.currentTarget);
          speichern(async () => {
            const r = await bestaetigt(() => backupZielSpeichernAktion(null, daten));
            if (r) setE(r);
          });
        }}
      >
        <b className="klein">{tx.schritt2}</b>
        <div className="formular-raster" style={{ alignItems: "start" }}>
          <div className="feld">
            <label htmlFor="z-host">{tx.zHost}</label>
            <input className="eingabe" id="z-host" name="host" defaultValue={werte.host} placeholder="backup.example.at" required autoComplete="off" />
          </div>
          <div className="feld">
            <label htmlFor="z-nutzer">{tx.zNutzer}</label>
            <input className="eingabe" id="z-nutzer" name="nutzer" defaultValue={werte.nutzer} placeholder="ubuntu" required autoComplete="off" />
          </div>
          <div className="feld">
            <label htmlFor="z-port">{tx.zPort}</label>
            <input className="eingabe" id="z-port" name="port" type="number" min={1} max={65535} defaultValue={werte.port} required />
          </div>
          <div className="feld">
            <label htmlFor="z-ordner">{tx.zOrdner}</label>
            <input className="eingabe" id="z-ordner" name="ordner" defaultValue={werte.ordner} required autoComplete="off" />
            <span className="leise klein">{tx.zOrdnerHilfe}</span>
          </div>
          <div className="feld">
            <label htmlFor="z-behalten">{tx.zBehalten}</label>
            <input className="eingabe" id="z-behalten" name="behalten" type="number" min={1} max={365} defaultValue={werte.behalten} required />
          </div>
        </div>
        <label className="haken">
          <input type="checkbox" name="aktiv" value="ja" defaultChecked={werte.aktiv} />
          <span>
            <b>{tx.eingeschaltet}</b> <span className="leise klein">{tx.eingeschaltetHilfe}</span>
          </span>
        </label>
        <label className="haken">
          <input type="checkbox" name="verschluesselt" value="ja" defaultChecked={werte.verschluesselt} />
          <span>
            <b>{tx.zusaetzlich}</b> <span className="leise klein">{tx.zusaetzlichHilfe}</span>
          </span>
        </label>
        {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{m(e.text)}</p>}
        <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
          {tx.speichern}
        </button>
      </form>
      {werte.aktiv && (
        <div className="reihe" style={{ gap: 8 }}>
          <button type="button" className="knopf geist" disabled={testet || testLaeuft} onClick={() => starten(async () => setT(await backupZielTestAktion(false)))}>
            {testLaeuft ? tx.testLaeuft : tx.verbindungTesten}
          </button>
          <button
            type="button"
            className="knopf geist klein"
            disabled={testet || testLaeuft}
            title={tx.neuKennenlernenTitel}
            onClick={() => {
              if (confirm(tx.neuKennenlernenFrage)) starten(async () => {
                  const r = await bestaetigt(() => backupZielTestAktion(true));
                  if (r) setT(r);
                });
            }}
          >
            {tx.neuKennenlernen}
          </button>
        </div>
      )}
      {t && <p className={`meldung ${t.ok ? "ok" : "fehler"} klein`}>{m(t.text)}</p>}
    </div>
  );
}

/** Wie lange / wie oft die Backups hier am Server bleiben (scripts/backup.sh) */
export function BackupAufhebenFormular({ werte, zweiterServer }: { werte: { dbTage: number; dateien: string }; zweiterServer: boolean }) {
  // weniger aufheben löscht alte Backups = große Aktion: Pflicht-2FA (lib/grosse-aktion.ts)
  const bestaetigt = useGrosseAktion();
  const [e, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(async (v, f) => (await bestaetigt(() => backupAufhebenAktion(v, f))) ?? v, null);
  const [dateien, setDateien] = useState(werte.dateien);
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <form action={aktion} className="stapel" style={{ gap: 10 }} id="aufheben">
      <div className="formular-raster" style={{ alignItems: "start" }}>
        <div className="feld">
          <label htmlFor="a-dateien">{t.aDateien}</label>
          <Auswahl className="eingabe" id="a-dateien" name="dateien" value={dateien} onChange={(ev) => setDateien(ev.target.value)}>
            <option value="auto">{t.aAuto}</option>
            <option value="1">{t.aEine}</option>
            <option value="3">{t.aDrei}</option>
            <option value="0">{t.aKeine}</option>
          </Auswahl>
          <span className="leise klein">
            {dateien === "auto"
              ? t.aAutoHilfe
              : dateien === "3"
                ? t.aDreiHilfe
                : dateien === "0"
                  ? t.aKeineHilfe
                  : t.aEineHilfe}
          </span>
        </div>
        <div className="feld">
          <label htmlFor="a-tage">{t.aTage}</label>
          <input className="eingabe" id="a-tage" name="dbTage" type="number" min={1} max={365} defaultValue={werte.dbTage} required />
          <span className="leise klein">{t.aTageHilfe}</span>
        </div>
      </div>
      {dateien === "0" && !zweiterServer && (
        <p className="meldung fehler klein">{t.aWarnung}</p>
      )}
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{m(e.text)}</p>}
      <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
        {t.speichern}
      </button>
    </form>
  );
}

export function BannerFormular({ werte }: { werte: { text: string; art: string; bis: string | null } }) {
  const [e, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(bannerSpeichernAktion, null);
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <form action={aktion} className="stapel" style={{ gap: 10 }}>
      <div className="feld">
        <label htmlFor="b-text">{t.bText}</label>
        <input className="eingabe" id="b-text" name="text" defaultValue={werte.text} maxLength={300} placeholder={t.bPlatz} />
      </div>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="b-art">{t.bArt}</label>
          <Auswahl className="eingabe" id="b-art" name="art" defaultValue={werte.art}>
            <option value="info">{t.bInfo}</option>
            <option value="warnung">{t.bWarnung}</option>
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="b-bis">{t.bBis}</label>
          <input className="eingabe" id="b-bis" name="bis" type="date" defaultValue={werte.bis ?? ""} />
        </div>
      </div>
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{m(e.text)}</p>}
      <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
        {t.speichern}
      </button>
    </form>
  );
}
