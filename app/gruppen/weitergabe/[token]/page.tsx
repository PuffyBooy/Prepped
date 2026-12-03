import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SchalterBeta from "@/components/SchalterBeta";
import { gruppenPfadVon } from "@/lib/gruppen-link";
import { nutzerPflicht } from "@/lib/session";
import { stufeName } from "@/lib/stufen";
import { teilenAn, weitergabeVorschlag, weitergabeZuToken } from "@/lib/teilen";
import { datumKurz } from "@/lib/zeit";
import { WeitergabeEinloesen } from "../../TeilenKnoepfe";

export const metadata: Metadata = { title: "Gruppe übernehmen", robots: { index: false, follow: false } };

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

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 8 }}>
        <Link href="/gruppen" className="knopf geist klein" style={{ justifySelf: "start" }}>
          ← Gruppen
        </Link>
        <div className="reihe" style={{ gap: 8 }}>
          <span className="abzeichen">Weitergabe</span>
          <SchalterBeta schalter="teilen" titel="Neue Funktion – noch im Test" />
        </div>
        <h1>Gruppe übernehmen</h1>
      </header>

      <section className="panel stapel" data-test="weitergabe-info">
        <p>
          Die Gruppe <b>{z.gruppe.name}</b>
          {z.gruppe.schuljahr ? ` (${z.gruppe.schuljahr})` : ""} gibt ihren Lernstoff weiter:{" "}
          <b data-test="weitergabe-themen">{z.themen === 1 ? "1 Thema" : `${z.themen} Themen`}</b>
          {z.gruppe.stufe !== null ? `, ${stufeName(z.gruppe.stufe)}` : ""}.
        </p>
        <p className="leise klein">
          Du legst eine neue Gruppe an und bist dort Gruppen-Admin. Die Themen werden kopiert – ohne Mitglieder, Fortschritt, Prüfungen und Dateien. Was ihr
          danach ändert, ändert nur eure Kopie.
        </p>
      </section>

      {z.status === "gueltig" ? (
        <>
          <WeitergabeEinloesen token={token} name={vorschlag.name} stufe={vorschlag.stufe} />
          <p className="leise klein">Der Link gilt bis {datumKurz(z.w.gueltigBis)} und nur einmal.</p>
        </>
      ) : (
        <section className="panel stapel" data-test="weitergabe-ungueltig">
          <h2>{z.status === "eingeloest" ? "Schon eingelöst" : "Link abgelaufen"}</h2>
          <p className="leise">
            {z.status === "eingeloest"
              ? "Dieser Link wurde schon verwendet. Jeder Link geht nur einmal – frag nach einem neuen."
              : "Dieser Link gilt nicht mehr. Bitte frag den Gruppen-Admin nach einem neuen."}
          </p>
          {z.status === "eingeloest" && z.w.eingeloestVon === ich.id && z.w.eingeloestKlasseId && (
            <Link href={(await gruppenPfadVon(z.w.eingeloestKlasseId)) ?? "/gruppen"} className="knopf geist" style={{ justifySelf: "start" }}>
              Zu deiner Gruppe
            </Link>
          )}
        </section>
      )}
    </main>
  );
}
