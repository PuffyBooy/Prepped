import type { Metadata } from "next";
import Link from "next/link";
import { NeuesThema } from "./ThemaFormulare";
import BaukastenStart from "./BaukastenStart";
import Ikon from "@/components/Ikon";
import FreigebenKnopf from "@/components/FreigebenKnopf";
import { faecherLesen, fachNamen } from "@/lib/inhalte";
import { budgetStand } from "@/lib/ki-bau";
import { kurseDerLehrkraft, themaInfosLesen, themenZuweisungen } from "@/lib/kurse";
import { lehrkraftPflicht } from "@/lib/session";
import { fachStil } from "@/lib/stile/faecher";
import { heuteInWien } from "@/lib/zeit";
import { spracheAktuell } from "@/lib/sprache-server";
import { meldung } from "@/lib/texte/meldungen";
import { geldIn, TEXTE } from "./texte";

export async function generateMetadata(): Promise<Metadata> {
  return { title: TEXTE[await spracheAktuell()].baukasten };
}

/**
 * Übersicht für Lehrkräfte (Etappe 6.3, Vorlage stoff.html): die eigenen Themen als Tabelle nach Fach, darunter „Neues Thema“
 * mit dem KI-Budget daneben. Ganz oben der automatische Themen-Bauer „Stoff hochladen – die KI macht die Themen“
 * (Admin: /admin/hochladen, Lehrkraft: /unterricht/stoff/hochladen), damit niemand Themen von Hand anlegen muss.
 * Anfängerfreundlich: heißt überall „Baukasten“ (/baukasten leitet hierher); ohne eigene Themen statt der Tabelle drei
 * Start-Karten (BaukastenStart.tsx), „Neues Thema“ rückt als „Oder: nur ein Thema anlegen“ darunter.
 */
export default async function StoffUebersicht() {
  const ich = await lehrkraftPflicht();
  const sprache = await spracheAktuell();
  const tx = TEXTE[sprache];
  const u = tx.uebersicht;
  const dollar = (mikro: number) => geldIn(mikro, sprache);
  const [faecher, namen, infos, zuweisungen, budget] = await Promise.all([
    faecherLesen({ auchUnsichtbare: true }),
    fachNamen(),
    themaInfosLesen(),
    themenZuweisungen(),
    budgetStand(ich),
  ]);
  const kurse = await kurseDerLehrkraft(ich, namen);
  const kursName = new Map(kurse.map((k) => [k.id, k.anzeige]));
  const meine = faecher
    .map((f) => ({ ...f, themen: f.themen.filter((t) => ich.rolle === "admin" || infos.get(t.id)?.besitzerId === ich.id) }))
    .filter((f) => f.themen.length > 0);
  const anzahl = meine.reduce((n, f) => n + f.themen.length, 0);
  const heute = heuteInWien();
  const faecherListe = [...namen].map(([slug, name]) => ({ slug, name })).sort((a, b) => a.name.localeCompare(b.name, "de"));
  const monat = u.monate[Number(heute.slice(5, 7)) - 1];
  // Admin baut allgemeinen Stoff der Stufe, Lehrkräfte ihre eigenen Themen
  const hochladenHref = ich.rolle === "admin" ? "/admin/hochladen" : "/unterricht/stoff/hochladen";

  return (
    <main className="seite la-seite">
      <Link href="/unterricht" className="la-zurueck">
        <Ikon name="zurueck" />
        {u.unterricht}
      </Link>
      <header className="la-skopf">
        <div>
          <span className="la-kicker">{u.unterricht}</span>
          <h1>
            <span className="la-hl">{tx.baukasten}</span>
          </h1>
          <p className="la-unter">{u.unter}</p>
        </div>
      </header>

      <nav className="la-reiter" aria-label={tx.bereiche}>
        <a href="#themen" className="an">
          {ich.rolle === "admin" ? u.alleThemen : u.meineThemen} <small>{anzahl}</small>
        </a>
        <Link href={hochladenHref}>{u.hochladenReiter}</Link>
        <a href="#neu">{u.neuesThema}</a>
        <Link href="/unterricht/material">{u.mediathek}</Link>
        <Link href="/unterricht/einreichungen">{u.einreichungen}</Link>
      </nav>

      {meine.length > 0 && (
        <section className="la-abschnitt la-autobau sticker gerade" data-auto-bau aria-label={u.stoffHochladen}>
          <span className="ikon-kachel lime">
            <Ikon name="kamera" />
          </span>
          <div>
            <h2>{u.autoTitel}</h2>
            <p>{u.autoText}</p>
          </div>
          <Link href={hochladenHref} className="knopf lime">
            <Ikon name="pfeil" groesse={18} />
            {u.stoffHochladen}
          </Link>
        </section>
      )}

      <section id="themen" className="la-abschnitt einstellung-bereich">
        {meine.length > 0 && (
          <div className="la-a-kopf">
            <div>
              <h2>{ich.rolle === "admin" ? u.alleThemen : u.meineThemen}</h2>
              <p>{u.zuweisen}</p>
            </div>
          </div>
        )}
        {meine.length === 0 ? (
          <BaukastenStart faecher={faecherListe} hochladenHref={hochladenHref} />
        ) : (
          <div className="la-kachel">
            <table className="la-tab la-themen-tab">
              <thead>
                <tr>
                  <th>{u.spalteThema}</th>
                  <th className="r">{u.spalteSeiten}</th>
                  <th>{u.spalteQuelle}</th>
                  <th>{u.spalteKurs}</th>
                  <th>
                    <span className="sr-only">{u.spalteAktion}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {meine.map((f) => [
                  <tr key={f.slug} className="la-gruppe">
                    <td colSpan={5}>
                      <span className="abz la-fach fach-farbe" style={fachStil(f.slug)}>
                        {f.name}
                      </span>
                    </td>
                  </tr>,
                  ...f.themen.map((t) => {
                    const zu = zuweisungen.get(t.id) ?? [];
                    return (
                      <tr key={t.id}>
                        <td>
                          <Link href={`/unterricht/stoff/thema/${t.id}`}>
                            <b>{t.titel}</b>
                          </Link>
                          {!t.sichtbar && (
                            <>
                              {" "}
                              <span className="abz leise">{tx.entwurf}</span>
                            </>
                          )}
                        </td>
                        <td className="r m" data-titel={u.spalteSeiten}>
                          {t.bereiche.length}
                        </td>
                        <td className="leise" data-titel={u.spalteQuelle}>
                          {t.quelle === "datei" ? u.ausDateien : "–"}
                        </td>
                        <td data-titel={u.spalteKurs}>
                          <span className="la-zuw">
                            {zu.map((kid) => (
                              <span key={kid} className="abz leise">
                                {kursName.get(kid) ?? tx.kurs(kid)}
                              </span>
                            ))}
                            {zu.length === 0 && !infos.get(t.id)?.fuerAlle && infos.get(t.id)?.besitzerId && (
                              <>
                                <span className="frei-zeile">{tx.nochNichtSichtbar}</span>
                                <FreigebenKnopf themaId={t.id} kurse={kurse.map((k) => ({ id: k.id, anzeige: k.anzeige }))} />
                              </>
                            )}
                          </span>
                        </td>
                        <td className="la-aktion">
                          <Link className="knopf geist klein" href={`/unterricht/stoff/thema/${t.id}`}>
                            <Ikon name="stift" groesse={15} />
                            {tx.bearbeiten}
                          </Link>
                        </td>
                      </tr>
                    );
                  }),
                ])}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section id="neu" className="la-abschnitt einstellung-bereich">
        <div className="la-a-kopf">
          <div>
            <h2>{meine.length === 0 ? u.nurEinThema : u.neuesThema}</h2>
            <p>{meine.length === 0 ? u.nurEinThemaText : u.neuesThemaText}</p>
          </div>
        </div>
        <div className="la-stoff-oben">
          <div className="sticker gerade la-formular">
            <NeuesThema
              faecher={faecherListe}
              kurse={kurse.map((k) => ({ id: k.id, name: k.anzeige, fach: k.fach }))}
              heute={heute}
            />
          </div>
          <section className="la-kachel la-budget" aria-label={u.kiSeitenbau}>
          <span className="la-kicker">{u.kiSeitenbau} · {monat}</span>
          {budget.aktiv ? (
            <>
              <div className="la-gross">
                {dollar(budget.verbraucht)}
                {budget.budget !== null && <small>{u.von} {dollar(budget.budget)}</small>}
              </div>
              {budget.budget !== null && budget.budget > 0 && (
                <div className="la-meter">
                  <i style={{ width: `${Math.min(100, Math.round((budget.verbraucht / budget.budget) * 100))}%` }} />
                </div>
              )}
              <p>{budget.budget === null ? u.verbrauchtAdmin : u.verbraucht}</p>
              {budget.budget !== null && (
                <div className="la-frei">
                  {u.nochFrei} <b>{dollar(Math.max(0, budget.budget - budget.verbraucht))}</b>
                </div>
              )}
            </>
          ) : (
            <p>{meldung(budget.grund, sprache)}</p>
          )}
          </section>
        </div>
      </section>
    </main>
  );
}
