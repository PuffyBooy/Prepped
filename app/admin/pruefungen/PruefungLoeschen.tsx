"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { pruefungLoeschen } from "../aktionen";

export default function PruefungLoeschen({ id, titel }: { id: number; titel: string }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  return (
    <button
      type="button"
      className="knopf warn klein"
      disabled={laeuft}
      onClick={() => {
        if (!window.confirm(`„${titel}“ wirklich löschen?`)) return;
        starten(async () => {
          await pruefungLoeschen(id);
          router.push("/admin/pruefungen");
          router.refresh();
        });
      }}
    >
      Löschen
    </button>
  );
}
