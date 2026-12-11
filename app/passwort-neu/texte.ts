/** Sprachdatei (lib/sprache.ts) für /passwort-neu. Läuft am Server und im Browser. */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  metaTitel: "Neues Passwort",
  willkommen: "Willkommen",
  passwort: "Passwort",
  festlegen: "Leg dein Passwort fest",
  neuesPasswort: "Neues Passwort",
  danach: "Danach meldest du dich mit deinem Benutzernamen oder deiner E-Mail-Adresse an.",
  unvollstaendig: "Der Link ist unvollständig.",
  neuerLink: "Neuen Link anfordern",
  hilfe: "Mindestens 8 Zeichen, besser 12 oder mehr.",
  nochmal: "Nochmal",
  moment: "Einen Moment …",
  speichern: "Passwort speichern",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    metaTitel: "New password",
    willkommen: "Welcome",
    passwort: "Password",
    festlegen: "Set your password",
    neuesPasswort: "New password",
    danach: "Then sign in with your username or email address.",
    unvollstaendig: "The link is incomplete.",
    neuerLink: "Request a new link",
    hilfe: "At least 8 characters, ideally 12 or more.",
    nochmal: "Repeat password",
    moment: "Just a moment …",
    speichern: "Save password",
  },
};
