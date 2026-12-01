import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import RegistrierenFormular from "./RegistrierenFormular";
import AuthRahmen from "@/components/AuthRahmen";
import { nutzerLesen } from "@/lib/session";
import { offeneRegistrierungLesen } from "@/lib/schulwahl";

// nicht in Suchmaschinen, aber Links von hier dürfen verfolgt werden
export const metadata: Metadata = { title: "Registrieren", robots: { index: false, follow: true } };

export default async function RegistrierenSeite() {
  if (await nutzerLesen()) redirect("/");
  const offen = await offeneRegistrierungLesen();
  return (
    <AuthRahmen
      titel="Registrieren"
      unter={
        <>
          {offen ? "Mit oder ohne Code deiner Lehrkraft oder Schule." : "Mit dem Code deiner Lehrkraft oder Schule."} <Link href="/login">Schon registriert? Anmelden</Link>
        </>
      }
    >
      <RegistrierenFormular codeNoetig={!offen} />
    </AuthRahmen>
  );
}
