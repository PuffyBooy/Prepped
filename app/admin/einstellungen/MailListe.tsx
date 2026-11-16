"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { mailErneutAktion } from "../aktionen";

export type MailZeile = { id: number; an: string; betreff: string; art: string; erstellt: string; gesendet: string | null; versuche: number; fehler: string };

/** Die letzten Mails mit Status; fehlgeschlagene lassen sich nochmal schicken. */
export default function MailListe({ mails }: { mails: MailZeile[] }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  if (!mails.length) return <p className="leise klein">Noch keine Mails verschickt.</p>;
  return (
    <div className="tabelle-wrap">
      <table>
        <thead>
          <tr>
            <th>Wann</th>
            <th>An</th>
            <th>Betreff</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {mails.map((m) => (
            <tr key={m.id}>
              <td className="klein">{m.erstellt}</td>
              <td className="klein mono">{m.an}</td>
              <td className="klein">{m.betreff}</td>
              <td className="klein">
                {m.gesendet ? (
                  <span className="abzeichen gruen">verschickt</span>
                ) : m.versuche >= 5 ? (
                  <span className="stapel" style={{ gap: 4 }}>
                    <span className="abzeichen" title={m.fehler} style={{ background: "var(--warn-soft)", color: "var(--warn)" }}>
                      fehlgeschlagen
                    </span>
                    <button
                      type="button"
                      className="knopf geist klein"
                      disabled={laeuft}
                      onClick={() =>
                        starten(async () => {
                          await mailErneutAktion(m.id);
                          router.refresh();
                        })
                      }
                    >
                      Nochmal
                    </button>
                  </span>
                ) : (
                  <span className="abzeichen grau" title={m.fehler || undefined}>
                    {m.versuche ? `wartet (Versuch ${m.versuche + 1})` : "wartet"}
                  </span>
                )}
                {m.fehler && !m.gesendet && <div className="leise" style={{ fontSize: 12, maxWidth: 260 }}>{m.fehler}</div>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
