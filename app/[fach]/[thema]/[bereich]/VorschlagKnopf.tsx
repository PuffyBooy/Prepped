"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { vorschlagHinweisAktion } from "@/app/unterricht/stoff/aktionen";
import { useMeldung, useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/app/[fach]/texte";

/** Für Lehrkräfte auf allgemeinem Stoff: Seite im Baukasten ändern (wird ein Vorschlag) oder bei Datei-Seiten einen Hinweis schicken. */
export default function VorschlagKnopf({ themaId, seiteId }: { themaId: string; seiteId: number | null }) {
  const [laeuft, starten] = useTransition();
  const [text, setText] = useState<string | null>(null);
  const t = TEXTE[useSprache()].vorschlag;
  const m = useMeldung();
  if (seiteId)
    return (
      <Link href={`/unterricht/stoff/seite/${seiteId}`} className="knopf geist klein" title={t.titel}>
        {t.knopf}
      </Link>
    );
  return (
    <button
      type="button"
      className="knopf geist klein"
      disabled={laeuft}
      title={text ? (m(text) ?? text) : t.hinweis}
      onClick={() => {
        const hinweis = window.prompt(t.frage);
        if (!hinweis) return;
        starten(async () => {
          const r = await vorschlagHinweisAktion(themaId, hinweis);
          setText(r.text);
          window.alert(m(r.text));
        });
      }}
    >
      {t.knopf}
    </button>
  );
}
