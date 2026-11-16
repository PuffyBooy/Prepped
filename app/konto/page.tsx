import type { Metadata } from "next";
import Link from "next/link";
import MeineDaten from "./MeineDaten";
import PasswortAendern from "./PasswortAendern";
import { kiEinwilligungLesen } from "@/lib/einwilligung";
import { nutzerPflicht } from "@/lib/session";

export const metadata: Metadata = { title: "Mein Konto" };

export default async function KontoSeite() {
  const nutzer = await nutzerPflicht();
  const ki = await kiEinwilligungLesen(nutzer.id);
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
      <MeineDaten kiErteiltAm={ki.erteilt && ki.am ? ki.am.toISOString() : null} istAdmin={nutzer.rolle === "admin"} benutzername={nutzer.benutzername} />
      <p className="leise klein">
        Mehr dazu in der <Link href="/datenschutz">Datenschutzerklärung</Link>.
      </p>
    </main>
  );
}
