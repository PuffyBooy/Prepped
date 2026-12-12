"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { einladungLoeschenAktion, einladungWiderrufenAktion } from "../aktionen";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

export default function EinladungAktionen({ id, gueltig }: { id: number; gueltig: boolean }) {
  const router = useRouter();
  const t = TEXTE[useSprache()];
  const [laeuft, starten] = useTransition();
  const tun = (f: () => Promise<unknown>, frage: string) => {
    if (!window.confirm(frage)) return;
    starten(async () => {
      await f();
      router.refresh();
    });
  };
  return gueltig ? (
    <button type="button" className="knopf warn klein" disabled={laeuft} onClick={() => tun(() => einladungWiderrufenAktion(id), t.widerrufenFrage)}>
      {t.widerrufen}
    </button>
  ) : (
    <button type="button" className="knopf geist klein" disabled={laeuft} onClick={() => tun(() => einladungLoeschenAktion(id), t.loeschenFrage)}>
      {t.loeschen}
    </button>
  );
}
