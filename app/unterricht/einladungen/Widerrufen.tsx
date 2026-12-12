"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { einladungWiderrufenLehrkraft } from "../kurs-aktionen";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

export default function Widerrufen({ id }: { id: number }) {
  const router = useRouter();
  const [laeuft, starten] = useTransition();
  const t = TEXTE[useSprache()];
  return (
    <button
      type="button"
      className="knopf warn klein"
      disabled={laeuft}
      onClick={() => {
        if (!window.confirm(t.widerrufenFrage)) return;
        starten(async () => {
          await einladungWiderrufenLehrkraft(id);
          router.refresh();
        });
      }}
    >
      {t.widerrufen}
    </button>
  );
}
