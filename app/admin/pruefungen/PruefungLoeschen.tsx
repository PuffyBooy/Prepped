"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useSprache } from "@/components/SprachKontext";
import { pruefungLoeschen } from "../aktionen";
import { TEXTE } from "./texte";

export default function PruefungLoeschen({ id, titel }: { id: number; titel: string }) {
  const t = TEXTE[useSprache()];
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  return (
    <button
      type="button"
      className="knopf warn klein"
      disabled={laeuft}
      onClick={() => {
        if (!window.confirm(t.loeschenFrage(titel))) return;
        starten(async () => {
          await pruefungLoeschen(id);
          router.push("/admin/pruefungen");
          router.refresh();
        });
      }}
    >
      {t.loeschen}
    </button>
  );
}
