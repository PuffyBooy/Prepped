import type { Metadata } from "next";
import Link from "next/link";
import Formular from "./Formular";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import { auth } from "@/lib/auth";
import { zuSacreCoeurWennAn } from "@/lib/sacre-coeur-abfrage";

export const metadata: Metadata = { title: "Neues Passwort", robots: { index: false, follow: false } };

type Props = { searchParams: Promise<{ token?: string; neu?: string }> };

export default async function PasswortNeuSeite({ searchParams }: Props) {
  const { token = "", neu } = await searchParams;
  // Token kennt nur Sacré Coeur (Link aus einer Mail von dort, vor dem Umzug)? → dorthin, mit gleichem Link
  if (token && !(await (await auth.$context).internalAdapter.findVerificationValue(`reset-password:${token}`))) await zuSacreCoeurWennAn();
  return (
    <main className="zentriert">
      <div className="ecke-rechts">
        <FarbmodusWahl />
      </div>
      <div className="karte-schmal stapel">
        <div className="stapel" style={{ gap: 6 }}>
          <span className="tag">{neu ? "Willkommen" : "Passwort"}</span>
          <h1>{neu ? "Leg dein Passwort fest" : "Neues Passwort"}</h1>
          {neu && <p className="leise">Danach meldest du dich mit deinem Benutzernamen oder deiner E-Mail-Adresse an.</p>}
        </div>
        {token ? (
          <Formular token={token} />
        ) : (
          <p className="meldung fehler">
            Der Link ist unvollständig. <Link href="/passwort-vergessen">Neuen Link anfordern</Link>
          </p>
        )}
      </div>
    </main>
  );
}
