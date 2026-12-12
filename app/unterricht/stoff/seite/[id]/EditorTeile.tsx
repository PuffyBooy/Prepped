"use client";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";
/** Kleine Eingabe-Bausteine des Seiten-Editors (Editor.tsx, UebungFelder.tsx) */

export function Textfeld({ wert, setze, kurz, label, platzhalter }: { wert: string; setze: (s: string) => void; kurz?: boolean; label: string; platzhalter?: string }) {
  return (
    <label className="feld">
      <span className="hilfe">{label}</span>
      <textarea className={`eingabe${kurz ? " kurz" : ""}`} value={wert} rows={kurz ? 2 : 4} placeholder={platzhalter} onChange={(e) => setze(e.target.value)} />
    </label>
  );
}

export function Zeile({ wert, setze, label, platzhalter }: { wert: string; setze: (s: string) => void; label: string; platzhalter?: string }) {
  return (
    <label className="feld">
      <span className="hilfe">{label}</span>
      <input className="eingabe" value={wert} placeholder={platzhalter} maxLength={300} onChange={(e) => setze(e.target.value)} />
    </label>
  );
}

export function ListenKnoepfe({ i, n, setze }: { i: number; n: number; setze: (aktion: "hoch" | "runter" | "weg") => void }) {
  const t = TEXTE[useSprache()];
  return (
    <div className="reihe" style={{ gap: 4, justifyContent: "flex-end" }}>
      <button type="button" className="symbol-knopf" disabled={i === 0} onClick={() => setze("hoch")} title={t.nachOben}>
        ↑
      </button>
      <button type="button" className="symbol-knopf" disabled={i === n - 1} onClick={() => setze("runter")} title={t.nachUnten}>
        ↓
      </button>
      <button type="button" className="symbol-knopf" onClick={() => setze("weg")} title={t.entfernen}>
        ✕
      </button>
    </div>
  );
}

export function listeAendern<T>(liste: T[], i: number, aktion: "hoch" | "runter" | "weg"): T[] {
  const neu = [...liste];
  if (aktion === "weg") neu.splice(i, 1);
  else {
    const j = aktion === "hoch" ? i - 1 : i + 1;
    if (j >= 0 && j < neu.length) [neu[i], neu[j]] = [neu[j], neu[i]];
  }
  return neu;
}

