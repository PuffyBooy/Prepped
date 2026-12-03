"use client";
/**
 * Tutor ohne Gespräche: links ein kleiner Leerzustand mit drei Beispielfragen. Ein Klick schreibt die Frage ins
 * Eingabefeld des Tutors (abschicken muss man selbst). Gibt es das Feld noch nicht (z. B. vor der Zustimmung),
 * geht die Frage wie von der Startseite an den Tutor (lib/tutor-start.ts).
 */
import { useRouter } from "next/navigation";
import Ikon from "@/components/Ikon";
import { START_FRAGE } from "@/lib/tutor-start";

const BEISPIELE = ["Erklär mir Genetik einfach", "Stell mir 5 Fragen zu Brüchen", "Wie lerne ich für die Schularbeit?"];

export default function BeispielFragen() {
  const router = useRouter();
  const einsetzen = (frage: string) => {
    const feld = document.querySelector<HTMLTextAreaElement>(".tutor-seite-chat-bereich textarea:not([hidden])");
    if (feld) {
      // React-Feld: Wert über den nativen Setter setzen, dann ein input-Ereignis, damit der Zustand mitkommt
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(feld, frage);
      feld.dispatchEvent(new Event("input", { bubbles: true }));
      feld.focus();
      return;
    }
    try {
      sessionStorage.setItem(START_FRAGE, frage);
    } catch {}
    router.push("/tutor?neu=1");
  };
  return (
    <div className="leer-zustand tutor-leer" data-test="tutor-leer">
      <span className="ikon-kachel" aria-hidden>
        <Ikon name="tutor" />
      </span>
      <b>Noch keine Gespräche</b>
      <p>Frag einfach los, zum Beispiel:</p>
      <div className="tutor-leer-chips">
        {BEISPIELE.map((b) => (
          <button key={b} type="button" className="start-chip" onClick={() => einsetzen(b)}>
            {b}
          </button>
        ))}
      </div>
    </div>
  );
}
