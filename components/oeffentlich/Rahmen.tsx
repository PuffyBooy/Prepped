import { cookies } from "next/headers";
import Link from "next/link";
import CookieLink from "@/components/CookieLink";
import FarbmodusKnopf from "@/components/FarbmodusKnopf";
import Logo from "@/components/Logo";
import { nutzerLesen } from "@/lib/session";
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

const NAV: { id: NavPunkt; href: string; text: string }[] = [
  { id: "funktionen", href: "/funktionen", text: "Funktionen" },
  { id: "so-funktionierts", href: "/so-funktionierts", text: "So funktioniert's" },
  { id: "preise", href: "/preise", text: "Preise" },
  { id: "fuer-schulen", href: "/fuer-schulen", text: "Für Schulen" },
  { id: "ratgeber", href: "/ratgeber", text: "Ratgeber" },
  { id: "faq", href: "/faq", text: "FAQ" },
];

export default async function OeffentlicherRahmen({
  seite,
  familie,
  aktiv,
  stil,
  schule,
  children,
}: {
  seite: string;
  familie?: "f1" | "f2" | "f3";
  aktiv?: NavPunkt;
  /** zusätzliche CSS-Variablen für den ganzen Bereich (z. B. Schulfarbe auf der Schulseite) */
  stil?: React.CSSProperties;
  /** Schulseite einer offiziellen Schule mit eigener Farbe: setzt data-schule (lib/stile/schule.css) */
  schule?: boolean;
  children: React.ReactNode;
}) {
  const ich = await nutzerLesen();
  return (
    <div className={`oe oe-${seite}${familie ? ` oe-${familie}` : ""}`} style={stil} {...(schule ? { "data-schule": "" } : {})}>
      <SymbolDefs />
      {!ich && <OeffentlicherKopf aktiv={aktiv} />}
      <main id="inhalt">{children}</main>
      <OeffentlicherFuss />
    </div>
  );
}

async function OeffentlicherKopf({ aktiv }: { aktiv?: NavPunkt }) {
  const wert = (await cookies()).get("farbmodus")?.value;
  const modus = wert === "light" || wert === "dark" ? wert : "auto";
  return (
    <header className="o-kopf">
      <div className="o-innen">
        <Link className="o-logo" href="/" aria-label="prepped Startseite">
          <Logo hoehe={34} schlicht />
        </Link>
        <nav className="o-nav" aria-label="Hauptnavigation">
          {NAV.map((n) => (
            <Link key={n.id} href={n.href} aria-current={n.id === aktiv ? "page" : undefined}>
              {n.text}
            </Link>
          ))}
        </nav>
        <div className="o-kopf-rechts">
          {/* Schmale Fenster: Menü statt Leiste (ohne JavaScript, details/summary) */}
          <details className="o-menue" key={aktiv ?? "keine"}>
            <summary aria-label="Menü">
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </summary>
            <nav aria-label="Menü">
              {NAV.map((n) => (
                <Link key={n.id} href={n.href} aria-current={n.id === aktiv ? "page" : undefined}>
                  {n.text}
                </Link>
              ))}
              <Link href="/login">Anmelden</Link>
            </nav>
          </details>
          <FarbmodusKnopf start={modus} className="o-modus" />
          <Link className="o-anmelden" href="/login">
            Anmelden
          </Link>
          <Link className="o-knopf o-klein" href="/registrieren">
            Kostenlos starten
          </Link>
        </div>
      </div>
    </header>
  );
}

/** Fußzeile aller öffentlichen Seiten (laut Brief: Produkt · Hilfe · Rechtliches, sonst nichts) */
function OeffentlicherFuss() {
  return (
    <footer className="o-fuss">
      <div className="o-innen">
        <Link className="o-logo" href="/" aria-label="prepped Startseite">
          <Logo hoehe={34} schlicht />
        </Link>
        <nav className="o-fuss-spalten" aria-label="Fußzeile">
          <div>
            <p className="o-fuss-titel">Produkt</p>
            <Link href="/funktionen">Funktionen</Link>
            <Link href="/preise">Preise</Link>
            <Link href="/fuer-schulen">Für Schulen</Link>
          </div>
          <div>
            <p className="o-fuss-titel">Hilfe</p>
            <Link href="/faq">FAQ</Link>
            <Link href="/ratgeber">Ratgeber</Link>
            <Link href="/hilfe">Hilfe</Link>
            <Link href="/kontakt">Kontakt</Link>
          </div>
          <div>
            <p className="o-fuss-titel">Rechtliches</p>
            <Link href="/impressum">Impressum</Link>
            <Link href="/datenschutz">Datenschutz</Link>
            <Link href="/nutzungsbedingungen">Nutzungsbedingungen</Link>
            <CookieLink />
          </div>
        </nav>
        <small>© {new Date().getFullYear()} Prepped</small>
      </div>
    </footer>
  );
}
