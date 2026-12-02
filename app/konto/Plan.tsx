"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import PlusAbzeichen, { GruenderAbzeichen } from "@/components/PlusAbzeichen";
import Ikon from "@/components/Ikon";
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

/**
 * Konto → Plan (Etappe 6): oben der Plan als Sticker (bei Plus in Limette), darunter die Zähler als Kacheln,
 * „Was Plus kann“ als Häkchen-Liste wie auf /preise und „Code einlösen“ als eigene Kachel.
 */
export default function Plan({ plan, plusTitel, nurAnsehen }: { plan: PlanAnsicht; plusTitel: string; nurAnsehen: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [meldung, setMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [laeuft, starten] = useTransition();
  const plus = plan.admin || plan.funktionen.some((f) => f.frei);
  return (
    <div className="plan-seite sprung-ziel" id="plan">
      <section className={`sticker plan-sticker${plus ? " lime" : ""}`} aria-label="Dein Plan">
        <span className="konto-eyebrow">Dein Plan</span>
        <div className="plan-name-zeile">
          <b className="plan-name" data-plan-name="">
            {plan.name}
          </b>
          {plan.gruender && <GruenderAbzeichen titel={plan.gruenderBis ? `Gründer:in – Plus noch bis ${datumDeutsch(plan.gruenderBis)} nach der Startphase` : undefined} />}
        </div>
        <span className="plan-quelle" data-plan-quelle="">
          {plan.quelle}
          {plan.admin ? " · alles frei" : plan.bis ? ` · gültig bis ${datumDeutsch(plan.bis)}` : " · ohne Ende"}
        </span>
        {plan.startphase.aktiv && !plan.admin && (
          <div className="plan-startphase">
            <span className="abz">
              <span className="haken-box" aria-hidden />
              {startphaseText(plan.startphase.bis)}
            </span>
            <p>Bis dahin kannst du alles ausprobieren, was Plus kann. Danach brauchst du für Plus-Funktionen einen Code. Den Stoff, die Lernseiten und Lernkarten gibt es immer gratis.</p>
          </div>
        )}
        {plan.gruender && plan.gruenderBis && !plan.admin && (
          <p className="plan-gruender">
            <b>Gründer-Vorteil:</b> Weil du von Anfang an dabei bist, hast du Plus auch nach der Startphase noch bis {datumDeutsch(plan.gruenderBis)}.
          </p>
        )}
      </section>

      {plan.verbrauch.length > 0 && (
        <div className="plan-zaehler">
          {plan.verbrauch.map((v) => (
            <div key={v.name} className="app-kachel plan-zahl" data-verbrauch={v.name}>
              <span className="konto-eyebrow">{v.name}</span>
              <b className="plan-zahl-wert">
                {v.schon}
                <small> / {v.von >= 100_000 ? "∞" : v.von}</small>
              </b>
              <div className="fortschritt-balken" aria-hidden>
                <i style={{ width: `${v.von >= 100_000 ? 0 : Math.min(100, Math.round((v.schon / Math.max(1, v.von)) * 100))}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}

      <section className="app-kachel" aria-labelledby="plan-was">
        <div className="app-kachel-kopf">
          <h2 id="plan-was">
            Was Plus kann <PlusAbzeichen titel={plusTitel} />
          </h2>
        </div>
        <ul className="plan-funktionen">
          {plan.funktionen.map((f) => (
            <li key={f.schluessel} className={f.frei ? "an" : "aus"} data-funktion={f.schluessel} data-frei={f.frei ? "ja" : "nein"}>
              <span className={f.frei ? "haken-box" : "haken-box leer"} aria-hidden />
              <span>
                <b>{f.name}</b>
                <small>{f.text}</small>
                <span className="sr-only">{f.frei ? " (für dich frei)" : " (für dich gesperrt)"}</span>
              </span>
            </li>
          ))}
        </ul>
        {plan.grenzen.length > 0 && <p className="plan-grenzen">{plan.grenzen.map((g) => `${g.name}: ${g.wert >= 100_000 ? "unbegrenzt" : `${g.wert} ${g.einheit}`}`).join(" · ")}</p>}
      </section>

      {!nurAnsehen && !plan.admin && (
        <section className="app-kachel" aria-labelledby="plan-code-titel">
          <div>
            <h2 id="plan-code-titel" className="plan-h2">
              Code einlösen
            </h2>
            <p className="leise klein">Plus-Code, Klassen-Code oder Zugangscode, alles hier.</p>
          </div>
          <form
            className="konto-code-zeile"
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
            <label htmlFor="plan-code" className="sr-only">
              Code
            </label>
            <input
              id="plan-code"
              name="code"
              className="eingabe mono"
              style={{ textTransform: "uppercase" }}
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
              <Ikon name="pfeil" />
            </button>
          </form>
          {meldung && (
            <p className={`meldung ${meldung.ok ? "ok" : "fehler"} klein`} role="status">
              {meldung.text}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
