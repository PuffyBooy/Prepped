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
          <h1>
            Ace <span style={{ color: "var(--accent)" }}>It</span>
          </h1>
        </div>
        <LoginFormular />
      </div>
    </main>
  );
}
