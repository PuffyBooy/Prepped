import type { Metadata } from "next";
import Link from "next/link";
import AuthRahmen from "@/components/AuthRahmen";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].titel, robots: { index: false, follow: false } };
}

/**
 * Hinweis nach einem persönlichen Einladungslink (/e/<code>), wenn das Registrieren ohne Code gerade aus ist:
 * Der Link gibt keinen Zugang. Wer einen Code der Klasse oder Schule hat, registriert sich damit – die Einladung wird
 * trotzdem zugeordnet (Cookie aus app/e/[code]/route.ts).
 */
export default async function EinladungHinweis() {
  const t = TEXTE[await spracheAktuell()];
  return (
    <AuthRahmen titel={t.hallo} fuss={<>{t.schon} <Link href="/login">{t.anmelden}</Link></>}>
      <div className="stapel" id="einladung-hinweis">
        <p>{t.nurMitCode}</p>
        <p className="leise klein">{t.codeDa}</p>
        <Link href="/registrieren" className="knopf" style={{ justifySelf: "start" }}>
          {t.mitCode}
        </Link>
      </div>
    </AuthRahmen>
  );
}
