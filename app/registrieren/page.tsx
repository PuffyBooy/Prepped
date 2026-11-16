import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import RegistrierenFormular from "./RegistrierenFormular";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import { nutzerLesen } from "@/lib/session";

export const metadata: Metadata = { title: "Registrieren" };

export default async function RegistrierenSeite() {
  if (await nutzerLesen()) redirect("/");
  return (
    <main className="zentriert">
      <div className="ecke-rechts">
        <FarbmodusWahl />
      </div>
      <div className="karte-schmal stapel">
        <div className="stapel" style={{ gap: 6 }}>
          <span className="tag">Neu hier?</span>
          <h1>Registrieren</h1>
          <p className="leise">
            Du brauchst einen Klassen-Code. Den bekommst du von deiner Lehrkraft oder vom Admin.{" "}
            <Link href="/login">Schon registriert? Zum Login</Link>
          </p>
        </div>
        <RegistrierenFormular />
      </div>
    </main>
  );
}
