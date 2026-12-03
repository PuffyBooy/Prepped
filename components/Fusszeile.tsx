import Link from "next/link";
import CookieLink from "./CookieLink";
import { FeedbackLink } from "./FeedbackKnopf";
import Logo from "./Logo";

/**
 * Fußzeile auf jeder Seite (auch beim Login): Logo, dann Hilfe · Datenschutz · Impressum · Cookies (Etappe 6: ohne Slogan).
 * Etappe 6.3: eingeloggt (wenn der Feedback-Knopf an ist) vorne „Feedback & Wünsche“ – öffnet denselben Dialog.
 */
export default function Fusszeile({ feedback = false }: { feedback?: boolean }) {
  return (
    <footer className="fusszeile">
      <Link href="/" className="logo fusszeile-logo" aria-label="Prepped Startseite">
        <Logo hoehe={18} schlicht />
      </Link>
      <nav aria-label="Rechtliches">
        {feedback && <FeedbackLink />}
        <Link href="/hilfe">Hilfe</Link>
        <Link href="/datenschutz">Datenschutz</Link>
        <Link href="/nutzungsbedingungen">Nutzungsbedingungen</Link>
        <Link href="/impressum">Impressum</Link>
        <CookieLink />
      </nav>
    </footer>
  );
}
