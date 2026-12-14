"use client";
import "./ueben.css";
import { einschaetzungVergleichen, GEFUEHL_EMOJI, GEFUEHLE, istGefuehl, type Gefuehl } from "@/lib/naechster-schritt";
import { useSprache } from "@/components/SprachKontext";
import { useBewegt } from "./NaechsterSchritt";
import { TEXTE } from "./texte";

/**
 * Schalter „selbst_einschaetzen“: vor einem Übungsset optional 😬 / 🙂 / 😎 (ein Tipp, überspringbar), am Ende der
 * Vergleich mit dem Ergebnis. Die Einschätzung bleibt nur in diesem Browser (localStorage, je Set die letzte) –
 * nichts geht an den Server. Nie im Prüfungsmodus (das entscheidet die Seite, die das hier einbaut).
 */
const schluessel = (id: string) => `prepped-einschaetzung:${id}`;

export function einschaetzungLesen(id: string): Gefuehl | null {
  try {
    const w = JSON.parse(localStorage.getItem(schluessel(id)) ?? "null") as { g?: unknown } | null;
    return w && istGefuehl(w.g) ? w.g : null;
  } catch {
    return null;
  }
}

export function einschaetzungMerken(id: string, g: Gefuehl) {
  try {
    localStorage.setItem(schluessel(id), JSON.stringify({ g, am: new Date().toISOString().slice(0, 10) }));
  } catch {}
}

/** Die Frage vor dem Start – oder, wenn schon gewählt, eine kleine Zeile mit „ändern“ */
export function SelbstFrage({ wert, waehlen, ueberspringen, aendern }: { wert: Gefuehl | null; waehlen: (g: Gefuehl) => void; ueberspringen: () => void; aendern: () => void }) {
  const t = TEXTE[useSprache()].selbst;
  if (wert) {
    return (
      <div className="selbst-frage klein" data-test="selbst-gewaehlt">
        <span>
          {t.gewaehlt(`${GEFUEHL_EMOJI[wert]} ${t.gefuehl[wert]}`)}
        </span>
        <button type="button" className="knopf geist klein" onClick={aendern}>
          {t.aendern}
        </button>
      </div>
    );
  }
  return (
    <div className="selbst-frage" role="group" aria-label={t.frage} data-test="selbst-frage">
      <span className="selbst-frage-text">{t.frage}</span>
      <span className="selbst-wahl">
        {GEFUEHLE.map((g) => (
          <button key={g} type="button" aria-pressed={false} onClick={() => waehlen(g)} data-gefuehl={g}>
            <span className="emoji" aria-hidden>
              {GEFUEHL_EMOJI[g]}
            </span>
            {t.gefuehl[g]}
          </button>
        ))}
      </span>
      <button type="button" className="knopf geist klein" onClick={ueberspringen} data-test="selbst-ueberspringen">
        {t.ueberspringen}
      </button>
    </div>
  );
}

/** Der Vergleich am Ende: „Du warst unsicher und hast 7 von 8 – du kannst mehr, als du denkst.“ */
export function SelbstVergleich({ gefuehl, richtig, gesamt }: { gefuehl: Gefuehl | null; richtig: number; gesamt: number }) {
  const t = TEXTE[useSprache()].selbst;
  const bewegt = useBewegt();
  const v = gefuehl ? einschaetzungVergleichen(gefuehl, richtig, gesamt) : null;
  if (!gefuehl || !v) return null;
  return (
    <p className="selbst-vergleich" data-test="selbst-vergleich" data-vergleich={v} data-bewegt={bewegt ? "" : undefined}>
      <span aria-hidden>{GEFUEHL_EMOJI[gefuehl]} </span>
      {t.vergleich(gefuehl, v, richtig, gesamt)}
    </p>
  );
}
