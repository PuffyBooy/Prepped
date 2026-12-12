"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { hinweisGesehen } from "@/app/tour/aktionen";
import { LEHRKRAFT_TEXTE } from "@/components/lehrkraft-texte";
import { useSprache } from "@/components/SprachKontext";

/** „Ausblenden“ auf der Karte „So legst du los“: pro Account gemerkt (user.hinweise_gesehen) */
export default function LosLegenAusblenden({ id }: { id: string }) {
  const t = LEHRKRAFT_TEXTE[useSprache()].losLegen;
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
      {t.ausblenden}
    </button>
  );
}
