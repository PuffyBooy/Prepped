"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { schuljahrWechselnAktion, type Ergebnis } from "./aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./sprachtexte";

/** Neues Schuljahr: Klasse umbenennen (8a → 9a), Schuljahr setzen, alte Blätter archivieren. Schüler bleiben in der Klasse. */
export default function SchuljahrWechsel({ klasseId, name, schuljahr }: { klasseId: number; name: string; schuljahr: string }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [e, setE] = useState<Ergebnis | null>(null);
  const t = TEXTE[useSprache()].schuljahr;
  const m = useMeldung();
  const vorschlag = name.replace(/^(\d+)/, (z) => String(Number(z) + 1));
  const jahr = schuljahr.replace(/^(\d{4})\/(\d{2})$/, (_, a: string, b: string) => `${Number(a) + 1}/${String(Number(b) + 1).padStart(2, "0")}`);
  return (
    <details className="panel aufklapp-panel">
      <summary>
        <b>{t.titel}</b> <span className="leise klein">{t.unter}</span>
      </summary>
      <form
        className="stapel"
        style={{ marginTop: 12 }}
        onSubmit={(ev) => {
          ev.preventDefault();
          const d = new FormData(ev.currentTarget);
          if (!window.confirm(t.frage)) return;
          starten(async () => {
            setE(await schuljahrWechselnAktion(klasseId, String(d.get("name")), String(d.get("schuljahr")), d.get("archivieren") === "ja"));
            router.refresh();
          });
        }}
      >
        <div className="formular-raster">
          <div className="feld">
            <label htmlFor="sj-name">{t.neuerName}</label>
            <input className="eingabe" id="sj-name" name="name" defaultValue={vorschlag} maxLength={40} required />
          </div>
          <div className="feld">
            <label htmlFor="sj-jahr">{t.schuljahr}</label>
            <input className="eingabe" id="sj-jahr" name="schuljahr" defaultValue={jahr} maxLength={20} />
          </div>
        </div>
        <label className="haken">
          <input type="checkbox" name="archivieren" value="ja" defaultChecked /> {t.archivieren}
        </label>
        <div className="reihe">
          <button className="knopf" type="submit" disabled={laeuft}>
            {t.wechseln}
          </button>
        </div>
        {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{m(e.text)}</p>}
      </form>
    </details>
  );
}
