"use client";
import { befehleOeffnen } from "./Befehle";
import { useSprache } from "@/components/SprachKontext";
import { NAV_TEXTE } from "./texte";

/** Such-Knopf in der Leiste: öffnet die Schnellsuche (Strg+K) */
export default function SuchKnopf({ breit }: { breit?: boolean }) {
  const t = NAV_TEXTE[useSprache()].suche;
  const symbol = (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </svg>
  );
  if (!breit)
    return (
      <button type="button" className="rund" onClick={befehleOeffnen} aria-label={t.suchen} title={t.suchen}>
        {symbol}
      </button>
    );
  return (
    <button type="button" className="kopf-suche" onClick={befehleOeffnen} aria-label={t.mitKuerzel}>
      {symbol}
      <span className="leise">{t.platzhalter}</span>
      <kbd>{t.taste}</kbd>
    </button>
  );
}
