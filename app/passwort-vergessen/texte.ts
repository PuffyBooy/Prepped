/** Sprachdatei (lib/sprache.ts) für /passwort-vergessen. Läuft am Server und im Browser. */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  metaTitel: "Passwort vergessen",
  titel: "Passwort vergessen?",
  unter: "Wir schicken dir einen Link an die E-Mail-Adresse deines Accounts. Damit legst du ein neues Passwort fest.",
  tippVor: "Tipp: Du brauchst gar kein Passwort. Mit",
  tippLink: "Code per Mail",
  tippNach: "kommst du sofort rein.",
  keineEmail: "Keine E-Mail-Adresse hinterlegt? Dann kann der Admin oder deine Lehrkraft dir ein neues Passwort geben.",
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
    unter: "We'll send a link to your account's email address. Use it to set a new password.",
    tippVor: "Tip: you don't even need a password. With a",
    tippLink: "code by email",
    tippNach: "you're in straight away.",
    keineEmail: "No email address saved? Then the admin or your teacher can give you a new password.",
    zurueck: "Back to sign in",
    label: "Username or email address",
    moment: "Just a moment …",
    schicken: "Send link",
  },
};
