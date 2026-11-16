"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { einladungWiderrufenLehrkraft } from "../kurs-aktionen";

export default function Widerrufen({ id }: { id: number }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  return (
    <button
      type="button"
      className="knopf warn klein"
      disabled={laeuft}
      onClick={() => {
        if (!window.confirm("Einladung widerrufen? Der Link geht dann nicht mehr.")) return;
        starten(async () => {
          await einladungWiderrufenLehrkraft(id);
          router.refresh();
        });
      }}
    >
      Widerrufen
    </button>
  );
}
