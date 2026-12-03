"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { einladungWerten } from "../aktionen";

/** Etappe 9 · „Freigeben“ / „Sperren“ für eine Einladung (Admin → Einladungs-Programm) */
export default function WertungKnoepfe({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const setzen = (s: "frei" | "gesperrt") =>
    starten(async () => {
      await einladungWerten(id, s);
      router.refresh();
    });
  return (
    <div className="reihe" style={{ gap: 6, justifyContent: "flex-start", flexWrap: "nowrap" }}>
      {status !== "frei" && status !== "ok" && (
        <button type="button" className="knopf geist klein" data-freigeben onClick={() => setzen("frei")} disabled={laeuft}>
          Freigeben
        </button>
      )}
      {status !== "gesperrt" && (
        <button type="button" className="knopf geist klein" data-sperren onClick={() => setzen("gesperrt")} disabled={laeuft}>
          Sperren
        </button>
      )}
    </div>
  );
}
