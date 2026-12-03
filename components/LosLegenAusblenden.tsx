"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { hinweisGesehen } from "@/app/tour/aktionen";

/** „Ausblenden“ auf der Karte „So legst du los“: pro Account gemerkt (user.hinweise_gesehen) */
export default function LosLegenAusblenden({ id }: { id: string }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  return (
    <button
      type="button"
      className="los-aus"
      disabled={laeuft}
      onClick={() =>
        starten(async () => {
          await hinweisGesehen(id);
          router.refresh();
        })
      }
    >
      Ausblenden
    </button>
  );
}
