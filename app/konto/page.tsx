import type { Metadata } from "next";
import PasswortAendern from "./PasswortAendern";
import { nutzerPflicht } from "@/lib/session";

export const metadata: Metadata = { title: "Mein Konto" };

export default async function KontoSeite() {
  const nutzer = await nutzerPflicht();
  return (
    <main className="seite" style={{ maxWidth: 560 }}>
      <header>
        <span className="tag">Mein Konto</span>
        <h1>{nutzer.benutzername}</h1>
      </header>
      <PasswortAendern />
      <p className="leise klein">
        Passwort vergessen? Dann kann der Admin dir ein neues setzen. Danach hier gleich wieder ändern.
      </p>
    </main>
  );
}
