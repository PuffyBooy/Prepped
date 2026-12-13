import type { Metadata } from "next";
import Link from "next/link";
import FarbmodusWahl from "@/components/FarbmodusWahl";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "../texte";
import "../eltern-plus.css";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaDanke, robots: { index: false, follow: false } };
}

/**
 * Bezahlen für Plus: Rückkehr der Eltern von der Stripe-Kasse (ohne Login). Freigeschaltet wird über den Webhook,
 * nicht über diese Seite – sie sagt nur Danke.
 */
export default async function ElternPlusDankeSeite() {
  const t = TEXTE[await spracheAktuell()];
  return (
    <main className="zentriert">
      <div className="ecke-rechts">
        <FarbmodusWahl />
      </div>
      <div className="karte-schmal stapel ep-karte" data-eltern-plus="danke">
        <span className="tag">{t.tag}</span>
        <h1>{t.danke.titel}</h1>
        <p>{t.danke.text}</p>
        <p className="leise">{t.danke.mail}</p>
        <Link href="/" className="leise klein" style={{ justifySelf: "start" }}>
          {t.wasIst}
        </Link>
      </div>
    </main>
  );
}
