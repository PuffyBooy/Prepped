/** Sprachdatei (lib/sprache.ts) für den Hinweis nach einem Einladungslink (app/e/hinweis) */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  titel: "Einladung",
  hallo: "Schön, dass du da bist!",
  schon: "Schon registriert?",
  anmelden: "Anmelden",
  nurMitCode: (
    <>
      Registrieren geht hier gerade nur mit einem <b>Code</b> deiner Lehrkraft, deiner Klasse oder deiner Schule. Der Einladungslink allein
      reicht dafür nicht.
    </>
  ),
  codeDa: "Hast du einen Code? Dann registrier dich damit – wer dich eingeladen hat, wird trotzdem vermerkt.",
  mitCode: "Mit Code registrieren",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    titel: "Invitation",
    hallo: "Great to have you here!",
    schon: "Already registered?",
    anmelden: "Log in",
    nurMitCode: (
      <>
        Right now you can only register here with a <b>code</b> from your teacher, your class or your school. The invitation link on its own isn&apos;t
        enough.
      </>
    ),
    codeDa: "Got a code? Then register with it. Whoever invited you will still be noted.",
    mitCode: "Register with code",
  },
};
