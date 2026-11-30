import type { Metadata } from "next";
import Link from "next/link";
import { nutzerPflicht } from "@/lib/session";
import { NeueGruppe } from "../Teile";

export const metadata: Metadata = { title: "Neue Gruppe" };

/** Neue Gruppe anlegen (eigene Adresse, damit Menü und Links direkt hierher führen können) */
export default async function NeueGruppeSeite() {
  await nutzerPflicht();
  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 8 }}>
        <Link href="/gruppen" className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← Gruppen
        </Link>
        <h1>Neue Gruppe</h1>
      </header>
      <NeueGruppe />
    </main>
  );
}
