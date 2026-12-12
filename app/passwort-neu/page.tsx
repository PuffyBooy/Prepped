import type { Metadata } from "next";
import Link from "next/link";
import Formular from "./Formular";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import { auth } from "@/lib/auth";
import { zuSacreCoeurWennAn } from "@/lib/sacre-coeur-abfrage";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel, robots: { index: false, follow: false } };
}

type Props = { searchParams: Promise<{ token?: string; neu?: string }> };

export default async function PasswortNeuSeite({ searchParams }: Props) {
  const { token = "", neu } = await searchParams;
  const t = TEXTE[await spracheAktuell()];
  // Token kennt nur Sacré Coeur (Link aus einer Mail von dort, vor dem Umzug)? → dorthin, mit gleichem Link
  if (token && !(await (await auth.$context).internalAdapter.findVerificationValue(`reset-password:${token}`))) await zuSacreCoeurWennAn();
  return (
    <main className="zentriert">
      <div className="ecke-rechts">
        <FarbmodusWahl />
      </div>
      <div className="karte-schmal stapel">
        <div className="stapel" style={{ gap: 6 }}>
          <span className="tag">{neu ? t.willkommen : t.passwort}</span>
          <h1>{neu ? t.festlegen : t.neuesPasswort}</h1>
          {neu && <p className="leise">{t.danach}</p>}
        </div>
        {token ? (
          <Formular token={token} />
        ) : (
          <p className="meldung fehler">
            {t.unvollstaendig} <Link href="/passwort-vergessen">{t.neuerLink}</Link>
          </p>
        )}
      </div>
    </main>
  );
}
