import type { Metadata } from "next";
import Link from "next/link";
import Formular from "./Formular";
import FarbmodusWahl from "@/components/FarbmodusWahl";

// nicht in Suchmaschinen, aber Links von hier dürfen verfolgt werden
export const metadata: Metadata = { title: "Passwort vergessen", robots: { index: false, follow: true } };

export default function PasswortVergessenSeite() {
  return (
    <main className="zentriert">
      <div className="ecke-rechts">
        <FarbmodusWahl />
      </div>
      <div className="karte-schmal stapel">
        <div className="stapel" style={{ gap: 6 }}>
          <span className="tag">Kein Problem</span>
          <h1>Passwort vergessen?</h1>
          <p className="leise">Wir schicken dir einen Link an die E-Mail-Adresse deines Accounts. Damit legst du ein neues Passwort fest.</p>
        </div>
        <Formular />
        <p className="leise klein">
          <Link href="/login">Zurück zum Login</Link> · Keine E-Mail-Adresse hinterlegt? Dann kann der Admin oder deine Lehrkraft dir ein neues Passwort
          geben.
        </p>
      </div>
    </main>
  );
}
