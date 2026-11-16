import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginFormular from "./LoginFormular";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import Logo from "@/components/Logo";
import { nutzerLesen } from "@/lib/session";

export const metadata: Metadata = { title: "Anmelden" };

type Props = { searchParams: Promise<{ passwort?: string }> };

export default async function LoginSeite({ searchParams }: Props) {
  const { passwort } = await searchParams;
  if (await nutzerLesen()) redirect("/");
  return (
    <main className="zentriert">
      <div className="ecke-rechts">
        <FarbmodusWahl />
      </div>
      <div className="karte-schmal stapel">
        <div className="stapel" style={{ gap: 6 }}>
          <h1 className="logo" style={{ fontSize: 44 }}>
            <Logo groesse={48} />
          </h1>
          <p className="leise">Alles für die nächste Prüfung, abgehakt.</p>
          <Link href="/" className="klein">
            ← Was ist Prepped?
          </Link>
        </div>
        <LoginFormular meldung={passwort === "neu" ? "Dein neues Passwort ist gespeichert. Melde dich jetzt damit an." : undefined} />
      </div>
    </main>
  );
}
