"use client";
import { useState } from "react";
import Kaestchen from "@/components/wow/Kaestchen";
import "@/components/wow/tutor.css";

/**
 * Karte „Hängst du wo?“ in der rechten Spalte: öffnet den Tutor (components/Tutor.tsx hört auf das Ereignis).
 * Idee 3: rechts unten sitzt die Kästchen-Figur (nur mit Wow-Momenten); bei Hover oder Fokus denkt sie.
 */
export default function TutorKarte() {
  const [denkt, setDenkt] = useState(false);
  return (
    <div className="rand-karte rand-tutor" onPointerEnter={() => setDenkt(true)} onPointerLeave={() => setDenkt(false)} onFocus={() => setDenkt(true)} onBlur={() => setDenkt(false)}>
      <h4>Hängst du wo?</h4>
      <span>Der Tutor erklärt jeden Abschnitt nochmal anders – mit deinen Worten.</span>
      <button type="button" className="knopf klein" onClick={() => window.dispatchEvent(new Event("prepped-tutor-oeffnen"))}>
        Frag den Tutor
      </button>
      <Kaestchen zustand={denkt ? "denkt" : "ruhig"} groesse={44} className="nur-wow" />
    </div>
  );
}
