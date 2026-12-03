import type { Metadata } from "next";
import Link from "next/link";
import WunschFormular from "@/components/WunschFormular";
import { notFound } from "next/navigation";
import { gruppeMitRechten } from "@/lib/gruppen";
import { idAusText } from "@/lib/eingaben";
import { nutzerPflicht } from "@/lib/session";
import { sichtbareKursIds } from "@/lib/kurse";
import { wuenscheLesen, wunschZiele } from "@/lib/wuensche";
import { datumKurz } from "@/lib/zeit";
import WunschKnoepfe from "./WunschKnoepfe";
import { gruppenPfad } from "@/lib/kurz-id";

export const metadata: Metadata = { title: "Stoff wünschen" };

type Props = { searchParams: Promise<{ fuer?: string; gruppe?: string }> };

/**
 * Wunsch-Box: neuen Wunsch schreiben, bei anderen „Ich auch“ drücken, sehen was erledigt ist.
 * Mit ?gruppe=<id> die Wünsche einer Gruppe/Klasse (nur für deren Mitglieder, lib/gruppen.ts).
 */
export default async function WuenscheSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const sp = await searchParams;
  const gruppe = sp.gruppe ? await gruppeMitRechten(ich, idAusText(sp.gruppe) ?? 0) : null;
  if (sp.gruppe && !gruppe) notFound();
  // Schüler sehen Wünsche ihrer Kurse und allgemeine, Lehrkräfte die ihrer Kurse, der Admin alle
  const kursIds = await sichtbareKursIds(ich);
  const [ziele, alle] = await Promise.all([
    wunschZiele(ich.rolle === "admin"),
    wuenscheLesen(ich.id, { kursIds, demo: ich.demo, klasseId: gruppe?.g.id ?? null }),
  ]);
  const fuer = sp.fuer ?? "";
  const offen = alle.filter((w) => w.status === "offen");
  const erledigt = alle
    .filter((w) => w.status === "erledigt")
    .sort((a, b) => (b.erledigtAm?.getTime() ?? 0) - (a.erledigtAm?.getTime() ?? 0))
    .slice(0, 20);

  return (
    <main className="seite">
      <header className="stapel" style={{ gap: 6 }}>
        {gruppe && (
          <Link href={gruppenPfad(gruppe.g)} className="knopf geist klein" style={{ justifySelf: "start" }}>
            ← {gruppe.g.name}
          </Link>
        )}
        <h1>Stoff wünschen{gruppe ? ` · ${gruppe.g.name}` : ""}</h1>
        <p className="lead">
          {gruppe ? `Fehlt euch etwas? Nur die ${gruppe.g.art === "gruppe" ? "Gruppe" : "Klasse"} sieht diese Wünsche.` : "Fehlt dir etwas? Schreib es rein."}
        </p>
      </header>

      {(!gruppe || gruppe.rechte.beitragen) && (
        <section className="panel">
          <WunschFormular ziele={ziele} start={fuer} gruppe={gruppe?.g.id} />
        </section>
      )}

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
