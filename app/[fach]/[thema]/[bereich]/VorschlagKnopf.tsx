"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { vorschlagHinweisAktion } from "@/app/unterricht/stoff/aktionen";

/** Für Lehrkräfte auf allgemeinem Stoff: Seite im Baukasten ändern (wird ein Vorschlag) oder bei Datei-Seiten einen Hinweis schicken. */
export default function VorschlagKnopf({ themaId, seiteId }: { themaId: string; seiteId: number | null }) {
  const [laeuft, starten] = useTransition();
  const [text, setText] = useState<string | null>(null);
  if (seiteId)
    return (
      <Link href={`/unterricht/stoff/seite/${seiteId}`} className="knopf geist klein" title="Änderungen gehen als Vorschlag an den Admin">
        ✎ Änderung vorschlagen
      </Link>
    );
  return (
    <button
      type="button"
      className="knopf geist klein"
      disabled={laeuft}
      title={text ?? "Hinweis an den Admin"}
      onClick={() => {
        const hinweis = window.prompt("Was soll an diesem Stoff geändert werden?");
        if (!hinweis) return;
        starten(async () => {
          const r = await vorschlagHinweisAktion(themaId, hinweis);
          setText(r.text);
          window.alert(r.text);
        });
      }}
    >
      ✎ Änderung vorschlagen
    </button>
  );
}
