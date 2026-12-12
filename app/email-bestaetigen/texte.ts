/** Sprachdatei (lib/sprache.ts) für /email-bestaetigen. */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  metaTitel: "E-Mail bestätigen",
  tag: "E-Mail",
  bestaetigt: "Bestätigt ✓",
  ungueltig: "Link ungültig",
  okText: "Danke! Deine E-Mail-Adresse ist bestätigt. Ein vergessenes Passwort kannst du jetzt selbst zurücksetzen.",
  fehlerText: "Der Link ist abgelaufen oder wurde schon benutzt. Unter „Mein Konto“ kannst du eine neue Bestätigungs-Mail anfordern.",
  weiter: "Weiter zu Prepped",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    metaTitel: "Confirm email",
    tag: "Email",
    bestaetigt: "Confirmed ✓",
    ungueltig: "Invalid link",
    okText: "Thanks! Your email address is confirmed. You can now reset a forgotten password yourself.",
    fehlerText: "The link has expired or has already been used. You can request a new confirmation email under “My account”.",
    weiter: "Continue to Prepped",
  },
};
