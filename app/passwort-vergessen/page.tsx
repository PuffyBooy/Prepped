import type { Metadata } from "next";
import Link from "next/link";
import Formular from "./Formular";
import AuthRahmen from "@/components/AuthRahmen";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

// nicht in Suchmaschinen, aber Links von hier dürfen verfolgt werden
export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel, robots: { index: false, follow: true } };
}

export default async function PasswortVergessenSeite() {
  const t = TEXTE[await spracheAktuell()];
  return (
    <AuthRahmen titel={t.titel} unter={t.unter}>
      <Formular />
      <p className="auth-links">
        <span>
          {t.tippVor} <Link href="/login">{t.tippLink}</Link> {t.tippNach}
        </span>
        <span>{t.keineEmail}</span>
        <span>
          <Link href="/login">{t.zurueck}</Link>
        </span>
      </p>
    </AuthRahmen>
  );
}
