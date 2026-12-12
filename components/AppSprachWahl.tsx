"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { spracheWaehlen } from "@/app/sprache-aktion";
import { SPRACH_CODES, SPRACHEN } from "@/lib/sprache";
import { useSprache } from "./SprachKontext";

/**
 * Sprach-Umschalter für die App (Etappe 2): in der Fußzeile und im Konto. Speichert die Wahl (Cookie + Konto) und lädt
 * die Seite in der neuen Sprache neu. Öffentliche Seiten mit eigener Sprach-Adresse haben ihren eigenen Umschalter
 * (components/oeffentlich/SprachWahl.tsx).
 */
export default function AppSprachWahl({ className }: { className?: string }) {
  const jetzt = useSprache();
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  return (
    <span className={className ?? "app-sprach-wahl"} role="group" aria-label={jetzt === "en" ? "Language" : "Sprache"}>
      {SPRACH_CODES.map((s) => (
        <button
          key={s}
          type="button"
          className="link-knopf"
          lang={s}
          aria-pressed={s === jetzt}
          disabled={laeuft}
          onClick={() =>
            starten(async () => {
              if (s === jetzt) return;
              await spracheWaehlen(s);
              router.refresh();
            })
          }
        >
          {SPRACHEN[s].name}
        </button>
      ))}
    </span>
  );
}
