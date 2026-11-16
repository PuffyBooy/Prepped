"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { schuljahrWechselnAktion, type Ergebnis } from "./aktionen";

/** Neues Schuljahr: Klasse umbenennen (8a → 9a), Schuljahr setzen, alte Blätter archivieren. Schüler bleiben in der Klasse. */
export default function SchuljahrWechsel({ klasseId, name, schuljahr }: { klasseId: number; name: string; schuljahr: string }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [e, setE] = useState<Ergebnis | null>(null);
  const vorschlag = name.replace(/^(\d+)/, (z) => String(Number(z) + 1));
  const jahr = schuljahr.replace(/^(\d{4})\/(\d{2})$/, (_, a: string, b: string) => `${Number(a) + 1}/${String(Number(b) + 1).padStart(2, "0")}`);
  return (
    <details className="panel aufklapp-panel">
      <summary>
        <b>Neues Schuljahr</b> <span className="leise klein">– Klasse umbenennen, alte Aufgabenblätter archivieren</span>
      </summary>
      <form
        className="stapel"
        style={{ marginTop: 12 }}
        onSubmit={(ev) => {
          ev.preventDefault();
          const d = new FormData(ev.currentTarget);
          if (!window.confirm("Schuljahr wechseln? Die Schüler bleiben in der Klasse.")) return;
          starten(async () => {
            setE(await schuljahrWechselnAktion(klasseId, String(d.get("name")), String(d.get("schuljahr")), d.get("archivieren") === "ja"));
            router.refresh();
          });
        }}
      >
        <div className="formular-raster">
          <div className="feld">
            <label htmlFor="sj-name">Neuer Name</label>
            <input className="eingabe" id="sj-name" name="name" defaultValue={vorschlag} maxLength={40} required />
          </div>
          <div className="feld">
            <label htmlFor="sj-jahr">Schuljahr</label>
            <input className="eingabe" id="sj-jahr" name="schuljahr" defaultValue={jahr} maxLength={20} />
          </div>
        </div>
        <label className="haken">
          <input type="checkbox" name="archivieren" value="ja" defaultChecked /> Bisherige Aufgabenblätter archivieren
        </label>
        <div className="reihe">
          <button className="knopf" type="submit" disabled={laeuft}>
            Schuljahr wechseln
          </button>
        </div>
        {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{e.text}</p>}
      </form>
    </details>
  );
}
