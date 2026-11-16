import type { Metadata } from "next";
import Link from "next/link";
import WunschFormular from "@/components/WunschFormular";
import { nutzerPflicht } from "@/lib/session";
import { sichtbareKursIds } from "@/lib/kurse";
import { wuenscheLesen, wunschZiele } from "@/lib/wuensche";
import { datumKurz } from "@/lib/zeit";
import WunschKnoepfe from "./WunschKnoepfe";

export const metadata: Metadata = { title: "Stoff wünschen" };

type Props = { searchParams: Promise<{ fuer?: string }> };

/** Wunsch-Box: neuen Wunsch schreiben, bei anderen „Ich auch“ drücken, sehen was erledigt ist. */
export default async function WuenscheSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  // Schüler sehen Wünsche ihrer Kurse und allgemeine, Lehrkräfte die ihrer Kurse, der Admin alle
  const kursIds = await sichtbareKursIds(ich);
  const [ziele, alle] = await Promise.all([wunschZiele(ich.rolle === "admin"), wuenscheLesen(ich.id, { kursIds })]);
  const fuer = (await searchParams).fuer ?? "";
  const offen = alle.filter((w) => w.status === "offen");
  const erledigt = alle
    .filter((w) => w.status === "erledigt")
    .sort((a, b) => (b.erledigtAm?.getTime() ?? 0) - (a.erledigtAm?.getTime() ?? 0))
    .slice(0, 20);

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        <h1>Stoff wünschen</h1>
        <p className="lead">Fehlt dir etwas? Mehr Übungen, Lernkarten, ein neues Thema? Schreib es rein. Was sich viele wünschen, kommt zuerst dran.</p>
      </header>

      <section className="panel">
        <WunschFormular ziele={ziele} start={fuer} />
      </section>

      <section className="stapel">
        <h2>Offene Wünsche</h2>
        {offen.length === 0 ? (
          <p className="leise">Noch keine. Sei die oder der Erste!</p>
        ) : (
          <ul className="wunsch-liste">
            {offen.map((w) => (
              <li key={w.id} className="wunsch">
                <div className="wunsch-kopf">
                  {w.link ? (
                    <Link href={w.link} className="abzeichen" style={{ textDecoration: "none" }}>
                      {w.wofuer}
                    </Link>
                  ) : (
                    <span className="abzeichen grau">{w.wofuer}</span>
                  )}
                  <span className="leise klein mono">{datumKurz(w.erstelltAm)}</span>
                  {w.vonMir && <span className="abzeichen art-test">von dir</span>}
                </div>
                <p className="wunsch-text">{w.text}</p>
                <WunschKnoepfe id={w.id} stimmen={w.stimmen} ichAuch={w.ichAuch} vonMir={w.vonMir} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {erledigt.length > 0 && (
        <section className="stapel">
          <h2>Erledigt</h2>
          <ul className="wunsch-liste">
            {erledigt.map((w) => (
              <li key={w.id} className="wunsch erledigt">
                <div className="wunsch-kopf">
                  <span className="abzeichen gruen">✓ erledigt</span>
                  {w.link ? (
                    <Link href={w.link} className="abzeichen" style={{ textDecoration: "none" }}>
                      {w.wofuer}
                    </Link>
                  ) : (
                    <span className="abzeichen grau">{w.wofuer}</span>
                  )}
                  <span className="leise klein mono">{datumKurz(w.erledigtAm)}</span>
                </div>
                <p className="wunsch-text">{w.text}</p>
                {w.antwort && <p className="wunsch-antwort">💬 {w.antwort}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
