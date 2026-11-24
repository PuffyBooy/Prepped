"use client";
import Auswahl from "@/components/Auswahl";
import { useActionState, useState, useTransition } from "react";
import KopierKnopf from "../einladungen/KopierKnopf";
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

type Pruefpunkt = { name: string; ok: boolean | null; text: string; ms: number };
type Leistung = { zeiten: { name: string; ms: number }[]; tabellen: { name: string; groesse: number; zeilen: number }[] };

const mb = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

/** Funktionstest auf Knopfdruck */
export function Funktionstest() {
  const [ergebnis, setErgebnis] = useState<Pruefpunkt[] | null>(null);
  const [laeuft, starten] = useTransition();
  return (
    <div className="stapel" style={{ gap: 10 }}>
      <button type="button" className="knopf" style={{ justifySelf: "start" }} disabled={laeuft} onClick={() => starten(async () => setErgebnis(await funktionstestAktion()))}>
        {laeuft ? "Prüft …" : "Funktionstest starten"}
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
  return (
    <div className="stapel" style={{ gap: 10 }}>
      <button type="button" className="knopf geist" style={{ justifySelf: "start" }} disabled={laeuft} onClick={() => starten(async () => setL(await leistungAktion()))}>
        {laeuft ? "Misst …" : "Leistung messen"}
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
                <th>Tabelle</th>
                <th className="zahl">Zeilen</th>
                <th className="zahl">Größe</th>
              </tr>
            </thead>
            <tbody>
              {l.tabellen.map((t) => (
                <tr key={t.name}>
                  <td className="mono klein">{t.name}</td>
                  <td className="zahl">{t.zeilen.toLocaleString("de-AT")}</td>
                  <td className="zahl">{mb(t.groesse)}</td>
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
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <button type="button" className="knopf geist" style={{ justifySelf: "start" }} disabled={laeuft || angefordert} onClick={() => starten(async () => setE(await backupAnfordernAktion()))}>
        {angefordert ? "Backup ist angefordert …" : "Backup jetzt machen"}
      </button>
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{e.text}</p>}
    </div>
  );
}

/** Datenbank-Sicherung anfordern; ist sie bereit, erscheint der Download-Link */
export function BackupDownload({ angefordert, datei }: { angefordert: boolean; datei: { name: string; groesse: string; zeit: string } | null }) {
  const [e, setE] = useState<Ergebnis | null>(null);
  const [laeuft, starten] = useTransition();
  return (
    <div className="stapel" style={{ gap: 8 }}>
      {datei && (
        <p className="reihe klein" style={{ gap: 10 }}>
          <a className="knopf klein" href={`/api/admin/backup?name=${encodeURIComponent(datei.name)}`} download>
            ⬇ Datenbank herunterladen
          </a>
          <span className="leise">
            {datei.name} · {datei.groesse} · bereit seit {datei.zeit} (wird nach 24 Std. gelöscht)
          </span>
        </p>
      )}
      <button type="button" className="knopf geist" style={{ justifySelf: "start" }} disabled={laeuft || angefordert} onClick={() => starten(async () => setE(await backupDownloadAktion()))}>
        {angefordert ? "Wird vorbereitet …" : datei ? "Neue Sicherung zum Herunterladen" : "Sicherung zum Herunterladen vorbereiten"}
      </button>
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{e.text}</p>}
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
  const befehl = schluessel
    ? `mkdir -p ~/.ssh && chmod 700 ~/.ssh && echo 'restrict ${schluessel}' >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys`
    : "";
  return (
    <div className="stapel" style={{ gap: 14 }}>
      <div className="stapel" style={{ gap: 6 }}>
        <b className="klein">1. Schlüssel beim Zielserver eintragen</b>
        {schluessel ? (
          <>
            <p className="leise klein">
              Melde dich einmal am Zielserver an (als der Benutzer, der die Backups bekommen soll) und führe diese Zeile aus. Der Schlüssel darf dann nur Dateien
              kopieren – keine Weiterleitungen, kein Terminal.
            </p>
            <pre className="mono klein befehl-kasten">{befehl}</pre>
            <div className="reihe" style={{ gap: 8 }}>
              <KopierKnopf text={befehl} beschriftung="Befehl kopieren" />
              <KopierKnopf text={schluessel} beschriftung="Nur Schlüssel kopieren" />
            </div>
          </>
        ) : (
          <p className="meldung fehler klein">
            Der Server hat noch keinen Schlüssel gemeldet. Er entsteht beim nächsten automatischen Update (alle 2 Minuten) – dafür muss das automatische Update
            eingerichtet sein und auf dem Server ssh-keygen vorhanden sein.
          </p>
        )}
      </div>
      <form
        className="stapel"
        style={{ gap: 10 }}
        onSubmit={(ev) => {
          ev.preventDefault();
          const daten = new FormData(ev.currentTarget);
          speichern(async () => setE(await backupZielSpeichernAktion(null, daten)));
        }}
      >
        <b className="klein">2. Zielserver eintragen</b>
        <div className="formular-raster" style={{ alignItems: "start" }}>
          <div className="feld">
            <label htmlFor="z-host">Adresse (Name oder IP)</label>
            <input className="eingabe" id="z-host" name="host" defaultValue={werte.host} placeholder="backup.example.at" required autoComplete="off" />
          </div>
          <div className="feld">
            <label htmlFor="z-nutzer">Benutzer am Zielserver</label>
            <input className="eingabe" id="z-nutzer" name="nutzer" defaultValue={werte.nutzer} placeholder="ubuntu" required autoComplete="off" />
          </div>
          <div className="feld">
            <label htmlFor="z-port">SSH-Port</label>
            <input className="eingabe" id="z-port" name="port" type="number" min={1} max={65535} defaultValue={werte.port} required />
          </div>
          <div className="feld">
            <label htmlFor="z-ordner">Ordner am Zielserver</label>
            <input className="eingabe" id="z-ordner" name="ordner" defaultValue={werte.ordner} required autoComplete="off" />
            <span className="leise klein">ohne / am Anfang = im Home-Ordner des Benutzers</span>
          </div>
          <div className="feld">
            <label htmlFor="z-behalten">So viele Backups dort behalten</label>
            <input className="eingabe" id="z-behalten" name="behalten" type="number" min={1} max={365} defaultValue={werte.behalten} required />
          </div>
        </div>
        <label className="haken">
          <input type="checkbox" name="aktiv" value="ja" defaultChecked={werte.aktiv} />
          <span>
            <b>Eingeschaltet</b> <span className="leise klein">– jedes neue Backup wird automatisch dorthin kopiert</span>
          </span>
        </label>
        <label className="haken">
          <input type="checkbox" name="verschluesselt" value="ja" defaultChecked={werte.verschluesselt} />
          <span>
            <b>Zusätzlich verschlüsselt, nur Änderungen</b>{" "}
            <span className="leise klein">– stündlich Dateien und Datenbank-Änderungen mit restic (empfohlen; braucht am Zielserver nichts extra)</span>
          </span>
        </label>
        {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{e.text}</p>}
        <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
          Speichern
        </button>
      </form>
      {werte.aktiv && (
        <div className="reihe" style={{ gap: 8 }}>
          <button type="button" className="knopf geist" disabled={testet || testLaeuft} onClick={() => starten(async () => setT(await backupZielTestAktion(false)))}>
            {testLaeuft ? "Test läuft …" : "Verbindung testen"}
          </button>
          <button
            type="button"
            className="knopf geist klein"
            disabled={testet || testLaeuft}
            title="Nur nötig, wenn der Zielserver neu installiert wurde und sich deshalb anders ausweist."
            onClick={() => {
              if (confirm("Zielserver neu kennenlernen? Nur machen, wenn du den Zielserver neu installiert hast – sonst könnte ein fremder Server dazwischen sein.")) starten(async () => setT(await backupZielTestAktion(true)));
            }}
          >
            Zielserver neu kennenlernen
          </button>
        </div>
      )}
      {t && <p className={`meldung ${t.ok ? "ok" : "fehler"} klein`}>{t.text}</p>}
    </div>
  );
}

/** Wie lange / wie oft die Backups hier am Server bleiben (scripts/backup.sh) */
export function BackupAufhebenFormular({ werte, zweiterServer }: { werte: { dbTage: number; dateien: string }; zweiterServer: boolean }) {
  const [e, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(backupAufhebenAktion, null);
  const [dateien, setDateien] = useState(werte.dateien);
  return (
    <form action={aktion} className="stapel" style={{ gap: 10 }} id="aufheben">
      <div className="formular-raster" style={{ alignItems: "start" }}>
        <div className="feld">
          <label htmlFor="a-dateien">Kopien der hochgeladenen Dateien hier am Server</label>
          <Auswahl className="eingabe" id="a-dateien" name="dateien" value={dateien} onChange={(ev) => setDateien(ev.target.value)}>
            <option value="auto">Automatisch (empfohlen)</option>
            <option value="1">Immer eine Kopie</option>
            <option value="3">Drei Kopien</option>
            <option value="0">Keine Kopie hier</option>
          </Auswahl>
          <span className="leise klein">
            {dateien === "auto"
              ? "Eine Kopie – keine, solange die verschlüsselte Sicherung auf dem zweiten Server klappt (die hat schon alle Dateien)."
              : dateien === "3"
                ? "Braucht dreimal so viel Platz wie alle Dateien zusammen."
                : dateien === "0"
                  ? "Die Dateien sind dann nur noch auf dem zweiten Server gesichert."
                  : "Die neueste Kopie bleibt, ältere werden gelöscht."}
          </span>
        </div>
        <div className="feld">
          <label htmlFor="a-tage">Datenbank-Backups aufheben (Tage)</label>
          <input className="eingabe" id="a-tage" name="dbTage" type="number" min={1} max={365} defaultValue={werte.dbTage} required />
          <span className="leise klein">Klein (meist ein paar MB) – ältere werden gelöscht.</span>
        </div>
      </div>
      {dateien === "0" && !zweiterServer && (
        <p className="meldung fehler klein">Achtung: Es ist kein zweiter Server eingerichtet. Ohne Kopie hier sind die hochgeladenen Dateien dann gar nicht gesichert.</p>
      )}
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{e.text}</p>}
      <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
        Speichern
      </button>
    </form>
  );
}

export function BannerFormular({ werte }: { werte: { text: string; art: string; bis: string | null } }) {
  const [e, aktion, laeuft] = useActionState<Ergebnis | null, FormData>(bannerSpeichernAktion, null);
  return (
    <form action={aktion} className="stapel" style={{ gap: 10 }}>
      <div className="feld">
        <label htmlFor="b-text">Hinweis für alle (leer = kein Banner)</label>
        <input className="eingabe" id="b-text" name="text" defaultValue={werte.text} maxLength={300} placeholder="z. B. Am Samstag 18–19 Uhr Wartung – die Seite ist kurz nicht erreichbar." />
      </div>
      <div className="formular-raster">
        <div className="feld">
          <label htmlFor="b-art">Art</label>
          <Auswahl className="eingabe" id="b-art" name="art" defaultValue={werte.art}>
            <option value="info">Info</option>
            <option value="warnung">Warnung (rot)</option>
          </Auswahl>
        </div>
        <div className="feld">
          <label htmlFor="b-bis">Anzeigen bis (optional)</label>
          <input className="eingabe" id="b-bis" name="bis" type="date" defaultValue={werte.bis ?? ""} />
        </div>
      </div>
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{e.text}</p>}
      <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
        Speichern
      </button>
    </form>
  );
}
