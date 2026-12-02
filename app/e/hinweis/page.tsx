import type { Metadata } from "next";
import Link from "next/link";
import AuthRahmen from "@/components/AuthRahmen";

export const metadata: Metadata = { title: "Einladung", robots: { index: false, follow: false } };

/**
 * Hinweis nach einem persönlichen Einladungslink (/e/<code>), wenn das Registrieren ohne Code gerade aus ist:
 * Der Link gibt keinen Zugang. Wer einen Code der Klasse oder Schule hat, registriert sich damit – die Einladung wird
 * trotzdem zugeordnet (Cookie aus app/e/[code]/route.ts).
 */
export default function EinladungHinweis() {
  return (
    <AuthRahmen titel="Schön, dass du da bist!" fuss={<>Schon registriert? <Link href="/login">Anmelden</Link></>}>
      <div className="stapel" id="einladung-hinweis">
        <p>
          Registrieren geht hier gerade nur mit einem <b>Code</b> deiner Lehrkraft, deiner Klasse oder deiner Schule. Der Einladungslink allein
          reicht dafür nicht.
        </p>
        <p className="leise klein">Hast du einen Code? Dann registrier dich damit – wer dich eingeladen hat, wird trotzdem vermerkt.</p>
        <Link href="/registrieren" className="knopf" style={{ justifySelf: "start" }}>
          Mit Code registrieren
        </Link>
      </div>
    </AuthRahmen>
  );
}
