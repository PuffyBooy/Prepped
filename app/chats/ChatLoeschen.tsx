"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { alleChatsLoeschen, chatLoeschen } from "./aktionen";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

/** Löschen-Knopf für ein Gespräch (id) oder alle (id = "alle"). */
export default function ChatLoeschen({ id, danach }: { id: number | "alle"; danach?: string }) {
  const router = useRouter();
  const t = TEXTE[useSprache()];
  const [laeuft, starten] = useTransition();
  return (
    <button
      type="button"
      className="knopf warn klein"
      disabled={laeuft}
      onClick={() => {
        const frage = id === "alle" ? t.alleLoeschenFrage : t.loeschenFrage;
        if (!window.confirm(frage)) return;
        starten(async () => {
          await (id === "alle" ? alleChatsLoeschen() : chatLoeschen(id));
          if (danach) router.push(danach);
          router.refresh();
        });
      }}
    >
      {id === "alle" ? t.alleLoeschen : t.loeschen}
    </button>
  );
}
