import type { Metadata } from "next";
import Link from "next/link";
import OeffentlicherRahmen from "@/components/oeffentlich/Rahmen";
import { MarkHaken, Ok, Pfeil } from "@/components/oeffentlich/Symbole";
import { bevNamensnennung } from "@/lib/bev-adressen";
import { adressenStichtag, schulenSuchen } from "@/lib/schulen";
import { LIZENZ_URL, NAMENSNENNUNG, QUELLE_URL } from "@/lib/schulverzeichnis";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";

const BASIS = oeffentlicheSeite({
  titel: "Finde deine Schule · Prepped",
  beschreibung: "Alle Schulen aus dem österreichischen Schulverzeichnis. Such nach Name, Ort, PLZ, Adresse oder Schulkennzahl.",
  pfad: "/schulen",
});

type Props = { searchParams: Promise<{ q?: string | string[] }> };

/** Suchergebnisse selbst nicht in Suchmaschinen (nur die Seite ohne ?q=) */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  return q ? { ...BASIS, robots: { index: false, follow: true } } : BASIS;
}

const BEISPIELE = ["BRG", "HTL", "HAK", "Wien"];
/** eine mehr holen als gezeigt, um „mehr als …“ zu erkennen */
const GRENZE = 31;

/** Kürzel im Wappen: erstes Wort, wenn es eine Abkürzung ist (BRG, HTL …), sonst die Schulart */
function kuerzel(name: string, typ: string) {
  const erstes = name.split(/\s+/)[0] ?? "";
  if (/^[A-ZÄÖÜ][A-ZÄÖÜ/]{1,5}$/.test(erstes)) return erstes.replace(/\/.*/, "");
  return (typ || name.slice(0, 2)).slice(0, 4).toUpperCase();
}

/** Suchwörter im Namen hervorheben */
function Hervor({ text, woerter }: { text: string; woerter: string[] }) {
  if (!woerter.length) return <>{text}</>;
  const muster = new RegExp(`(${woerter.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  return <>{text.split(muster).map((teil, i) => (i % 2 === 1 ? <em key={i}>{teil}</em> : teil))}</>;
}

/** Finde deine Schule (Etappe 6, Vorlage schule-finden): Suche im Schulverzeichnis wie /api/schulen/suche (lib/schulen.ts). */
export default async function SchulenSeite({ searchParams }: Props) {
  const roh = (await searchParams).q;
  const q = (Array.isArray(roh) ? roh[0] : (roh ?? "")).slice(0, 100);
  const suche = q.trim().length >= 2 ? q.trim() : "";
  const [treffer, adressStand] = await Promise.all([suche ? schulenSuchen(suche, GRENZE) : Promise.resolve([]), adressenStichtag()]);
  const woerter = suche.split(/\s+/).filter((w) => w.length >= 2);
  return (
    <OeffentlicherRahmen seite="schule-finden" familie="f3">
      <section className="o-kopfteil">
        <div className="o-innen">
          <span className="o-kicker">
            <Ok />
            Schulen in Österreich
          </span>
          <h1>
            {"Finde deine "}
            <span className="o-mark">
              Schule.
              <MarkHaken />
            </span>
          </h1>
          <p className="o-lead">Alle Schulen aus dem österreichischen Schulverzeichnis. Such nach Name, Ort, PLZ, Adresse oder Schulkennzahl – Akzente und kleine Tippfehler sind egal.</p>
          <form className="o-suche-gross" role="search" action="/schulen">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <label className="o-nur-sr" htmlFor="q">
              Schule suchen
            </label>
            <input id="q" name="q" defaultValue={q} autoComplete="off" maxLength={100} placeholder="Name, Ort, PLZ, Adresse oder Schulkennzahl" />
            <button className="o-knopf" type="submit">
              Suchen
            </button>
          </form>
          <div className="o-tipps">
            <span>Zum Beispiel:</span>
            {BEISPIELE.map((b) => (
              <Link key={b} href={`/schulen?q=${encodeURIComponent(b)}`}>
                {b}
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="o-innen o-ergebnis" aria-labelledby="t-erg">
        <div>
          {suche ? (
            <>
              <div className="o-ergebnis-kopf">
                <h2 id="t-erg">
                  {treffer.length === 0
                    ? `Keine Schule für „${suche}“`
                    : `${treffer.length === GRENZE ? `Mehr als ${GRENZE - 1}` : treffer.length} ${treffer.length === 1 ? "Schule" : "Schulen"} für „${suche}“`}
                </h2>
                {treffer.length > 1 && <span>Sortiert nach Treffer</span>}
              </div>
              {treffer.length > 0 && (
                <ul className="o-liste">
                  {treffer.slice(0, GRENZE - 1).map((s) => (
                    <li key={s.id}>
                      <Link className="o-treffer" href={`/schule/${s.slug}`}>
                        <span className={`o-wappen${s.offiziell ? " o-blau" : ""}`}>{kuerzel(s.name, s.schultyp)}</span>{" "}
                        <div>
                          <h3>
                            <Hervor text={s.name} woerter={woerter} />
                          </h3>
                          <div className="o-meta">
                            {s.schultyp && <span className="o-art">{s.schultyp}</span>}
                            <span>{[s.strasse, [s.plz, s.ort].filter(Boolean).join(" "), s.bundesland].filter(Boolean).join(", ")}</span>
                            {s.offiziell && (
                              <span className="o-offiziell">
                                <Ok />
                                Offizielle Schulseite
                              </span>
                            )}
                          </div>
                        </div>{" "}
                        <span className="o-pfeil">
                          <Pfeil />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <div className="o-ergebnis-kopf">
              <h2 id="t-erg">Tipp oben Name, Ort, PLZ, Adresse oder Schulkennzahl ein.</h2>
            </div>
          )}
          <p className="o-quelle">
            Namen und Orte aus dem Schulverzeichnis (
            <a href={QUELLE_URL} rel="noopener noreferrer" target="_blank">
              {NAMENSNENNUNG}
            </a>
            ,{" "}
            <a href={LIZENZ_URL} rel="noopener noreferrer license" target="_blank">
              CC BY 4.0
            </a>
            ){adressStand ? <>, Adressen: {bevNamensnennung(adressStand)} (CC BY 4.0)</> : null}. Schulen ohne Haken sind keine offiziellen
            Seiten der Schule, sie werden von Schüler:innen genutzt.
          </p>
        </div>
        <aside className="o-seite-r">
          <div className="o-sticker o-nicht-dabei">
            <h2>Schule nicht dabei?</h2>
            <p>Fast immer liegt&apos;s an der Schreibweise. Probier das:</p>
            <ul>
              <li>
                <Ok />
                <span>Nur den Ort oder die PLZ eintippen.</span>
              </li>
              <li>
                <Ok />
                <span>Kurzform wie „BRG“ oder „HAK“ statt dem langen Namen.</span>
              </li>
              <li>
                <Ok />
                <span>Die Schulkennzahl (6 Ziffern).</span>
              </li>
            </ul>
            <div className="o-knoepfe">
              <Link className="o-knopf o-hell" href="/registrieren">
                Ohne Schule starten
              </Link>
              <Link className="o-knopf o-geist" href="/kontakt">
                Schreib uns
              </Link>
            </div>
          </div>
          <div className="o-lehrer o-nacht">
            <span className="o-kicker">Für Lehrkräfte und Direktion</span>
            <h3>Macht eure Schulseite offiziell.</h3>
            <p>Mit Logo und Farbe der Schule. Lehrkräfte geben Stoff für ihre Klassen frei.</p>
            <Link className="o-weiter" href="/fuer-schulen">
              Für Schulen →
            </Link>
          </div>
        </aside>
      </section>
      <section className="o-nacht o-nacht-band o-band-unten" aria-labelledby="t-vorteile">
        <div className="o-innen">
          <span className="o-kicker">
            <Ok />
            Warum Schule wählen?
          </span>
          <h2 id="t-vorteile" style={{ marginTop: "16px", maxWidth: "18ch" }}>
            {"Mit deiner Schule wird's "}
            <span className="o-hl">leichter.</span>
          </h2>
          <div className="o-vorteile">
            <div className="o-vorteil">
              <span className="o-nr">01</span>
              <h3>Stoff von deinen Lehrkräften</h3>
              <p>Geben sie ihn frei, liegt er gleich in deinem Konto. Ohne Abfotografieren.</p>
            </div>
            <div className="o-vorteil">
              <span className="o-nr">02</span>
              <h3>Deine Klasse als Gruppe</h3>
              <p>Stoff teilen, Prüfungskalender, Challenges. Mit einem Einladungslink.</p>
            </div>
            <div className="o-vorteil">
              <span className="o-nr">03</span>
              <h3>Schul-Plan</h3>
              <p>Hat deine Schule den Schul-Plan, bekommst du Plus, sobald du bestätigt bist.</p>
            </div>
          </div>
        </div>
      </section>
    </OeffentlicherRahmen>
  );
}
