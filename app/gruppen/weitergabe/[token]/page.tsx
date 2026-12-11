import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SchalterBeta from "@/components/SchalterBeta";
import { gruppenPfadVon } from "@/lib/gruppen-link";
import { nutzerPflicht } from "@/lib/session";
import { spracheAktuell } from "@/lib/sprache-server";
import { teilenAn, weitergabeVorschlag, weitergabeZuToken } from "@/lib/teilen";
import { WeitergabeEinloesen } from "../../TeilenKnoepfe";
import { TEXTE } from "../../texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].teilen.meta, robots: { index: false, follow: false } };
}

type Props = { params: Promise<{ token: string }> };

/**
 * Seite hinter dem Weitergabe-Link (Etappe 5, Schalter „teilen“, lib/teilen.ts): Name der Gruppe und Zahl der Themen,
 * darunter das Formular für die neue Gruppe (Name und Stufe vorgeschlagen). Unbekannter Link oder Schalter aus → nicht gefunden.
 */
export default async function WeitergabeSeite({ params }: Props) {
  const ich = await nutzerPflicht();
  if (!(await teilenAn(ich))) notFound();
  const { token } = await params;
  const z = await weitergabeZuToken(token);
  if (!z) notFound();
  const vorschlag = weitergabeVorschlag(z.gruppe);
  const tx = TEXTE[await spracheAktuell()];
  const t = tx.teilen;

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 8 }}>
        <Link href="/gruppen" className="knopf geist klein" style={{ justifySelf: "start" }}>
          {tx.zurueckGruppen}
        </Link>
        <div className="reihe" style={{ gap: 8 }}>
          <span className="abzeichen">{t.weitergabe}</span>
          <SchalterBeta schalter="teilen" titel={tx.neueFunktionTest} />
        </div>
        <h1>{t.uebernehmen}</h1>
      </header>

      <section className="panel stapel" data-test="weitergabe-info">
        <p>
          {t.gibtWeiter(
            z.gruppe.name,
            z.gruppe.schuljahr ?? "",
            <b data-test="weitergabe-themen">{t.themen(z.themen)}</b>,
            z.gruppe.stufe !== null ? tx.stufe(z.gruppe.stufe) : null,
          )}
        </p>
        <p className="leise klein">{t.kopieText}</p>
      </section>

      {z.status === "gueltig" ? (
        <>
          <WeitergabeEinloesen token={token} name={vorschlag.name} stufe={vorschlag.stufe} />
          <p className="leise klein">{t.gueltigBis(tx.datum(z.w.gueltigBis))}</p>
        </>
      ) : (
        <section className="panel stapel" data-test="weitergabe-ungueltig">
          <h2>{z.status === "eingeloest" ? t.schonEingeloest : t.abgelaufen}</h2>
          <p className="leise">
            {z.status === "eingeloest" ? t.eingeloestText : t.abgelaufenText}
          </p>
          {z.status === "eingeloest" && z.w.eingeloestVon === ich.id && z.w.eingeloestKlasseId && (
            <Link href={(await gruppenPfadVon(z.w.eingeloestKlasseId)) ?? "/gruppen"} className="knopf geist" style={{ justifySelf: "start" }}>
              {t.zuDeiner}
            </Link>
          )}
        </section>
      )}
    </main>
  );
}
