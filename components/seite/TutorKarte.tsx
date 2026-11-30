"use client";

/** Karte „Hängst du wo?“ in der rechten Spalte: öffnet den Tutor (components/Tutor.tsx hört auf das Ereignis) */
export default function TutorKarte() {
  return (
    <div className="rand-karte rand-tutor">
      <h4>Hängst du wo?</h4>
      <span>Der Tutor erklärt jeden Abschnitt nochmal anders – mit deinen Worten.</span>
      <button type="button" className="knopf klein" onClick={() => window.dispatchEvent(new Event("prepped-tutor-oeffnen"))}>
        Frag den Tutor
      </button>
    </div>
  );
}
