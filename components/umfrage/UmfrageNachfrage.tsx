"use client";
import { useEffect, useState } from "react";
import { istSchlecht, UMFRAGE_TEXT_MAX, type UmfrageStelle } from "@/lib/umfragen-stellen";
import { useSprache } from "@/components/SprachKontext";
import { stelleText, TEXTE } from "@/components/umfrage/texte";

/**
 * Zweiter Schritt nach einer Antwort (Karte und Tutor-Daumen): Chips antippen + freiwilliger Satz, „Schicken“ oder
 * „Überspringen“. Die Antwort (Wert) ist da schon gespeichert – das hier ergänzt sie nur.
 */
export default function UmfrageNachfrage({
  stelle,
  wert,
  freitext,
  onFertig,
  kompakt = false,
}: {
  stelle: UmfrageStelle;
  wert: number;
  freitext: boolean;
  onFertig: (zusatz: { gruende: string[]; text: string } | null) => void;
  kompakt?: boolean;
}) {
  const sprache = useSprache();
  const t = TEXTE[sprache];
  const info = stelleText(stelle, sprache);
  const schlecht = istSchlecht(info.art, wert);
  const chips = schlecht ? info.gruende : (info.gutGruende ?? []);
  const [gewaehlt, setGewaehlt] = useState<string[]>([]);
  const [text, setText] = useState("");
  const frage = schlecht ? info.nachfrage : info.art === "skala" ? t.amMeisten : t.wasGut;
  const nichts = !chips.length && !freitext;
  // nichts nachzufragen (z. B. unter 14 bei der Zahl 0–10): gleich weiter zu „Danke“
  useEffect(() => {
    if (nichts) onFertig(null);
  }, [nichts]); // eslint-disable-line react-hooks/exhaustive-deps
  if (nichts) return null;
  const umschalten = (s: string) => setGewaehlt((g) => (g.includes(s) ? g.filter((x) => x !== s) : [...g, s]));
  const leer = !gewaehlt.length && !text.trim();
  return (
    <div className={`umfrage-nachfrage${kompakt ? " kompakt" : ""}`}>
      <p className="umfrage-nachfrage-frage">
        {frage} <span className="umfrage-freiwillig">{t.freiwillig}</span>
      </p>
      {chips.length > 0 && (
        <div className="umfrage-chips" role="group" aria-label={frage}>
          {chips.map((c) => (
            <button key={c.schluessel} type="button" className={`umfrage-chip${gewaehlt.includes(c.schluessel) ? " an" : ""}`} aria-pressed={gewaehlt.includes(c.schluessel)} onClick={() => umschalten(c.schluessel)}>
              {c.text}
            </button>
          ))}
        </div>
      )}
      {freitext && (
        <textarea
          className="umfrage-text"
          rows={kompakt ? 2 : 3}
          maxLength={UMFRAGE_TEXT_MAX}
          placeholder={t.warum}
          aria-label={t.warum}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      )}
      <div className="umfrage-unten">
        <button type="button" className="knopf geist klein" onClick={() => onFertig(null)}>
          {t.ueberspringen}
        </button>
        <button type="button" className="knopf lime klein" disabled={leer} onClick={() => onFertig({ gruende: gewaehlt, text: text.trim() })}>
          {t.schicken}
        </button>
      </div>
    </div>
  );
}
