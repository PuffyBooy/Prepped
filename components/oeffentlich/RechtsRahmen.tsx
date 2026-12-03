import Link from "next/link";
import OeffentlicherRahmen from "./Rahmen";
import Drucken from "./Drucken";
import { Ok } from "./Symbole";

/**
 * Gemeinsamer Rahmen für Impressum, Datenschutz und Nutzungsbedingungen (Etappe 6, Vorlage rechtliches): Reiter, Titel, Stand, Drucken,
 * Inhaltsverzeichnis links, Text rechts. Der Inhalt selbst bleibt in den Seiten (Etappe 7 überarbeitet ihn).
 */
export default function RechtsRahmen({
  aktiv,
  titel,
  lead,
  stand,
  kurz,
  inhalt,
  children,
}: {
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
  const reiter = [
    ["impressum", "/impressum", "Impressum"],
    ["datenschutz", "/datenschutz", "Datenschutz"],
    ["nutzungsbedingungen", "/nutzungsbedingungen", "Nutzungsbedingungen"],
  ] as const;
  return (
    <OeffentlicherRahmen seite="rechtliches" familie="f3">
      <header className="o-rk">
        <div className="o-innen">
          <nav className="o-reiter" aria-label="Rechtliches">
            {reiter.map(([id, pfad, name]) => (
              <Link key={id} href={pfad} aria-current={id === aktiv ? "page" : undefined}>
                {name}
              </Link>
            ))}
          </nav>
          <h1>{titel}</h1>
          <p className="o-lead">{lead}</p>
          <div className="o-rk-meta">
            {stand && (
              <span className="o-stand">
                <Ok />
                Stand: {stand}
              </span>
            )}
            <Drucken />
          </div>
        </div>
      </header>
      <div className="o-innen o-lesen">
        <nav className="o-toc" aria-label="Inhalt">
          <span className="o-klabel">Inhalt</span>
          <ol>
            {kurz && (
              <li className="o-kurz">
                <a href={`#${kurz}`}>Kurz gesagt</a>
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
