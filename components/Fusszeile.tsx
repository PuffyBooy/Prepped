import Link from "next/link";
import CookieLink from "./CookieLink";
import Logo from "./Logo";

/** Fußzeile auf jeder Seite (auch beim Login): Logo, dann Hilfe · Datenschutz · Impressum · Cookies (Etappe 6: ohne Slogan). */
export default function Fusszeile() {
  return (
    <footer className="fusszeile">
      <Link href="/" className="logo fusszeile-logo" aria-label="Prepped Startseite">
        <Logo hoehe={18} schlicht />
      </Link>
      <nav aria-label="Rechtliches">
        <Link href="/hilfe">Hilfe</Link>
        <Link href="/datenschutz">Datenschutz</Link>
        <Link href="/impressum">Impressum</Link>
        <CookieLink />
      </nav>
    </footer>
  );
}
