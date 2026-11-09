"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { alleChatsLoeschen, chatLoeschen } from "./aktionen";

/** Löschen-Knopf für ein Gespräch (id) oder alle (id = "alle"). */
export default function ChatLoeschen({ id, danach }: { id: number | "alle"; danach?: string }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  return (
    <button
      type="button"
      className="knopf warn klein"
      disabled={laeuft}
      onClick={() => {
        const frage = id === "alle" ? "Wirklich ALLE deine Tutor-Chats löschen?" : "Dieses Gespräch löschen?";
        if (!window.confirm(frage)) return;
        starten(async () => {
          await (id === "alle" ? alleChatsLoeschen() : chatLoeschen(id));
          if (danach) router.push(danach);
          router.refresh();
        });
      }}
    >
      {id === "alle" ? "Alle löschen" : "Löschen"}
    </button>
  );
}
