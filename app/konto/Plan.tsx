"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import PlusAbzeichen, { GruenderAbzeichen } from "@/components/PlusAbzeichen";
import { datumDeutsch, startphaseText } from "@/lib/plaene-katalog";
import { codeEinloesenAlle } from "./konto-aktionen";

export type PlanAnsicht = {
  name: string;
  /** woher der Plan kommt, z. B. „Startphase“, „Einlösecode“, „über deine Schule“ */
  quelle: string;
  /** gültig bis (YYYY-MM-DD), null = ohne Ende */
  bis: string | null;
  admin: boolean;
  startphase: { aktiv: boolean; bis: string; vorankuendigung: boolean };
  gruender: boolean;
  /** bis wann der Gründer-Vorteil nach der Startphase gilt */
  gruenderBis: string | null;
  funktionen: { schluessel: string; name: string; text: string; frei: boolean }[];
  grenzen: { name: string; wert: number; einheit: string }[];
  /** Konto neu: wie viel davon heute / diesen Monat schon verbraucht ist */
  verbrauch: { name: string; schon: number; von: number }[];
};

/** Konto → Plan: aktueller Plan, Quelle, gültig bis, was Plus kann, Code einlösen */
export default function Plan({ plan, plusTitel, nurAnsehen }: { plan: PlanAnsicht; plusTitel: string; nurAnsehen: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  return (
    <section className="konto-karte konto-plan sprung-ziel" id="plan">
      <span className="konto-eyebrow">Dein Plan</span>
      <div className="reihe" style={{ gap: 8 }}>
        <span className="abzeichen" data-plan-name="">
          {plan.name}
        </span>
        {plan.gruender && <GruenderAbzeichen titel={plan.gruenderBis ? `Gründer:in – Plus noch bis ${datumDeutsch(plan.gruenderBis)} nach der Startphase` : undefined} />}
        <span className="leise klein" data-plan-quelle="">
          {plan.quelle}
          {plan.admin ? " · alles frei" : plan.bis ? ` · gültig bis ${datumDeutsch(plan.bis)}` : " · ohne Ende"}
        </span>
      </div>

      {plan.startphase.aktiv && !plan.admin && (
        <p className="stapel" style={{ gap: 4, margin: 0 }}>
          <span className="startphase-hinweis">✨ {startphaseText(plan.startphase.bis)}</span>
          <span className="leise klein">
            Bis dahin kannst du alles ausprobieren, was Plus kann. Danach brauchst du für Plus-Funktionen einen Code – den Stoff, die Lernseiten und Lernkarten gibt es
            immer gratis.
          </span>
        </p>
      )}
      {plan.gruender && plan.gruenderBis && !plan.admin && (
        <p className="leise klein" style={{ margin: 0 }}>
          <b>Gründer-Vorteil:</b> Weil du von Anfang an dabei bist, hast du Plus auch nach der Startphase noch bis {datumDeutsch(plan.gruenderBis)}.
        </p>
      )}

      {plan.verbrauch.length > 0 && (
        <div className="konto-verbrauch">
          {plan.verbrauch.map((v) => (
            <div key={v.name} data-verbrauch={v.name}>
              <div className="konto-verbrauch-zeile">
                <span>{v.name}</span>
                <b className="mono">{v.von >= 100_000 ? `${v.schon} / ∞` : `${v.schon} / ${v.von}`}</b>
              </div>
              <div className="konto-balken">
                <i style={{ width: `${v.von >= 100_000 ? 0 : Math.min(100, Math.round((v.schon / Math.max(1, v.von)) * 100))}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="stapel" style={{ gap: 6 }}>
        <h3 style={{ fontSize: 17 }}>
          Was Plus kann <PlusAbzeichen titel={plusTitel} />
        </h3>
        <ul className="plan-funktionen">
          {plan.funktionen.map((f) => (
            <li key={f.schluessel} className={f.frei ? "an" : "aus"} data-funktion={f.schluessel} data-frei={f.frei ? "ja" : "nein"}>
              <span aria-hidden>{f.frei ? "✓" : "–"}</span>
              <span>
                <b>{f.name}</b> <span className="leise klein">– {f.text}</span>
                <span className="sr-only">{f.frei ? " (für dich frei)" : " (für dich gesperrt)"}</span>
              </span>
            </li>
          ))}
        </ul>
        {plan.grenzen.length > 0 && <p className="plan-grenzen">{plan.grenzen.map((g) => `${g.name}: ${g.wert >= 100_000 ? "unbegrenzt" : `${g.wert} ${g.einheit}`}`).join(" · ")}</p>}
      </div>

      {!nurAnsehen && !plan.admin && (
        <form
          className="stapel"
          style={{ gap: 6 }}
          onSubmit={(e) => {
            e.preventDefault();
            starten(async () => {
              const r = await codeEinloesenAlle(code);
              setMeldung(r);
              if (r.ok) {
                setCode("");
                router.refresh();
              }
            });
          }}
        >
          <label htmlFor="plan-code">
            <b>Code einlösen</b> <span className="leise klein">– Plus-Code, Klassen-Code oder Zugangscode, alles hier</span>
          </label>
          <div className="reihe" style={{ gap: 8 }}>
            <input
              id="plan-code"
              name="code"
              className="eingabe mono"
              style={{ maxWidth: 240, textTransform: "uppercase" }}
              placeholder="PLUS-XXXX-XXXX"
              autoComplete="off"
              spellCheck={false}
              maxLength={40}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
            />
            <button className="knopf" type="submit" disabled={laeuft || !code.trim()}>
              {laeuft ? "Wird geprüft …" : "Einlösen"}
            </button>
          </div>
          {meldung && (
            <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status">
              {meldung.text}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
