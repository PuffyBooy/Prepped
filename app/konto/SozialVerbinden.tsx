"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";

type Anbieter = "google" | "apple";
const NAME: Record<Anbieter, string> = { google: "Google", apple: "Apple" };

/**
 * Etappe 9 · Konto → Sicherheit → „So meldest du dich an“: Google/Apple verbinden oder trennen (Better Auth
 * linkSocial/unlinkAccount). Verbinden geht über die Seite des Anbieters und kommt hierher zurück. Den letzten
 * Anmeldeweg kann man nicht trennen (lib/auth.ts allowUnlinkingAll: false).
 */
export default function SozialVerbinden({ anbieter, kontoId, darfVerbinden }: { anbieter: Anbieter; kontoId: string | null; darfVerbinden: boolean }) {
  const verbunden = Boolean(kontoId);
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
      setFehler("Das geht gerade nicht. Bitte später nochmal.");
    }
  }

  async function trennen() {
    if (!confirm(`${NAME[anbieter]} wirklich trennen? Danach meldest du dich mit Code per Mail, Passwort oder Passkey an.`)) return;
    setFehler(null);
    setLaedt(true);
    const { error } = await authClient.unlinkAccount({ accountId: kontoId ?? "" }).catch(() => ({ error: { message: "" } }));
    setLaedt(false);
    if (error) {
      setFehler("Trennen geht nicht – das ist gerade dein einziger Anmeldeweg. Setz zuerst ein Passwort oder einen Passkey.");
      return;
    }
    router.refresh();
  }

  return (
    <>
      {verbunden ? (
        <>
          <span className="konto-tag gut">verbunden</span>
          <button type="button" className="knopf geist klein" id={`trennen-${anbieter}`} onClick={() => void trennen()} disabled={laedt}>
            Trennen
          </button>
        </>
      ) : darfVerbinden ? (
        <button type="button" className="knopf geist klein" id={`verbinden-${anbieter}`} onClick={() => void verbinden()} disabled={laedt}>
          {laedt ? "Einen Moment …" : "Verbinden"}
        </button>
      ) : (
        <span className="konto-tag">nicht verbunden</span>
      )}
      {fehler && (
        <span className="meldung fehler klein" role="alert" style={{ flexBasis: "100%" }}>
          {fehler}
        </span>
      )}
    </>
  );
}
