import Link from "next/link";
import Ikon from "@/components/Ikon";
import SchalterBeta from "@/components/SchalterBeta";

/** Etappe 11: Bereich „Vokabeln & Verben“ auf der Themen-Seite eines Sprach-Fachs (Schalter sprachen_trainer) */
export default function SprachEinstieg({ href }: { href: string }) {
  return (
    <section className="sp-einstieg" aria-labelledby="sp-einstieg-titel">
      <span className="sp-einstieg-symbol" aria-hidden>
        <Ikon name="karten" groesse={22} />
      </span>
      <div className="stapel" style={{ gap: 4 }}>
        <h2 id="sp-einstieg-titel">
          Vokabeln &amp; Verben <SchalterBeta schalter="sprachen_trainer" titel="Neu: Vokabeln tippen und Verben konjugieren" />
        </h2>
        <p className="leise" style={{ margin: 0 }}>
          Vokabeln tippen statt ankreuzen, mit Wiederholung nach deinem Lernstand – und Verb-Tabellen zum Ausfüllen.
        </p>
      </div>
      <Link href={href} className="knopf" data-sprachen-einstieg>
        Öffnen <Ikon name="weiter" groesse={16} />
      </Link>
    </section>
  );
}
