import Link from "next/link";
import OeffentlicherRahmen from "./Rahmen";
import Drucken from "./Drucken";
import ZumOriginal from "./ZumOriginal";
import { Ok } from "./Symbole";
import { RECHTS_RAHMEN } from "./texte-rechtliches";
import { link, type Sprache } from "@/lib/sprache";

/**
 * Gemeinsamer Rahmen für Impressum, Datenschutz und Nutzungsbedingungen (Etappe 6, Vorlage rechtliches): Reiter, Titel, Stand, Drucken,
 * Inhaltsverzeichnis links, Text rechts. Der Inhalt selbst bleibt in den Seiten (Etappe 7 überarbeitet ihn).
 * In anderen Sprachen (lib/sprache.ts) steht oben der Hinweis, dass nur die deutsche Fassung verbindlich ist.
 */
export default function RechtsRahmen({
  sprache,
  aktiv,
  titel,
  lead,
  stand,
  kurz,
  inhalt,
  children,
}: {
  sprache: Sprache;
  aktiv: "impressum" | "datenschutz" | "nutzungsbedingungen";
  titel: string;
  lead: string;
  /** schon formatiert, z. B. „29. November 2026“ */
  stand?: string;
  /** Anker eines „Kurz gesagt“-Kastens vor den nummerierten Abschnitten */
  kurz?: string;
  inhalt: readonly (readonly [string, string])[];
  children: React.ReactNode;
}) {
  const t = RECHTS_RAHMEN[sprache];
  const reiter = [
    ["impressum", "/impressum", t.reiter.impressum],
    ["datenschutz", "/datenschutz", t.reiter.datenschutz],
    ["nutzungsbedingungen", "/nutzungsbedingungen", t.reiter.nutzungsbedingungen],
  ] as const;
  const dePfad = reiter.find(([id]) => id === aktiv)![1];
  return (
    <OeffentlicherRahmen seite="rechtliches" familie="f3">
      <header className="o-rk">
        <div className="o-innen">
          <nav className="o-reiter" aria-label={t.reiterLabel}>
            {reiter.map(([id, pfad, name]) => (
              <Link key={id} href={link(sprache, pfad)} aria-current={id === aktiv ? "page" : undefined}>
                {name}
              </Link>
            ))}
          </nav>
          <h1>{titel}</h1>
          <p className="o-lead">{lead}</p>
          {t.uebersetzung && (
            <p className="klein" role="note">
              <b>{t.uebersetzung}</b>{" "}
              <ZumOriginal href={link("de", dePfad)} text={t.zumOriginal} />
            </p>
          )}
          <div className="o-rk-meta">
            {stand && (
              <span className="o-stand">
                <Ok />
                {t.stand} {stand}
              </span>
            )}
            <Drucken text={t.drucken} />
          </div>
        </div>
      </header>
      <div className="o-innen o-lesen">
        <nav className="o-toc" aria-label={t.inhalt}>
          <span className="o-klabel">{t.inhalt}</span>
          <ol>
            {kurz && (
              <li className="o-kurz">
                <a href={`#${kurz}`}>{t.kurz}</a>
              </li>
            )}
            {inhalt.map(([id, t]) => (
              <li key={id}>
                <a href={`#${id}`}>{t}</a>
              </li>
            ))}
          </ol>
        </nav>
        <article className="o-text">{children}</article>
      </div>
    </OeffentlicherRahmen>
  );
}

/**
 * Überschrift eines nummerierten Abschnitts („01“ …): Nummer aus der Reihenfolge der Ids, Text aus der Sprachdatei der
 * Seite. Einmal pro Seite und Sprache außerhalb der Seite anlegen: const Titel = titelFuer(IDS, TEXTE.de.inhalt).
 */
export function titelFuer<I extends string>(ids: readonly I[], namen: Record<I, string>) {
  return function Titel({ id, children }: { id: I; children?: React.ReactNode }) {
    return (
      <h2>
        <span className="o-n">{String(ids.indexOf(id) + 1).padStart(2, "0")}</span>
        {children ?? namen[id]}
      </h2>
    );
  };
}

/** Inhaltsverzeichnis für RechtsRahmen aus Ids (Reihenfolge) und Namen in einer Sprache */
export function inhaltAus<I extends string>(ids: readonly I[], namen: Record<I, string>): [I, string][] {
  return ids.map((id) => [id, namen[id]]);
}
