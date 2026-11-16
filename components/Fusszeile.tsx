import Link from "next/link";

/** Fußzeile auf jeder Seite (auch beim Login): Links zu Datenschutz und Impressum. */
export default function Fusszeile() {
  return (
    <footer className="fusszeile">
      <span>Prepped · keine Werbung, kein Tracking, nur technisch nötige Cookies</span>
      <nav aria-label="Rechtliches">
        <Link href="/datenschutz">Datenschutz</Link>
        <Link href="/impressum">Impressum</Link>
      </nav>
    </footer>
  );
}
