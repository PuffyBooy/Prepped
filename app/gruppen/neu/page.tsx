import type { Metadata } from "next";
import Link from "next/link";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { NeueGruppe } from "../Teile";
import { TEXTE } from "../texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].neu.meta };
}

/** Neue Gruppe anlegen (eigene Adresse, damit Menü und Links direkt hierher führen können) */
export default async function NeueGruppeSeite() {
  await nutzerPflicht();
  const t = TEXTE[await spracheAktuell()];
  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 8 }}>
        <Link href="/gruppen" className="knopf geist klein" style={{ justifySelf: "start" }}>
          {t.zurueckGruppen}
        </Link>
        <h1>{t.neu.titel}</h1>
      </header>
      <NeueGruppe />
    </main>
  );
}
