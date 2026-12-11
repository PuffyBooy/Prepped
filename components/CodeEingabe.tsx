"use client";
import { useState } from "react";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/components/anmelden-texte";

/**
 * 6-stelliger Code (per Mail oder aus der Authenticator-App): ein echtes Eingabefeld (id/name „code“), darüber
 * 6 Kästchen zum Ansehen. So funktionieren Einfügen, „Code aus der Mail“ der Handy-Tastatur (one-time-code) und
 * Passwort-Manager wie bei einem normalen Feld. `falsch` färbt die Kästchen rot (nach einem falschen Code).
 * `ersatz`: auch längere Ersatzcodes erlauben (Zwei-Faktor) – dann wird ab 7 Zeichen ein normales Feld daraus.
 */
export default function CodeEingabe({
  id = "code",
  name = "code",
  label,
  falsch = false,
  ersatz = false,
  autoFocus = true,
  onVoll,
}: {
  id?: string;
  name?: string;
  label?: string;
  falsch?: boolean;
  ersatz?: boolean;
  autoFocus?: boolean;
  /** alle 6 Ziffern da (z. B. gleich absenden) */
  onVoll?: (code: string) => void;
}) {
  const sprache = useSprache();
  const [wert, setWert] = useState("");
  label ??= TEXTE[sprache].code.label;
  const lang = ersatz && wert.replace(/\s/g, "").length > 6;
  const ziffern = wert.replace(/\D/g, "").slice(0, 6);
  const fokus = Math.min(ziffern.length, 5);

  function aendern(e: React.ChangeEvent<HTMLInputElement>) {
    const roh = e.target.value;
    const neu = ersatz && /[^\d\s]/.test(roh) ? roh.slice(0, 20) : roh.replace(/\D/g, "").slice(0, 6);
    setWert(neu);
    if (/^\d{6}$/.test(neu)) onVoll?.(neu);
  }

  if (lang) {
    return (
      <div className="feld">
        <label htmlFor={id}>{label}</label>
        <input className="eingabe mono" id={id} name={name} value={wert} onChange={aendern} autoComplete="one-time-code" autoFocus maxLength={20} required />
      </div>
    );
  }
  return (
    <div className="feld">
      <label htmlFor={id}>{label}</label>
      <div className={`code-eingabe${falsch ? " falsch" : ""}`}>
        <input
          id={id}
          name={name}
          value={wert}
          onChange={aendern}
          inputMode={ersatz ? "text" : "numeric"}
          autoComplete="one-time-code"
          autoCapitalize="none"
          pattern={ersatz ? undefined : "\\d{6}"}
          maxLength={ersatz ? 20 : 6}
          autoFocus={autoFocus}
          required
          aria-invalid={falsch || undefined}
        />
        <div className="code-kaesten" aria-hidden>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} style={{ display: "contents" }}>
              {i === 3 && <span className="strich" />}
              <span className={`z${ziffern[i] ? " voll" : ""}${i === fokus ? " fokus" : ""}`}>{ziffern[i] ?? ""}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
