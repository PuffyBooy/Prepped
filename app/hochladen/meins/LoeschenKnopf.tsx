"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { meinThemaLoeschenAktion } from "../aktionen";

/** „Mein Stoff“: eigenes Thema „nur für dich“ löschen (Rückfrage, danach Liste neu laden) */
export default function LoeschenKnopf({ themaId, text, frage }: { themaId: string; text: string; frage: string }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const [fehler, setFehler] = useState("");
  return (
    <span className="reihe" style={{ gap: 6 }}>
      <button
        type="button"
        className="knopf geist warn klein"
        disabled={laeuft}
        data-aktion="mein-thema-loeschen"
        onClick={() => {
          if (!window.confirm(frage)) return;
          starten(async () => {
            const r = await meinThemaLoeschenAktion(themaId);
            if (r.ok) router.refresh();
            else setFehler(r.text);
          });
        }}
      >
        {text}
      </button>
      {fehler && <span className="meldung fehler klein">{fehler}</span>}
    </span>
  );
}
