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
import { spracheAktuell } from "@/lib/sprache-server";
import { schalterStufe } from "@/lib/schalter";
import { TEXTE } from "./texte";

// nicht in Suchmaschinen, aber Links von hier dürfen verfolgt werden
export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel, robots: { index: false, follow: true } };
}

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
  const t = TEXTE[await spracheAktuell()];
  // Schalter „schulform“: ohne Schule einmal nach der Schulform fragen (bei „Nur Tester“ auch – neue Konten sind noch
  // keine Tester; gemerkt wird nur die Wahl, vorsortiert wird erst, wenn der Schalter für die Person an ist)
  const schulformFrage = !istSchulInstallation() && (await schalterStufe("schulform")) !== "aus";
  return (
    <AuthRahmen
      liste={[{ text: t.liste[0], stand: "jetzt" }, { text: t.liste[1] }, { text: t.liste[2] }]}
      handy={t.handy}
      fuss={
        <>
          {t.schonRegistriert} <Link href="/login">{t.anmelden}</Link>
        </>
      }
    >
      <RegistrierenFormular codeNoetig={!offen} schulformFrage={schulformFrage} festeSchule={istSchulInstallation() ? ((await installationsSchule())?.name ?? "") : undefined} />
      {anbieter.length > 0 && (
        <div className="stapel" style={{ gap: 10, marginTop: 16 }}>
          <div className="auth-oder">{t.oderSchneller}</div>
          <SozialKnoepfe anbieter={anbieter} oder={null} />
        </div>
      )}
    </AuthRahmen>
  );
}
