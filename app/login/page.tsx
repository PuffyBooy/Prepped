import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginFormular from "./LoginFormular";
import Logo from "@/components/Logo";
import { nutzerLesen } from "@/lib/session";

export const metadata: Metadata = { title: "Anmelden" };

export default async function LoginSeite() {
  if (await nutzerLesen()) redirect("/");
  return (
    <main className="zentriert">
      <div className="karte-schmal stapel">
        <div className="stapel" style={{ gap: 6 }}>
          <h1 className="logo" style={{ fontSize: 44 }}>
            <Logo groesse={48} />
          </h1>
          <p className="leise">Alles für die nächste Prüfung, abgehakt.</p>
        </div>
        <LoginFormular />
      </div>
    </main>
  );
}
