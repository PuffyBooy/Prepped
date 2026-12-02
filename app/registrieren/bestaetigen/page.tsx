import type { Metadata } from "next";
import { redirect } from "next/navigation";
import BestaetigenFormular from "./BestaetigenFormular";
import AuthRahmen from "@/components/AuthRahmen";
import { CODE_MINUTEN } from "@/lib/passwort";
import { nutzerPflicht } from "@/lib/session";
import { sichererPfad } from "@/lib/weiter";

export const metadata: Metadata = { title: "E-Mail bestätigen", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ weiter?: string }> };

/** Registrieren, Schritt 3: die E-Mail-Adresse mit dem Code aus der Willkommens-Mail bestätigen (oder später). */
export default async function BestaetigenSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const weiter = sichererPfad((await searchParams).weiter) ?? "/";
  // schon bestätigt oder nur eine Platzhalter-Adresse (email = null): nichts zu tun
  if (!ich.email || ich.emailBestaetigt) redirect(weiter);
  return (
    <AuthRahmen
      titel="Bestätige deine E-Mail"
      unter="Wir haben dir einen 6-stelligen Code geschickt."
      liste={[{ text: "Dein Konto", stand: "ja" }, { text: "Schule und Klasse", stand: "ja" }, { text: "E-Mail bestätigen", stand: "jetzt" }]}
      handy="Schritt 3 von 3"
      fuss="Fast geschafft."
      vorTitel={
        <div className="auth-schritte" aria-label="Schritt 3 von 3">
          <span>Schritt 3 / 3</span>
          <i className="an" />
          <i className="an" />
          <i className="an" />
        </div>
      }
    >
      <BestaetigenFormular email={ich.email} weiter={weiter} minuten={CODE_MINUTEN} />
    </AuthRahmen>
  );
}
