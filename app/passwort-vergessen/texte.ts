/** Sprachdatei (lib/sprache.ts) für /passwort-vergessen. Läuft am Server und im Browser. */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  metaTitel: "Passwort vergessen",
  titel: "Passwort vergessen?",
  unter: "Wir schicken dir einen Link per Mail. Damit legst du ein neues Passwort fest.",
  tippVor: "Ohne Passwort: Mit",
  tippLink: "Code per Mail",
  tippNach: "kommst du sofort rein.",
  keineEmail: "Keine E-Mail-Adresse im Konto? Deine Lehrkraft oder der Admin gibt dir ein neues Passwort.",
  zurueck: "Zurück zum Login",
  label: "Benutzername oder E-Mail-Adresse",
  moment: "Einen Moment …",
  schicken: "Link schicken",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    metaTitel: "Forgot password",
    titel: "Forgotten your password?",
    unter: "We'll email you a link. Use it to set a new password.",
    tippVor: "Without a password: with a",
    tippLink: "code by email",
    tippNach: "you're in straight away.",
    keineEmail: "No email address saved? Then the admin or your teacher can give you a new password.",
    zurueck: "Back to sign in",
    label: "Username or email address",
    moment: "Just a moment …",
    schicken: "Send link",
  },
};
