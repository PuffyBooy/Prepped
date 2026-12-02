import type { Metadata } from "next";
import Link from "next/link";
import Formular from "./Formular";
import AuthRahmen from "@/components/AuthRahmen";

// nicht in Suchmaschinen, aber Links von hier dürfen verfolgt werden
export const metadata: Metadata = { title: "Passwort vergessen", robots: { index: false, follow: true } };

export default function PasswortVergessenSeite() {
  return (
    <AuthRahmen titel="Passwort vergessen?" unter="Wir schicken dir einen Link an die E-Mail-Adresse deines Accounts. Damit legst du ein neues Passwort fest.">
      <Formular />
      <p className="auth-links">
        <span>
          Tipp: Du brauchst gar kein Passwort. Mit <Link href="/login">Code per Mail</Link> kommst du sofort rein.
        </span>
        <span>Keine E-Mail-Adresse hinterlegt? Dann kann der Admin oder deine Lehrkraft dir ein neues Passwort geben.</span>
        <span>
          <Link href="/login">Zurück zum Login</Link>
        </span>
      </p>
    </AuthRahmen>
  );
}
