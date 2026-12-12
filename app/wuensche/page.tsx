import type { Metadata } from "next";
import Link from "next/link";
import WunschFormular from "@/components/WunschFormular";
import { notFound } from "next/navigation";
import { gruppeMitRechten } from "@/lib/gruppen";
import { idAusText } from "@/lib/eingaben";
import { nutzerPflicht } from "@/lib/session";
import { sichtbareKursIds } from "@/lib/kurse";
import { wuenscheLesen, wunschZiele } from "@/lib/wuensche";
import { datumKurz, ZEITZONE } from "@/lib/zeit";
import { SPRACHEN } from "@/lib/sprache";
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";
import WunschKnoepfe from "./WunschKnoepfe";
import { gruppenPfad } from "@/lib/kurz-id";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].metaTitel };
}

type Props = { searchParams: Promise<{ fuer?: string; gruppe?: string }> };

/**
 * Wunsch-Box: neuen Wunsch schreiben, bei anderen „Ich auch“ drücken, sehen was erledigt ist.
 * Mit ?gruppe=<id> die Wünsche einer Gruppe/Klasse (nur für deren Mitglieder, lib/gruppen.ts).
 */
export default async function WuenscheSeite({ searchParams }: Props) {
  const ich = await nutzerPflicht();
  const sp = await searchParams;
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  // Datum in der Sprache der Seite (Deutsch genau wie datumKurz)
  const datum = (d: Date | string | null | undefined) =>
    sprache === "de" || !d ? datumKurz(d) : new Date(d).toLocaleDateString(SPRACHEN[sprache].intl, { timeZone: ZEITZONE, day: "numeric", month: "short", year: "numeric" });
  const wofuer = (w: string) => (w === "Allgemein" ? t.allgemein : w);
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
        <h1>{t.titel}{gruppe ? ` · ${gruppe.g.name}` : ""}</h1>
        <p className="lead">
          {gruppe ? t.leadGruppe(gruppe.g.art === "gruppe") : t.lead}
        </p>
      </header>

      {(!gruppe || gruppe.rechte.beitragen) && (
        <section className="panel">
          <WunschFormular ziele={ziele} start={fuer} gruppe={gruppe?.g.id} />
        </section>
      )}

      <section className="stapel">
        <h2>{t.offen}</h2>
        {offen.length === 0 ? (
          <p className="leise">{t.keine}</p>
        ) : (
          <ul className="wunsch-liste">
            {offen.map((w) => (
              <li key={w.id} className="wunsch">
                <div className="wunsch-kopf">
                  {w.link ? (
                    <Link href={w.link} className="abzeichen" style={{ textDecoration: "none" }}>
                      {wofuer(w.wofuer)}
                    </Link>
                  ) : (
                    <span className="abzeichen grau">{wofuer(w.wofuer)}</span>
                  )}
                  <span className="leise klein mono">{datum(w.erstelltAm)}</span>
                  {w.vonMir && <span className="abzeichen art-test">{t.vonDir}</span>}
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
          <h2>{t.erledigt}</h2>
          <ul className="wunsch-liste">
            {erledigt.map((w) => (
              <li key={w.id} className="wunsch erledigt">
                <div className="wunsch-kopf">
                  <span className="abzeichen gruen">{t.erledigtAbzeichen}</span>
                  {w.link ? (
                    <Link href={w.link} className="abzeichen" style={{ textDecoration: "none" }}>
                      {wofuer(w.wofuer)}
                    </Link>
                  ) : (
                    <span className="abzeichen grau">{wofuer(w.wofuer)}</span>
                  )}
                  <span className="leise klein mono">{datum(w.erledigtAm)}</span>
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
