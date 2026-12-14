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
import { spracheAktuell } from "@/lib/sprache-server";
import { TEXTE } from "./texte";
import { zeitText } from "../sprachtexte";
import LehrerLive from "@/components/lehrer/LehrerLive";
import { einreichungStand } from "@/lib/lehrer-live";
import { schalterAn } from "@/lib/schalter";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].meta };
}

/** Uploads von Schülern an die Kurse dieser Lehrkraft: ansehen, annehmen (→ Material) oder ablehnen. Reiter „Offen“ und „Erledigt“. */
export default async function EinreichungenSeite({ searchParams }: { searchParams: Promise<{ ansicht?: string }> }) {
  const ich = await lehrkraftPflicht();
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  const datumMitZeit = (wert: Date) => zeitText(wert, sprache);
  const [liste, faecher, infos] = await Promise.all([einreichungenFuerLehrkraft(ich, await fachNamen()), faecherLesen({ auchUnsichtbare: true }), themaInfosLesen()]);
  const themen = faecher.flatMap((f) =>
    f.themen.filter((t) => ich.rolle === "admin" || infos.get(t.id)?.besitzerId === ich.id).map((t) => ({ id: t.id, name: `${f.name} · ${t.titel}` })),
  );
  const offen = liste.filter((e) => e.status === "neu");
  const erledigt = liste.filter((e) => e.status !== "neu");
  const zeigeErledigt = (await searchParams).ansicht === "erledigt";
  // Ausbau interaktiv (Schalter „lehrer_live“): neue Einreichungen erscheinen ohne Neuladen und werden kurz hervorgehoben
  const live = (await schalterAn("lehrer_live", ich)) ? await einreichungStand(ich) : null;

  const inhalt = (
    <main className="seite la-seite">
      <Link href="/unterricht" className="la-zurueck">
        <Ikon name="zurueck" />
        {t.zurueck}
      </Link>
      <header className="la-skopf">
        <div>
          <span className="la-kicker">{t.kicker}</span>
          <h1>{t.titel}</h1>
          <p className="la-unter">
            {t.unter} <Link href="/unterricht/material">{t.material}</Link>.
          </p>
        </div>
      </header>

      <nav className="la-reiter" aria-label={t.titel}>
        <Link href="/unterricht/einreichungen" aria-current={zeigeErledigt ? undefined : "page"}>
          {t.offen} <small>{offen.length}</small>
        </Link>
        <Link href="/unterricht/einreichungen?ansicht=erledigt" aria-current={zeigeErledigt ? "page" : undefined}>
          {t.erledigt} <small>{erledigt.length}</small>
        </Link>
      </nav>

      {!zeigeErledigt && (
        <section className="panel stapel">
          {offen.length === 0 ? (
            erledigt.length === 0 ? (
              <LeerZustand
                ikon="einreichungen"
                titel={t.leerTitel}
                text={t.leerText}
                knopf={{ href: "/unterricht/einladungen", text: t.einladen }}
              />
            ) : (
              <p className="leise">{t.nichtsNeues}</p>
            )
          ) : (
            <ul className="wunsch-liste">
              {offen.map((e) => (
                <li key={e.id} className="wunsch" data-einreichung={e.id}>
                  <div className="wunsch-kopf">
                    <span className="abz leise">{e.kurs}</span>
                    <span className="leise klein">
                      {t.von} <b className="mono">{e.autor}</b> · {datumMitZeit(e.erstelltAm)} · {groesseText(e.groesse)}
                    </span>
                  </div>
                  <p className="wunsch-text mono">{e.dateiname}</p>
                  {e.notiz && <p className="wunsch-antwort">{t.notiz(e.notiz)}</p>}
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
            <p className="leise">{t.nochNichts}</p>
          ) : (
            <ul className="wunsch-liste">
              {erledigt.map((e) => (
                <li key={e.id} className="wunsch erledigt" data-einreichung={e.id}>
                  <div className="wunsch-kopf">
                    {e.status === "verarbeitet" ? <span className="abz live">{t.angenommen}</span> : <span className="abz leise">{t.abgelehnt}</span>}
                    <span className="abz leise">{e.kurs}</span>
                    <span className="leise klein">
                      {t.von} <b className="mono">{e.autor}</b> · {datumMitZeit(e.erstelltAm)}
                    </span>
                  </div>
                  <p className="wunsch-text mono">{e.dateiname}</p>
                  {e.antwort && <p className="wunsch-antwort">{t.antwort(e.antwort)}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
  return live ? (
    <LehrerLive start={{ ...live, kurse: {} }} themen={{}} nurEinreichungen>
      {inhalt}
    </LehrerLive>
  ) : (
    inhalt
  );
}
