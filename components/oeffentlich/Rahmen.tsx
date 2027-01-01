import { cookies } from "next/headers";
import Link from "next/link";
import CookieLink from "@/components/CookieLink";
import FarbmodusKnopf from "@/components/FarbmodusKnopf";
import Logo from "@/components/Logo";
import { demoAn } from "@/lib/oeffentlich";
import { nutzerLesen } from "@/lib/session";
import { fassungen, link, SPRACH_CODES, SPRACHEN, type Sprache } from "@/lib/sprache";
import { seitenPfad, spracheAktuell } from "@/lib/sprache-server";
import { SOCIAL, type SocialId } from "@/lib/social";
import { RAHMEN } from "@/lib/texte/rahmen";
import SprachHinweis from "./SprachHinweis";
import SprachWahl from "./SprachWahl";
import { SymbolDefs } from "./Symbole";
// Reihenfolge wichtig: Basis, dann die Familien der Unterseiten, dann die Seiten, zuletzt Anpassungen an die App
import "./css/basis.css";
import "./css/familien.css";
import "./css/seiten.css";
import "./css/app.css";
import "./css/ratgeber.css";

/**
 * Rahmen der öffentlichen Seiten (Etappe 6): gemeinsamer Kopf und Fuß, Farben und Bausteine aus den abgestimmten
 * Entwürfen. Alle Klassen tragen „o-“ und hängen an .oe (components/oeffentlich/css), damit nichts mit der App kollidiert.
 * Angemeldete sehen oben die normale App-Kopfzeile statt des öffentlichen Kopfs.
 *
 * familie: Stil-Familie der Unterseite (f1 Preise/Funktionen/So funktioniert's, f2 FAQ/Für Schulen/Demo/…, f3 Schulen/404/Rechtliches)
 */
export type NavPunkt = "funktionen" | "so-funktionierts" | "preise" | "fuer-schulen" | "ratgeber" | "faq";

/** Navigation in der Sprache der Seite (Adressen und Texte aus lib/sprache.ts und lib/texte/rahmen.ts) */
function nav(sprache: Sprache): { id: NavPunkt; href: string; text: string }[] {
  const t = RAHMEN[sprache].nav;
  return [
    { id: "funktionen", href: link(sprache, "/funktionen"), text: t.funktionen },
    { id: "so-funktionierts", href: link(sprache, "/so-funktionierts"), text: t.soFunktionierts },
    { id: "preise", href: link(sprache, "/preise"), text: t.preise },
    { id: "fuer-schulen", href: link(sprache, "/fuer-schulen"), text: t.fuerSchulen },
    { id: "ratgeber", href: link(sprache, "/ratgeber"), text: t.ratgeber },
    // Deutsch: FAQ und Hilfe sind eine Seite (/hilfe), Englisch hat noch eine eigene FAQ
    sprache === "de" ? { id: "faq", href: "/hilfe", text: RAHMEN.de.fuss.hilfe } : { id: "faq", href: link(sprache, "/faq"), text: t.faq },
  ];
}

export default async function OeffentlicherRahmen({
  seite,
  familie,
  aktiv,
  stil,
  schule,
  fassungen: eigeneFassungen,
  children,
}: {
  seite: string;
  familie?: "f1" | "f2" | "f3";
  aktiv?: NavPunkt;
  /** zusätzliche CSS-Variablen für den ganzen Bereich (z. B. Schulfarbe auf der Schulseite) */
  stil?: React.CSSProperties;
  /** Schulseite einer offiziellen Schule mit eigener Farbe: setzt data-schule (lib/stile/schule.css) */
  schule?: boolean;
  /** Fassungen dieser Seite in anderen Sprachen, wenn nicht aus lib/sprache.ts SEITEN (z. B. Ratgeber-Artikel) */
  fassungen?: Partial<Record<Sprache, string>>;
  children: React.ReactNode;
}) {
  const [ich, sprache, pfad, demo] = await Promise.all([nutzerLesen(), spracheAktuell(), seitenPfad(), demoAn()]);
  // Fassungen dieser Seite in anderen Sprachen (für Sprach-Hinweis und Umschalter)
  const andere = eigeneFassungen ?? fassungen(pfad);
  return (
    <div className={`oe oe-${seite}${familie ? ` oe-${familie}` : ""}`} style={stil} {...(schule ? { "data-schule": "" } : {})}>
      <SymbolDefs />
      {!ich && <SprachHinweis sprache={sprache} fassungen={andere} />}
      {!ich && <OeffentlicherKopf aktiv={aktiv} sprache={sprache} />}
      <main id="inhalt">{children}</main>
      <OeffentlicherFuss sprache={sprache} fassungen={andere} demo={demo} />
    </div>
  );
}

async function OeffentlicherKopf({ aktiv, sprache }: { aktiv?: NavPunkt; sprache: Sprache }) {
  const wert = (await cookies()).get("farbmodus")?.value;
  const modus = wert === "light" || wert === "dark" ? wert : "auto";
  const t = RAHMEN[sprache];
  const NAV = nav(sprache);
  return (
    <header className="o-kopf">
      <div className="o-innen">
        <Link className="o-logo" href={link(sprache, "/")} aria-label={t.startseite}>
          <Logo hoehe={34} schlicht />
        </Link>
        <nav className="o-nav" aria-label={t.hauptnavigation}>
          {NAV.map((n) => (
            <Link key={n.id} href={n.href} aria-current={n.id === aktiv ? "page" : undefined}>
              {n.text}
            </Link>
          ))}
        </nav>
        <div className="o-kopf-rechts">
          {/* Schmale Fenster: Menü statt Leiste (ohne JavaScript, details/summary) */}
          <details className="o-menue" key={aktiv ?? "keine"}>
            <summary aria-label={t.menue}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </summary>
            <nav aria-label={t.menue}>
              {NAV.map((n) => (
                <Link key={n.id} href={n.href} aria-current={n.id === aktiv ? "page" : undefined}>
                  {n.text}
                </Link>
              ))}
              <Link href="/login">{t.anmelden}</Link>
            </nav>
          </details>
          <FarbmodusKnopf start={modus} className="o-modus" />
          <Link className="o-anmelden" href="/login">
            {t.anmelden}
          </Link>
          <Link className="o-knopf o-klein" href="/registrieren" aria-label={t.kostenlosStarten}>
            <span className="o-lang">{t.kostenlosStarten}</span>
            <span className="o-kurz" aria-hidden="true">{t.starten}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

/** Einfache Symbole für die Social-Links der Fußzeile (Farbe über currentColor) */
function SocialSymbol({ id }: { id: SocialId }) {
  if (id === "instagram")
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.3" cy="6.7" r="0.6" fill="currentColor" />
      </svg>
    );
  if (id === "tiktok")
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M16.6 3c.3 2.4 1.7 3.9 4 4.1v3.1c-1.5.1-2.8-.4-4-1.2v5.7c0 3.6-2.9 5.8-5.9 5.8-3.3 0-5.8-2.6-5.5-5.9.3-3.2 3.2-5.3 6.4-4.8v3.2c-1.6-.5-3.3.5-3.3 2.2 0 1.4 1.2 2.4 2.5 2.3 1.4-.1 2.2-1.1 2.2-2.5V3z" />
      </svg>
    );
  if (id === "youtube")
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M21.6 7.2a2.5 2.5 0 00-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 002.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 001.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 001.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3L10 15z" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M5 3.5a2.5 2.5 0 110 5 2.5 2.5 0 010-5zM3 9.75h4V21H3zM9.5 9.75h3.8v1.6h.05c.53-1 1.82-2.05 3.75-2.05 4 0 4.75 2.6 4.75 6V21h-4v-5c0-1.2 0-2.75-1.7-2.75s-1.95 1.3-1.95 2.65V21h-4z" />
    </svg>
  );
}

/** Fußzeile aller öffentlichen Seiten (laut Brief: Produkt · Hilfe · Rechtliches, sonst nichts) + Sprach-Umschalter */
function OeffentlicherFuss({ sprache, fassungen, demo }: { sprache: Sprache; fassungen: Partial<Record<Sprache, string>>; demo: boolean }) {
  const t = RAHMEN[sprache];
  const l = (p: string) => link(sprache, p);
  const wahl = SPRACH_CODES.map((s) => ({ code: s, name: SPRACHEN[s].name, href: fassungen[s] ?? link(s, "/") }));
  // fünf Gruppen: Produkt, Für wen, Hilfe, Über Prepped, Rechtliches (Demo nur, wenn der Schalter „demo“ sie zeigt)
  return (
    <footer className="o-fuss">
      <div className="o-innen">
        <div className="o-fuss-links">
          <Link className="o-logo" href={l("/")} aria-label={t.startseite}>
            <Logo hoehe={34} schlicht />
          </Link>
          <ul className="o-fuss-social" aria-label={t.fuss.social}>
            {SOCIAL.map((s) => (
              <li key={s.id}>
                <a href={s.href} target="_blank" rel="noopener noreferrer me" aria-label={`${t.fuss.socialLink} ${s.name}`}>
                  <SocialSymbol id={s.id} />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <nav className="o-fuss-spalten" aria-label={t.fuss.label}>
          <div>
            <p className="o-fuss-titel">{t.fuss.produkt}</p>
            <Link href={l("/funktionen")}>{t.nav.funktionen}</Link>
            <Link href={l("/so-funktionierts")}>{t.nav.soFunktionierts}</Link>
            <Link href={l("/preise")}>{t.nav.preise}</Link>
            {demo && <Link href={l("/demo")}>{t.fuss.demo}</Link>}
            <Link href={l("/notenrechner")}>{t.fuss.notenrechner}</Link>
          </div>
          <div>
            <p className="o-fuss-titel">{t.fuss.fuerWen}</p>
            <Link href={l("/fuer-eltern")}>{t.fuss.eltern}</Link>
            <Link href={l("/fuer-schulen")}>{t.fuss.schulen}</Link>
            <Link href={l("/kooperationen")}>{t.fuss.kooperationen}</Link>
          </div>
          <div>
            <p className="o-fuss-titel">{t.fuss.hilfe}</p>
            {sprache !== "de" && <Link href={l("/faq")}>{t.nav.faq}</Link>}
            <Link href={l("/ratgeber")}>{t.fuss.ratgeber}</Link>
            <Link href="/hilfe">{t.fuss.hilfe}</Link>
          </div>
          <div>
            <p className="o-fuss-titel">{t.fuss.ueber}</p>
            <Link href={l("/ueber-uns")}>{t.fuss.ueberUns}</Link>
            <Link href={l("/presse")}>{t.fuss.presse}</Link>
            <Link href={l("/kontakt")}>{t.fuss.kontakt}</Link>
          </div>
          <div>
            <p className="o-fuss-titel">{t.fuss.rechtliches}</p>
            <Link href={l("/impressum")}>{t.fuss.impressum}</Link>
            <Link href={l("/datenschutz")}>{t.fuss.datenschutz}</Link>
            <Link href={l("/nutzungsbedingungen")}>{t.fuss.nutzungsbedingungen}</Link>
            <CookieLink text={t.cookies.titel} />
          </div>
        </nav>
        <SprachWahl jetzt={sprache} wahl={wahl} label={t.fuss.sprache} />
        {t.fuss.appSprache && <p className="o-fuss-hinweis">{t.fuss.appSprache}</p>}
        <small>© {new Date().getFullYear()} Prepped</small>
      </div>
    </footer>
  );
}
