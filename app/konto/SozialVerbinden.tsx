"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { useSprache } from "@/components/SprachKontext";
import { TEXTE } from "./texte";

type Anbieter = "google" | "apple";
const NAME: Record<Anbieter, string> = { google: "Google", apple: "Apple" };

/**
 * Etappe 9 · Konto → Sicherheit → „So meldest du dich an“: Google/Apple verbinden oder trennen (Better Auth
 * linkSocial/unlinkAccount). Verbinden geht über die Seite des Anbieters und kommt hierher zurück. Den letzten
 * Anmeldeweg kann man nicht trennen (lib/auth.ts allowUnlinkingAll: false).
 */
export default function SozialVerbinden({ anbieter, kontoId, darfVerbinden }: { anbieter: Anbieter; kontoId: string | null; darfVerbinden: boolean }) {
  const verbunden = Boolean(kontoId);
  const tt = TEXTE[useSprache()];
  const t = tt.sozial;
  const router = useRouter();
  const [laedt, setLaedt] = useState(false);
  const [fehler, setFehler] = useState<string | null>(null);

  async function verbinden() {
    setFehler(null);
    setLaedt(true);
    const { error } = await authClient
      .linkSocial({ provider: anbieter, callbackURL: "/konto/sicherheit#anmeldewege", errorCallbackURL: "/konto/sicherheit#anmeldewege" })
      .catch(() => ({ error: { message: "" } }));
    if (error) {
      setLaedt(false);
      setFehler(t.gehtNicht);
    }
  }

  async function trennen() {
    if (!confirm(t.trennenFrage(NAME[anbieter]))) return;
    setFehler(null);
    setLaedt(true);
    const { error } = await authClient.unlinkAccount({ accountId: kontoId ?? "" }).catch(() => ({ error: { message: "" } }));
    setLaedt(false);
    if (error) {
      setFehler(t.trennenFehler);
      return;
    }
    router.refresh();
  }

  return (
    <>
      {verbunden ? (
        <>
          <span className="konto-tag gut">{t.verbunden}</span>
          <button type="button" className="knopf geist klein" id={`trennen-${anbieter}`} onClick={() => void trennen()} disabled={laedt}>
            {t.trennen}
          </button>
        </>
      ) : darfVerbinden ? (
        <button type="button" className="knopf geist klein" id={`verbinden-${anbieter}`} onClick={() => void verbinden()} disabled={laedt}>
          {laedt ? tt.einenMoment : t.verbinden}
        </button>
      ) : (
        <span className="konto-tag">{t.nichtVerbunden}</span>
      )}
      {fehler && (
        <span className="meldung fehler klein" role="alert" style={{ flexBasis: "100%" }}>
          {fehler}
        </span>
      )}
    </>
  );
}
