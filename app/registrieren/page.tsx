import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import RegistrierenFormular from "./RegistrierenFormular";
import AuthRahmen from "@/components/AuthRahmen";
import { nutzerLesen } from "@/lib/session";
import { offeneRegistrierungLesen } from "@/lib/schulwahl";
import SozialKnoepfe from "@/components/SozialKnoepfe";
import { sozialSichtbar } from "@/lib/sozial-login";
import { istSchulInstallation } from "@/lib/schul-installation";
import { installationsSchule } from "@/lib/schulen";

// nicht in Suchmaschinen, aber Links von hier dürfen verfolgt werden
export const metadata: Metadata = { title: "Registrieren", robots: { index: false, follow: true } };

/**
 * Registrieren in 3 Schritten: 1 Konto, 2 Schule und Klasse (beide im Formular, Überschrift und Schritt-Leiste bringt
 * das Formular mit), 3 E-Mail bestätigen (/registrieren/bestaetigen). Die Liste links schaltet per CSS mit
 * (.reg-formular[data-aktiv], Abschnitt „Registrieren in 3 Schritten“ in app/globals.css).
 */
export default async function RegistrierenSeite() {
  if (await nutzerLesen()) redirect("/");
  const offen = await offeneRegistrierungLesen();
  // Etappe 9: neues Konto mit Google/Apple nur, wenn Registrieren ohne Code offen ist (lib/auth.ts prüft es nochmal)
  const anbieter = offen ? await sozialSichtbar() : [];
  return (
    <AuthRahmen
      liste={[{ text: "Dein Konto", stand: "jetzt" }, { text: "Schule und Klasse" }, { text: "E-Mail bestätigen" }]}
      handy="Registrieren"
      fuss={
        <>
          Schon registriert? <Link href="/login">Anmelden</Link>
        </>
      }
    >
      <RegistrierenFormular codeNoetig={!offen} festeSchule={istSchulInstallation() ? ((await installationsSchule())?.name ?? "") : undefined} />
      {anbieter.length > 0 && (
        <div className="stapel" style={{ gap: 10, marginTop: 16 }}>
          <div className="auth-oder">oder schneller</div>
          <SozialKnoepfe anbieter={anbieter} oder={null} />
        </div>
      )}
    </AuthRahmen>
  );
}
