"use client";
import { useEffect } from "react";

/**
 * /tutor?frage=… (Schalter „mitdenken“, Sofort-Suche „Frag den Tutor“): schreibt die Frage ins Eingabefeld des Tutors –
 * abschicken muss man selbst. Gibt es das Feld noch nicht (z. B. erst nach der Zustimmung zur KI), wartet es darauf
 * (höchstens ein paar Minuten). Danach verschwindet ?frage= aus der Adresse, damit Neuladen sie nicht nochmal einsetzt.
 * Wie app/tutor/BeispielFragen.tsx: Wert über den nativen Setter setzen und ein input-Ereignis schicken.
 */
export default function FrageEinsetzen({ frage }: { frage: string }) {
  useEffect(() => {
    let fertig = false;
    const versuchen = () => {
      if (fertig) return;
      const feld = document.querySelector<HTMLTextAreaElement>(".tutor-seite-chat-bereich textarea:not([hidden])");
      if (!feld) return;
      fertig = true;
      clearInterval(takt);
      if (!feld.value.trim()) {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(feld, frage);
        feld.dispatchEvent(new Event("input", { bubbles: true }));
      }
      feld.focus();
      const url = new URL(window.location.href);
      url.searchParams.delete("frage");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    };
    // versuchen() läuft erst ab hier (Takt und erster Aufruf), takt ist dann gesetzt
    const takt = setInterval(versuchen, 250);
    const ende = setTimeout(() => clearInterval(takt), 5 * 60_000);
    versuchen();
    return () => {
      fertig = true;
      clearInterval(takt);
      clearTimeout(ende);
    };
  }, [frage]);
  return null;
}
