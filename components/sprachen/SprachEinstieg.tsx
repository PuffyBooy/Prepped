import Link from "next/link";
import Ikon from "@/components/Ikon";
import SchalterBeta from "@/components/SchalterBeta";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";

/** Etappe 11: Bereich „Vokabeln & Verben“ auf der Themen-Seite eines Sprach-Fachs (Schalter sprachen_trainer) */
export default async function SprachEinstieg({ href }: { href: string }) {
  const t = TEXTE[await spracheAktuell()];
  return (
    <section className="sp-einstieg" aria-labelledby="sp-einstieg-titel">
      <span className="sp-einstieg-symbol" aria-hidden>
        <Ikon name="karten" groesse={22} />
      </span>
      <div className="stapel" style={{ gap: 4 }}>
        <h2 id="sp-einstieg-titel">
          {t.titel} <SchalterBeta schalter="sprachen_trainer" titel={t.betaTitel} />
        </h2>
        <p className="leise" style={{ margin: 0 }}>
          {t.einstieg}
        </p>
      </div>
      <Link href={href} className="knopf" data-sprachen-einstieg>
        {t.oeffnen} <Ikon name="weiter" groesse={16} />
      </Link>
    </section>
  );
}
