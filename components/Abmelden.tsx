"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { geraetVergessenAktion } from "@/app/login/geraet-aktionen";
import { appKopienLoeschen } from "@/lib/app-dienst";
import { authClient } from "@/lib/auth-client";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "@/components/anmelden-texte";

/**
 * Abmelden. `gemerkt` (Etappe 8, lib/geraet-merken.ts): dieses Gerät kennt die Person für „Willkommen zurück“ –
 * dann gibt es den Haken „Auf diesem Gerät vergessen“ (löscht das Cookie mit dem Abmelden).
 * Etappe 17: gespeicherte Lernseiten (Offline-Speicher, public/sw.js) werden immer gelöscht.
 */
export default function Abmelden({ gemerkt = false }: { gemerkt?: boolean }) {
  const router = useRouter();
  const t = TEXTE[useSprache()].abmelden;
  const [vergessen, setVergessen] = useState(false);
  return (
    <>
      {gemerkt && (
        <label className="klein abmelden-vergessen">
          <input type="checkbox" checked={vergessen} onChange={(e) => setVergessen(e.target.checked)} data-test="geraet-vergessen" />
          <span>{t.vergessen}</span>
        </label>
      )}
      <button
        type="button"
        onClick={async () => {
          if (vergessen) await geraetVergessenAktion().catch(() => {});
          await appKopienLoeschen();
          await authClient.signOut();
          router.push("/login");
          router.refresh();
        }}
      >
        {t.abmelden}
      </button>
    </>
  );
}
