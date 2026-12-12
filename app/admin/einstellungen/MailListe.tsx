"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { mailErneutAktion } from "../aktionen";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

export type MailZeile = { id: number; an: string; betreff: string; art: string; erstellt: string; gesendet: string | null; versuche: number; fehler: string };

/** Die letzten Mails mit Status; fehlgeschlagene lassen sich nochmal schicken. */
export default function MailListe({ mails }: { mails: MailZeile[] }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const t = TEXTE[useSprache()];
  if (!mails.length) return <p className="leise klein">{t.keineMails}</p>;
  return (
    <div className="tabelle-wrap">
      <table>
        <thead>
          <tr>
            <th>{t.wann}</th>
            <th>{t.an}</th>
            <th>{t.betreff}</th>
            <th>{t.status}</th>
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
                  <span className="abzeichen gruen">{t.verschickt}</span>
                ) : m.versuche >= 5 ? (
                  <span className="stapel" style={{ gap: 4 }}>
                    <span className="abzeichen" title={m.fehler} style={{ background: "var(--warn-soft)", color: "var(--warn)" }}>
                      {t.fehlgeschlagen}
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
                      {t.nochmal}
                    </button>
                  </span>
                ) : (
                  <span className="abzeichen grau" title={m.fehler || undefined}>
                    {m.versuche ? t.wartetVersuch(m.versuche + 1) : t.wartet}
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
