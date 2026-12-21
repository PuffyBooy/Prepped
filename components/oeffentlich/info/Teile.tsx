import Link from "next/link";
import Fragen from "@/components/oeffentlich/Fragen";
import { MarkHaken, Ok, Pfeil } from "@/components/oeffentlich/Symbole";
import type { Frage } from "@/lib/faq";
import { link, type Sprache } from "@/lib/sprache";
import "../css/info.css";

/**
 * Bausteine der Info-Seiten (Für Eltern, Über uns, Zusammenarbeit & Sponsoring): Kopf mit Pfad, Abschnitt mit Kicker,
 * Karten, Schritte, Fragen und dunkles Schluss-Band. Aussehen in ../css/info.css, Farben aus basis.css.
 */

/** Text mit Links: Teile sind Text oder { text, href } (href als deutscher Pfad, link() macht die Sprache) */
export type InfoTeil = string | { text: string; href: string };

export function InfoText({ teile, sprache }: { teile: InfoTeil[]; sprache: Sprache }) {
  return (
    <>
      {teile.map((t, i) =>
        typeof t === "string" ? (
          t
        ) : t.href.startsWith("mailto:") ? (
          <a key={i} href={t.href}>
            {t.text}
          </a>
        ) : (
          <Link key={i} href={link(sprache, t.href)}>
            {t.text}
          </Link>
        ),
      )}
    </>
  );
}

export function InfoHeld({ sprache, pfad, pfadLabel, titel, mark, unter, kinder }: { sprache: Sprache; pfad: string; pfadLabel: string; titel: string; mark: string; unter: string; kinder?: React.ReactNode }) {
  return (
    <section className="o-seitenheld o-mitte" aria-labelledby="titel">
      <div className="o-innen">
        <nav className="o-pfad" aria-label={pfadLabel}>
          <Link href={link(sprache, "/")}>prepped</Link>
          <span>/</span>
          <span>{pfad}</span>
        </nav>
        <h1 id="titel">
          {titel}
          <span className="o-mark">
            {mark}
            <MarkHaken />
          </span>
        </h1>
        <p className="o-unter">{unter}</p>
        {kinder}
      </div>
    </section>
  );
}

export function InfoAbschnitt({ id, kicker, titel, lead, children }: { id: string; kicker: string; titel: string; lead?: string; children: React.ReactNode }) {
  return (
    <section className="o-info" id={id} aria-labelledby={`t-${id}`}>
      <div className="o-innen">
        <div className="o-kopfzeile">
          <div>
            <span className="o-kicker">
              <Ok />
              {kicker}
            </span>
            <h2 id={`t-${id}`}>{titel}</h2>
          </div>
          {lead && <p className="o-lead">{lead}</p>}
        </div>
        {children}
      </div>
    </section>
  );
}

export type InfoKarte = { titel: string; text: InfoTeil[] };

export function InfoKarten({ karten, sprache }: { karten: InfoKarte[]; sprache: Sprache }) {
  return (
    <ul className="o-info-karten">
      {karten.map((k) => (
        <li key={k.titel} className="o-info-karte">
          <div className="o-info-karte-kopf">
            <Ok />
            <h3>{k.titel}</h3>
          </div>
          <p>
            <InfoText teile={k.text} sprache={sprache} />
          </p>
        </li>
      ))}
    </ul>
  );
}

export type InfoKarteMehr = { titel: string; kurz: string; mehr: InfoTeil[] };

/** Karten mit Kurzzeile; der Rest klappt unter „Mehr dazu“ auf (echtes details/summary, per Tastatur bedienbar) */
export function InfoKartenMehr({ karten, sprache, mehrDazu }: { karten: InfoKarteMehr[]; sprache: Sprache; mehrDazu: string }) {
  return (
    <ul className="o-info-karten">
      {karten.map((k) => (
        <li key={k.titel} className="o-info-karte">
          <div className="o-info-karte-kopf">
            <Ok />
            <h3>{k.titel}</h3>
          </div>
          <p>{k.kurz}</p>
          <details className="o-info-mehr">
            <summary>{mehrDazu}</summary>
            <p>
              <InfoText teile={k.mehr} sprache={sprache} />
            </p>
          </details>
        </li>
      ))}
    </ul>
  );
}

export function InfoSchritte({ schritte }: { schritte: { titel: string; text: string }[] }) {
  return (
    <ol className="o-info-schritte">
      {schritte.map((s) => (
        <li key={s.titel}>
          <b>{s.titel}</b>
          <span>{s.text}</span>
        </li>
      ))}
    </ol>
  );
}

export function InfoFragen({ id, kicker, titel, fragen }: { id: string; kicker: string; titel: string; fragen: Frage[] }) {
  return (
    <section className="o-abschnitt o-faq o-info-faq" id={id} aria-labelledby={`t-${id}`}>
      <div className="o-innen o-faq-raster">
        <div>
          <span className="o-kicker">
            <Ok />
            {kicker}
          </span>
          <h2 id={`t-${id}`}>{titel}</h2>
        </div>
        <div>
          <Fragen fragen={fragen} erstesOffen />
        </div>
      </div>
    </section>
  );
}

/** Dunkles Band am Ende: Titel, Text, ein Haupt-Knopf und ein zweiter */
export function InfoBand({ sprache, titel, text, knopf, zweiter }: { sprache: Sprache; titel: string; text: InfoTeil[]; knopf: { text: string; href: string }; zweiter?: { text: string; href: string } }) {
  return (
    <section className="o-info-band" aria-labelledby="t-band">
      <div className="o-innen">
        <div>
          <h2 id="t-band">{titel}</h2>
          <p>
            <InfoText teile={text} sprache={sprache} />
          </p>
        </div>
        <div className="o-aktionen">
          <Link className="o-knopf" href={link(sprache, knopf.href)}>
            {knopf.text}
            <Pfeil />
          </Link>
          {zweiter &&
            (zweiter.href.startsWith("mailto:") ? (
              <a className="o-knopf o-geist" href={zweiter.href}>
                {zweiter.text}
              </a>
            ) : (
              <Link className="o-knopf o-geist" href={link(sprache, zweiter.href)}>
                {zweiter.text}
              </Link>
            ))}
        </div>
      </div>
    </section>
  );
}
