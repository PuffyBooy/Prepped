import type { Metadata } from "next";
import Link from "next/link";
import Entscheiden from "./Entscheiden";
import Ikon from "@/components/Ikon";
import LeerZustand from "@/components/LeerZustand";
import { einreichungenFuerLehrkraft } from "@/lib/einreichungen";
import { faecherLesen, fachNamen } from "@/lib/inhalte";
import { themaInfosLesen } from "@/lib/kurse";
import { groesseText } from "@/lib/mitschriften";
import { lehrkraftPflicht } from "@/lib/session";
import { datumMitZeit } from "@/lib/zeit";

export const metadata: Metadata = { title: "Einreichungen" };

/** Uploads von Schülern an die Kurse dieser Lehrkraft: ansehen, annehmen (→ Material) oder ablehnen. Reiter „Offen“ und „Erledigt“. */
export default async function EinreichungenSeite({ searchParams }: { searchParams: Promise<{ ansicht?: string }> }) {
  const ich = await lehrkraftPflicht();
  const [liste, faecher, infos] = await Promise.all([einreichungenFuerLehrkraft(ich, await fachNamen()), faecherLesen({ auchUnsichtbare: true }), themaInfosLesen()]);
  const themen = faecher.flatMap((f) =>
    f.themen.filter((t) => ich.rolle === "admin" || infos.get(t.id)?.besitzerId === ich.id).map((t) => ({ id: t.id, name: `${f.name} · ${t.titel}` })),
  );
  const offen = liste.filter((e) => e.status === "neu");
  const erledigt = liste.filter((e) => e.status !== "neu");
  const zeigeErledigt = (await searchParams).ansicht === "erledigt";

  return (
    <main className="seite la-seite">
      <Link href="/unterricht" className="la-zurueck">
        <Ikon name="zurueck" />
        Unterricht
      </Link>
      <header className="la-skopf">
        <div>
          <span className="la-kicker">Von Schülern</span>
          <h1>Einreichungen</h1>
          <p className="la-unter">
            Was deine Schüler hochgeladen haben. Angenommenes landet im <Link href="/unterricht/material">Material</Link>.
          </p>
        </div>
      </header>

      <nav className="la-reiter" aria-label="Einreichungen">
        <Link href="/unterricht/einreichungen" aria-current={zeigeErledigt ? undefined : "page"}>
          Offen <small>{offen.length}</small>
        </Link>
        <Link href="/unterricht/einreichungen?ansicht=erledigt" aria-current={zeigeErledigt ? "page" : undefined}>
          Erledigt <small>{erledigt.length}</small>
        </Link>
      </nav>

      {!zeigeErledigt && (
        <section className="panel stapel">
          {offen.length === 0 ? (
            erledigt.length === 0 ? (
              <LeerZustand
                ikon="einreichungen"
                titel="Noch nichts eingereicht"
                text="Deine Schüler:innen können dir Fotos und Mitschriften schicken, sobald sie in einem Kurs sind."
                knopf={{ href: "/unterricht/einladungen", text: "Schüler:innen einladen" }}
              />
            ) : (
              <p className="leise">Nichts Neues.</p>
            )
          ) : (
            <ul className="wunsch-liste">
              {offen.map((e) => (
                <li key={e.id} className="wunsch">
                  <div className="wunsch-kopf">
                    <span className="abz leise">{e.kurs}</span>
                    <span className="leise klein">
                      von <b className="mono">{e.autor}</b> · {datumMitZeit(e.erstelltAm)} · {groesseText(e.groesse)}
                    </span>
                  </div>
                  <p className="wunsch-text mono">{e.dateiname}</p>
                  {e.notiz && <p className="wunsch-antwort">Notiz: {e.notiz}</p>}
                  <Entscheiden id={e.id} themen={themen} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {zeigeErledigt && (
        <section className="panel stapel">
          {erledigt.length === 0 ? (
            <p className="leise">Noch nichts entschieden.</p>
          ) : (
            <ul className="wunsch-liste">
              {erledigt.map((e) => (
                <li key={e.id} className="wunsch erledigt">
                  <div className="wunsch-kopf">
                    {e.status === "verarbeitet" ? <span className="abz live">angenommen</span> : <span className="abz leise">abgelehnt</span>}
                    <span className="abz leise">{e.kurs}</span>
                    <span className="leise klein">
                      von <b className="mono">{e.autor}</b> · {datumMitZeit(e.erstelltAm)}
                    </span>
                  </div>
                  <p className="wunsch-text mono">{e.dateiname}</p>
                  {e.antwort && <p className="wunsch-antwort">Antwort: {e.antwort}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}
