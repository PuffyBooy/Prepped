import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import RegistrierenFormular from "./RegistrierenFormular";
import AuthRahmen from "@/components/AuthRahmen";
import { nutzerLesen } from "@/lib/session";

// nicht in Suchmaschinen, aber Links von hier dürfen verfolgt werden
export const metadata: Metadata = { title: "Registrieren", robots: { index: false, follow: true } };

export default async function RegistrierenSeite() {
  if (await nutzerLesen()) redirect("/");
  return (
    <AuthRahmen
      titel="Registrieren"
      unter={
        <>
          Mit dem Code deiner Lehrkraft oder Schule. <Link href="/login">Schon registriert? Anmelden</Link>
        </>
      }
    >
      <RegistrierenFormular />
    </AuthRahmen>
  );
}
