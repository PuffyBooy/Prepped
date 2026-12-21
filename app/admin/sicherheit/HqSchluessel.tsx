"use client";
import { useState, useTransition } from "react";
import { useGrosseAktion } from "@/components/GrosseAktion";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { hqSchluesselAusstellenAktion, hqSchluesselSperrenAktion } from "./aktionen";
import { TEXTE } from "./texte";

export type SchluesselAnzeige = { id: number; name: string; praefix: string; erstellt: string; benutzt: string; gesperrt: boolean };

/** Admin → Sicherheit: Schlüssel fürs HQ ausstellen (Klartext nur einmal), sperren, Liste mit „zuletzt benutzt“ */
export default function HqSchluessel({ liste }: { liste: SchluesselAnzeige[] }) {
  const [e, setE] = useState<{ ok: boolean; text: string } | null>(null);
  const [neu, setNeu] = useState<string | null>(null);
  const [sicher, setSicher] = useState<number | null>(null);
  const [laeuft, starten] = useTransition();
  // große Aktion: Pflicht-2FA (lib/grosse-aktion.ts)
  const bestaetigt = useGrosseAktion();
  const t = TEXTE[useSprache()];
  const m = useMeldung();

  return (
    <div className="stapel" style={{ gap: 12 }}>
      {neu && (
        <div className="meldung ok stapel" style={{ gap: 6 }} role="status" data-test="hq-schluessel-neu">
          <b>{t.hqNeuTitel}</b>
          <code className="klein" style={{ wordBreak: "break-all", userSelect: "all" }} data-test="hq-schluessel-klartext">
            {neu}
          </code>
          <span className="klein">{t.hqNeuHinweis}</span>
          <button type="button" className="knopf geist" onClick={() => setNeu(null)}>
            {t.hqNeuFertig}
          </button>
        </div>
      )}

      {liste.length === 0 ? (
        <p className="leise klein">{t.hqLeer}</p>
      ) : (
        <div className="tabelle-wrap">
          <table data-test="hq-schluessel-liste">
            <thead>
              <tr>
                <th>{t.hqName}</th>
                <th>{t.hqAnfang}</th>
                <th>{t.hqAusgestellt}</th>
                <th>{t.hqBenutzt}</th>
                <th>{t.hqStatus}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {liste.map((s) => (
                <tr key={s.id} data-schluessel={s.id}>
                  <td>{s.name}</td>
                  <td>
                    <code>{s.praefix}…</code>
                  </td>
                  <td>{s.erstellt}</td>
                  <td>{s.benutzt || t.hqNie}</td>
                  <td>{s.gesperrt ? t.hqGesperrt : t.hqAktiv}</td>
                  <td>
                    {!s.gesperrt &&
                      (sicher === s.id ? (
                        <span className="reihe" style={{ gap: 6 }}>
                          <button
                            type="button"
                            className="knopf"
                            disabled={laeuft}
                            data-test="hq-sperren-ja"
                            onClick={() =>
                              starten(async () => {
                                const r = await bestaetigt(() => hqSchluesselSperrenAktion(s.id));
                                if (r) setE(r);
                                setSicher(null);
                              })
                            }
                          >
                            {t.hqSperrenJa}
                          </button>
                          <button type="button" className="knopf geist" onClick={() => setSicher(null)}>
                            {t.hqAbbrechen}
                          </button>
                        </span>
                      ) : (
                        <button type="button" className="knopf geist" data-test="hq-sperren" onClick={() => setSicher(s.id)}>
                          {t.hqSperren}
                        </button>
                      ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {sicher !== null && <p className="meldung klein">{t.hqSperrenFrage}</p>}

      <form
        className="reihe"
        style={{ alignItems: "end" }}
        onSubmit={(ev) => {
          ev.preventDefault();
          const form = ev.currentTarget;
          const name = String(new FormData(form).get("name") ?? "");
          starten(async () => {
            const r = await bestaetigt(() => hqSchluesselAusstellenAktion(name));
            if (!r) return;
            setE({ ok: r.ok, text: r.text });
            if (r.ok && r.schluessel) {
              setNeu(r.schluessel);
              form.reset();
            }
          });
        }}
      >
        <div className="feld" style={{ margin: 0 }}>
          <label htmlFor="hq-schluessel-name">{t.hqNameFeld}</label>
          <input className="eingabe" id="hq-schluessel-name" name="name" autoComplete="off" required minLength={2} maxLength={60} style={{ width: 220 }} />
        </div>
        <button className="knopf geist" type="submit" disabled={laeuft} data-test="hq-ausstellen">
          {t.hqAusstellen}
        </button>
      </form>
      {e && (
        <p className={`meldung ${e.ok ? "ok" : "fehler"} klein`} role="status">
          {m(e.text)}
        </p>
      )}
    </div>
  );
}
