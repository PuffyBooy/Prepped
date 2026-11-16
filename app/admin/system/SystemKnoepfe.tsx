"use client";
import { useActionState, useState, useTransition } from "react";
import { backupAnfordernAktion, bannerSpeichernAktion, funktionstestAktion, leistungAktion, type Ergebnis } from "../aktionen";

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
          <select className="eingabe" id="b-art" name="art" defaultValue={werte.art}>
            <option value="info">Info</option>
            <option value="warnung">Warnung (rot)</option>
          </select>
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
