import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginFormular from "./LoginFormular";
import { nutzerLesen } from "@/lib/session";

export const metadata: Metadata = { title: "Anmelden" };

export default async function LoginSeite() {
  if (await nutzerLesen()) redirect("/");
  return (
    <main className="zentriert">
      <div className="karte-schmal stapel">
        <div className="stapel" style={{ gap: 6 }}>
          <span className="tag">Lernseite unserer Klasse</span>
          <h1>
            Sacre<span style={{ color: "var(--accent)" }}>Lernen</span>
          </h1>
        </div>
        <LoginFormular />
      </div>
    </main>
  );
}
