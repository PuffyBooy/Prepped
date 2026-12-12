import Link from "next/link";
import AppSprachWahl from "./AppSprachWahl";
import CookieLink from "./CookieLink";
import { FeedbackLink } from "./FeedbackKnopf";
import Logo from "./Logo";
import { link, type Sprache } from "@/lib/sprache";
import { RAHMEN } from "@/lib/texte/rahmen";

/**
 * Fußzeile auf jeder Seite (auch beim Login): Logo, dann Hilfe · Datenschutz · Impressum · Cookies (Etappe 6: ohne Slogan).
 * Etappe 6.3: eingeloggt (wenn der Feedback-Knopf an ist) vorne „Feedback & Wünsche“ – öffnet denselben Dialog.
 */
export default function Fusszeile({ feedback = false, sprache = "de" }: { feedback?: boolean; sprache?: Sprache }) {
  const t = RAHMEN[sprache];
  return (
    <footer className="fusszeile">
      <Link href={link(sprache, "/")} className="logo fusszeile-logo" aria-label={t.startseite}>
        <Logo hoehe={18} schlicht />
      </Link>
      <nav aria-label={t.fuss.rechtliches}>
        {feedback && <FeedbackLink />}
        <Link href="/hilfe">{t.fuss.hilfe}</Link>
        <Link href={link(sprache, "/datenschutz")}>{t.fuss.datenschutz}</Link>
        <Link href={link(sprache, "/nutzungsbedingungen")}>{t.fuss.nutzungsbedingungen}</Link>
        <Link href={link(sprache, "/impressum")}>{t.fuss.impressum}</Link>
        <CookieLink text={t.cookies.titel} />
        <AppSprachWahl />
      </nav>
    </footer>
  );
}
