import type { Metadata } from "next";
import Link from "next/link";
import { NeuesThema } from "./ThemaFormulare";
import BaukastenStart from "./BaukastenStart";
import Ikon from "@/components/Ikon";
import FreigebenKnopf from "@/components/FreigebenKnopf";
import { faecherLesen, fachNamen } from "@/lib/inhalte";
import { budgetStand, dollar } from "@/lib/ki-bau";
import { kurseDerLehrkraft, themaInfosLesen, themenZuweisungen } from "@/lib/kurse";
import { lehrkraftPflicht } from "@/lib/session";
import { fachStil } from "@/lib/stile/faecher";
import { heuteInWien } from "@/lib/zeit";

export const metadata: Metadata = { title: "Baukasten" };

const MONATE = ["Jänner", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];

/**
 * Übersicht für Lehrkräfte (Etappe 6.3, Vorlage stoff.html): die eigenen Themen als Tabelle nach Fach, darunter „Neues Thema“
 * mit dem KI-Budget daneben. Ganz oben der automatische Themen-Bauer „Stoff hochladen – die KI macht die Themen“
 * (Admin: /admin/hochladen, Lehrkraft: /unterricht/stoff/hochladen), damit niemand Themen von Hand anlegen muss.
 * Anfängerfreundlich: heißt überall „Baukasten“ (/baukasten leitet hierher); ohne eigene Themen statt der Tabelle drei
 * Start-Karten (BaukastenStart.tsx), „Neues Thema“ rückt als „Oder: nur ein Thema anlegen“ darunter.
 */
export default async function StoffUebersicht() {
  const ich = await lehrkraftPflicht();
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
  const monat = MONATE[Number(heute.slice(5, 7)) - 1];
  // Admin baut allgemeinen Stoff der Stufe, Lehrkräfte ihre eigenen Themen
  const hochladenHref = ich.rolle === "admin" ? "/admin/hochladen" : "/unterricht/stoff/hochladen";

  return (
    <main className="seite la-seite">
      <Link href="/unterricht" className="la-zurueck">
        <Ikon name="zurueck" />
        Unterricht
      </Link>
      <header className="la-skopf">
        <div>
          <span className="la-kicker">Unterricht</span>
          <h1>
            <span className="la-hl">Baukasten</span>
          </h1>
          <p className="la-unter">Hier baust du Lernseiten für deine Klassen – mit KI, aus Vorlagen oder selbst.</p>
        </div>
      </header>

      <nav className="la-reiter" aria-label="Bereiche">
        <a href="#themen" className="an">
          {ich.rolle === "admin" ? "Alle Themen" : "Meine Themen"} <small>{anzahl}</small>
        </a>
        <Link href={hochladenHref}>Stoff hochladen (KI)</Link>
        <a href="#neu">Neues Thema</a>
        <Link href="/unterricht/material">Mediathek</Link>
        <Link href="/unterricht/einreichungen">Einreichungen von Schülern</Link>
      </nav>

      {meine.length > 0 && (
        <section className="la-abschnitt la-autobau sticker gerade" data-auto-bau aria-label="Stoff hochladen">
          <span className="ikon-kachel lime">
            <Ikon name="kamera" />
          </span>
          <div>
            <h2>Stoff hochladen – die KI macht die Themen</h2>
            <p>Fotos vom Heft, PDFs, Folien oder Mitschriften hochladen. Die KI erkennt Fach und Themen selbst, baut die Seiten als Entwurf, und du gibst jedes Thema einzeln frei.</p>
          </div>
          <Link href={hochladenHref} className="knopf lime">
            <Ikon name="pfeil" groesse={18} />
            Stoff hochladen
          </Link>
        </section>
      )}

      <section id="themen" className="la-abschnitt einstellung-bereich">
        {meine.length > 0 && (
          <div className="la-a-kopf">
            <div>
              <h2>{ich.rolle === "admin" ? "Alle Themen" : "Meine Themen"}</h2>
              <p>Zuweisen kannst du ein Thema auf der Seite eines Kurses.</p>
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
                  <th>Thema</th>
                  <th className="r">Seiten</th>
                  <th>Quelle</th>
                  <th>Kurs</th>
                  <th>
                    <span className="sr-only">Aktion</span>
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
                              <span className="abz leise">Entwurf</span>
                            </>
                          )}
                        </td>
                        <td className="r m" data-titel="Seiten">
                          {t.bereiche.length}
                        </td>
                        <td className="leise" data-titel="Quelle">
                          {t.quelle === "datei" ? "aus Dateien" : "–"}
                        </td>
                        <td data-titel="Kurs">
                          <span className="la-zuw">
                            {zu.map((kid) => (
                              <span key={kid} className="abz leise">
                                {kursName.get(kid) ?? `Kurs ${kid}`}
                              </span>
                            ))}
                            {zu.length === 0 && !infos.get(t.id)?.fuerAlle && infos.get(t.id)?.besitzerId && (
                              <>
                                <span className="frei-zeile">Deine Schüler:innen sehen das noch nicht.</span>
                                <FreigebenKnopf themaId={t.id} kurse={kurse.map((k) => ({ id: k.id, anzeige: k.anzeige }))} />
                              </>
                            )}
                          </span>
                        </td>
                        <td className="la-aktion">
                          <Link className="knopf geist klein" href={`/unterricht/stoff/thema/${t.id}`}>
                            <Ikon name="stift" groesse={15} />
                            Bearbeiten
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
            <h2>{meine.length === 0 ? "Oder: nur ein Thema anlegen" : "Neues Thema"}</h2>
            <p>{meine.length === 0 ? "Wenn du zuerst die Ordner für das Semester anlegen willst." : "Nur nötig, wenn du ohne hochgeladenen Stoff leer anfangen willst."}</p>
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
          <section className="la-kachel la-budget" aria-label="KI-Seitenbau">
          <span className="la-kicker">KI-Seitenbau · {monat}</span>
          {budget.aktiv ? (
            <>
              <div className="la-gross">
                {dollar(budget.verbraucht)}
                {budget.budget !== null && <small>von {dollar(budget.budget)}</small>}
              </div>
              {budget.budget !== null && budget.budget > 0 && (
                <div className="la-meter">
                  <i style={{ width: `${Math.min(100, Math.round((budget.verbraucht / budget.budget) * 100))}%` }} />
                </div>
              )}
              <p>{budget.budget === null ? "Diesen Monat verbraucht (Admin: ohne Limit)." : "Diesen Monat verbraucht."}</p>
              {budget.budget !== null && (
                <div className="la-frei">
                  Noch frei <b>{dollar(Math.max(0, budget.budget - budget.verbraucht))}</b>
                </div>
              )}
            </>
          ) : (
            <p>{budget.grund}</p>
          )}
          </section>
        </div>
      </section>
    </main>
  );
}
