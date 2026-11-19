import Link from "next/link";
import CookieLink from "./CookieLink";

/** Fußzeile auf jeder Seite (auch beim Login): Links zu Datenschutz und Impressum. */
export default function Fusszeile() {
  return (
    <footer className="fusszeile">
      <span>Prepped · Be prepared. · keine Werbung</span>
      <nav aria-label="Rechtliches">
        <Link href="/datenschutz">Datenschutz</Link>
        <Link href="/hilfe">Hilfe</Link>
        <Link href="/impressum">Impressum</Link>
        <CookieLink />
      </nav>
    </footer>
  );
}
