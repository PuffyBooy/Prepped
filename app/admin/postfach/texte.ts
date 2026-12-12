/** Sprachdatei (lib/sprache.ts) für Admin → Postfach */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  metaTitel: "Postfach",
  anfragen: { titel: "Anfragen von Schulen", text: "über das Formular auf der Startseite" },
  vorschlaege: { titel: "Vorschläge", text: "Lehrkräfte wollen allgemeinen Stoff ändern" },
  mitschriften: { titel: "Mitschriften", text: "von Schülern hochgeladen" },
  wuensche: { titel: "Wünsche", text: "Stoff, der fehlt" },
  feedback: { titel: "Feedback", text: "über den Feedback-Knopf" },
  meldungen: { titel: "Meldungen", text: "„Fehler melden“ auf Lernseiten" },
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    metaTitel: "Inbox",
    anfragen: { titel: "Requests from schools", text: "via the form on the home page" },
    vorschlaege: { titel: "Suggestions", text: "teachers want to change general material" },
    mitschriften: { titel: "Notes", text: "uploaded by students" },
    wuensche: { titel: "Requests", text: "material that's missing" },
    feedback: { titel: "Feedback", text: "via the feedback button" },
    meldungen: { titel: "Reports", text: "“Report a mistake” on study pages" },
  },
};
