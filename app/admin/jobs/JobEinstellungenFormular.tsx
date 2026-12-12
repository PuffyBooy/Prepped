"use client";
import { useActionState } from "react";
import Auswahl from "@/components/Auswahl";
import { jobEinstellungenAktion } from "./aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

type Art = { id: string; name: string; minuten: number; standard: number };

/** Gleichzeitig laufende Jobs und Zeitlimit je Art (lib/job-einstellungen.ts) */
export default function JobEinstellungenFormular({
  gesamt,
  gespeichert,
  vorgabe,
  grenzen,
  arten,
}: {
  gesamt: number;
  gespeichert: boolean;
  vorgabe: number;
  grenzen: { min: number; max: number; minutenMin: number; minutenMax: number };
  arten: Art[];
}) {
  const [e, aktion, laeuft] = useActionState(jobEinstellungenAktion, null);
  const t = TEXTE[useSprache()];
  const m = useMeldung();
  return (
    <form action={aktion} className="stapel" style={{ gap: 10 }}>
      <div className="feld">
        <label htmlFor="j-gesamt">{t.gleichzeitigHoechstens}</label>
        <Auswahl className="eingabe" id="j-gesamt" name="gesamt" defaultValue={gespeichert ? String(gesamt) : ""} style={{ maxWidth: 260 }}>
          <option value="">{t.vorgabe(vorgabe)}</option>
          {Array.from({ length: grenzen.max - grenzen.min + 1 }, (_, i) => grenzen.min + i).map((n) => (
            <option key={n} value={n}>
              {t.jobs(n)}
            </option>
          ))}
        </Auswahl>
        <span className="hilfe">{t.gleichzeitigHilfe}</span>
      </div>
      <div className="tabelle-wrap">
        <table>
          <thead>
            <tr>
              <th>{t.art}</th>
              <th>{t.zeitlimit}</th>
            </tr>
          </thead>
          <tbody>
            {arten.map((a) => (
              <tr key={a.id}>
                <td>
                  <label htmlFor={`j-min-${a.id}`}>{a.name}</label>
                </td>
                <td style={{ whiteSpace: "nowrap" }}>
                  <input
                    className="eingabe"
                    id={`j-min-${a.id}`}
                    name={`min-${a.id}`}
                    type="number"
                    min={grenzen.minutenMin}
                    max={grenzen.minutenMax}
                    step={1}
                    defaultValue={a.minuten}
                    required
                    style={{ width: 90 }}
                  />{" "}
                  <span className="leise klein">{t.standard(a.standard)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="leise klein" style={{ margin: 0 }}>
        {t.zeitlimitHilfe}
      </p>
      <button className="knopf" type="submit" disabled={laeuft} style={{ justifySelf: "start" }}>
        {t.speichern}
      </button>
      {e && <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`}>{m(e.text)}</p>}
    </form>
  );
}
