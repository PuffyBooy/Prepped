import type { Metadata } from "next";
import Link from "next/link";
import KlasseAnlegen from "./KlasseAnlegen";
import { klassenDerLehrkraft } from "@/lib/klassen";
import { lehrkraftPflicht } from "@/lib/session";

export const metadata: Metadata = { title: "Unterricht" };

/** Startseite für Lehrkräfte: eigene Klassen und eine neue anlegen. */
export default async function UnterrichtSeite() {
  const ich = await lehrkraftPflicht();
  const klassen = await klassenDerLehrkraft(ich);

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <h1>Unterricht</h1>
        <p className="lead">
          Deine Klassen. Schüler treten mit dem Klassen-Code bei oder du legst ihnen Accounts an. Aufgabenblätter haken sie ab, du siehst,
          wer wie viel hat und wo es Fragen gibt.
        </p>
      </header>

      {klassen.length === 0 ? (
        <p className="panel leise">Noch keine Klasse. Leg unten deine erste an.</p>
      ) : (
        <ul className="klassen-liste">
          {klassen.map((k) => (
            <li key={k.id}>
              <Link href={`/unterricht/${k.id}`} className="panel klassen-karte">
                <b>{k.name}</b>
                <span className="leise klein">
                  {k.schuljahr ? `${k.schuljahr} · ` : ""}
                  {k.schueler} Schüler · {k.blaetter} {k.blaetter === 1 ? "Blatt" : "Blätter"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <KlasseAnlegen />
    </main>
  );
}
