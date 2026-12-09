"use client";
import { useRouter } from "next/navigation";
import { anSeitenchat, erklaerStart, START_FRAGE } from "@/lib/tutor-start";
import Ikon from "@/components/Ikon";

/**
 * „Erklär's mir“ starten. Gibt es auf der Seite einen Seitenchat (schwebender Tutor, z. B. auf /uebungen), geht die
 * Startnachricht dorthin – als neues Gespräch, ohne Seitenwechsel. Sonst: Tutor-Seite öffnen, die Startnachricht wird dort
 * gleich abgeschickt (components/Tutor.tsx).
 */
export default function ErklaerKnopf({ fach, thema, className = "knopf geist klein", children }: { fach: string; thema: string; className?: string; children?: React.ReactNode }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      title="Du erklärst das Thema, eine Mitschülerin fragt nach – am Ende bekommst du eine Rückmeldung"
      onClick={() => {
        if (anSeitenchat(erklaerStart(thema), { fach })) return;
        try {
          sessionStorage.setItem(START_FRAGE, erklaerStart(thema));
        } catch {}
        router.push(`/tutor?neu=1&fach=${encodeURIComponent(fach)}`);
      }}
    >
      {children ?? (
        <>
          <Ikon name="tutor" groesse={16} /> Erklär&apos;s mir
        </>
      )}
    </button>
  );
}
