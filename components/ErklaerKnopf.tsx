"use client";
import { useRouter } from "next/navigation";
import { erklaerStart, START_FRAGE } from "@/lib/tutor-start";

/** „Erklär's mir“ starten: Tutor-Seite öffnen, die Startnachricht wird dort gleich abgeschickt (components/Tutor.tsx). */
export default function ErklaerKnopf({ fach, thema, className = "knopf geist klein", children }: { fach: string; thema: string; className?: string; children?: React.ReactNode }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      title="Du erklärst das Thema, eine Mitschülerin fragt nach – am Ende bekommst du eine Rückmeldung"
      onClick={() => {
        try {
          sessionStorage.setItem(START_FRAGE, erklaerStart(thema));
        } catch {}
        router.push(`/tutor?neu=1&fach=${encodeURIComponent(fach)}`);
      }}
    >
      {children ?? <>🗣️ Erklär&apos;s mir</>}
    </button>
  );
}
