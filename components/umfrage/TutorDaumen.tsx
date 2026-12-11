"use client";
import { useState } from "react";
import UmfrageNachfrage from "@/components/umfrage/UmfrageNachfrage";
import { umfrageAntwortSenden } from "@/components/umfrage/umfrage-client";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/components/umfrage/texte";

/**
 * Aktives Feedback beim Tutor: 👍 / 👎 unter einer fertigen Antwort (immer da, keine Häufigkeitsgrenze), danach eine
 * freiwillige Nachfrage („Was hat gefehlt?“ bzw. „Was war gut?“) mit Chips und Textfeld, die man überspringen kann.
 * bezug = eindeutige Kennung der Antwort (z. B. Chat-ID + Nummer der Nachricht). Umentscheiden ersetzt die Antwort.
 * Nur einbauen, wenn die Stelle „tutor“ für die Person an ist (an/freitext vom Server, POST /api/umfrage aktion info).
 */
export default function TutorDaumen({ bezug, fach, freitext }: { bezug: string; fach?: string; freitext: boolean }) {
  const t = TEXTE[useSprache()];
  const [wert, setWert] = useState<number | null>(null);
  const [nachfrage, setNachfrage] = useState(false);
  const [danke, setDanke] = useState(false);

  function waehlen(w: number) {
    if (w === wert) return;
    setWert(w);
    setDanke(false);
    setNachfrage(true);
    void umfrageAntwortSenden({ stelle: "tutor", wert: w, bezug, fach });
  }

  return (
    <div className="tutor-daumen" data-bezug={bezug}>
      <div className="tutor-daumen-reihe">
        <span className="tutor-daumen-frage">{t.hilfreichFrage}</span>
        <button type="button" className={`tutor-daumen-knopf${wert === 3 ? " an" : ""}`} aria-pressed={wert === 3} aria-label={t.hilfreich} title={t.hilfreich} onClick={() => waehlen(3)}>
          👍
        </button>
        <button type="button" className={`tutor-daumen-knopf${wert === 1 ? " an" : ""}`} aria-pressed={wert === 1} aria-label={t.nichtHilfreich} title={t.nichtHilfreich} onClick={() => waehlen(1)}>
          👎
        </button>
        {danke && <span className="tutor-daumen-danke" role="status">{t.danke}</span>}
      </div>
      {nachfrage && wert !== null && (
        <UmfrageNachfrage
          kompakt
          stelle="tutor"
          wert={wert}
          freitext={freitext}
          onFertig={(zusatz) => {
            if (zusatz) void umfrageAntwortSenden({ stelle: "tutor", wert, bezug, fach, ...zusatz });
            setNachfrage(false);
            setDanke(true);
          }}
        />
      )}
    </div>
  );
}
