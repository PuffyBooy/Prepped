import "../etappe14.css";
import "@/components/genetik/genetik.css";
import type { Metadata } from "next";
import Link from "next/link";
import SchalterBeta from "@/components/SchalterBeta";
import Genetik from "@/components/genetik/Genetik";
import { GENETIK_TEXTE } from "@/components/genetik/texte";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: GENETIK_TEXTE[await spracheAktuell()].titel };
}

/** Schalter genetik: Kreuzungsquadrat und Mutationen zum Ausprobieren (lib/genetik.ts). Ohne KI – auch unter 14 nutzbar. */
export default async function GenetikSeite() {
  await nutzerPflicht();
  const t = GENETIK_TEXTE[await spracheAktuell()];
  return (
    <main className="seite" style={{ maxWidth: 960 }}>
      <header className="stapel" style={{ gap: 6 }}>
        <p className="kicker brotkrumen">
          <Link href="/uebungen">{t.kicker}</Link> <span aria-hidden>/</span> {t.titel}
        </p>
        <h1>
          {t.h1}
          <span className="mark">{t.h1Mark}</span> <SchalterBeta schalter="genetik" />
        </h1>
        <p className="lead">{t.lead}</p>
      </header>
      <Genetik />
    </main>
  );
}
