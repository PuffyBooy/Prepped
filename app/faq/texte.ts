/**
 * Sprachdatei (lib/sprache.ts) der Seite /faq (Englisch: /en/faq). Die Fragen selbst stehen in lib/faq.ts.
 * Läuft am Server und im Browser (FaqListe).
 */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  meta: {
    titel: "Häufige Fragen · Prepped",
    beschreibung: "Antworten zu Prepped: gratis in der Startphase, Plus, KI-Tutor, Datenschutz, Fragen von Eltern und Schulen.",
  },
  kopf: {
    pfad: "Pfad",
    faq: "FAQ",
    antworten: (n: number) => `${n} Antworten`,
    titel: "Fragen? ",
    abgehakt: "Abgehakt.",
    unter: "Für dich, für deine Eltern und für deine Schule. Tipp ein Stichwort oder wähl ein Thema.",
    sucheLabel: "Fragen durchsuchen",
    sucheBeispiel: "z. B. gratis, Daten, Matura",
    kategorien: "Kategorien",
    alle: "Alle",
  },
  liste: {
    label: "Fragen und Antworten",
    themen: "Themen",
    hilfeTitel: "Wie geht das genau?",
    hilfeText: "Schritt-für-Schritt-Anleitungen findest du im Hilfe-Center.",
    hilfeKnopf: "Zur Hilfe",
    leer: "Dazu haben wir noch keine Antwort. ",
    leerLink: "Schreib uns",
    leerEnde: ", wir ergänzen sie.",
  },
  band: {
    kicker: "Noch offen?",
    titel: "Frage nicht dabei? ",
    titelHl: "Schreib uns.",
    lead: "Wir antworten persönlich. Gute Fragen landen danach hier im FAQ.",
    nachricht: "Nachricht schreiben",
    nachrichtKlein: "Antwort von einem Menschen",
    hilfe: "Hilfe-Center",
    hilfeKlein: "Anleitungen zu allem in Prepped",
    schulen: "Anfrage für Schulen",
    schulenKlein: "Für Lehrkräfte, Direktion und Träger",
  },
};

export type FaqTexte = typeof de;

export const TEXTE: Sprachdatei<FaqTexte> = {
  de,
  en: {
    meta: {
      titel: "FAQ · Prepped",
      beschreibung: "Answers about Prepped: free during the launch phase, Plus, the AI tutor, privacy, and questions from parents and schools.",
    },
    kopf: {
      pfad: "Breadcrumb",
      faq: "FAQ",
      antworten: (n) => `${n} answers`,
      titel: "Questions? ",
      abgehakt: "Ticked off.",
      unter: "For you, for your parents and for your school. Type a keyword or pick a topic.",
      sucheLabel: "Search the questions",
      sucheBeispiel: "e.g. free, data, Matura",
      kategorien: "Categories",
      alle: "All",
    },
    liste: {
      label: "Questions and answers",
      themen: "Topics",
      hilfeTitel: "How exactly does it work?",
      hilfeText: "You can find step-by-step guides in the help centre.",
      hilfeKnopf: "Go to help",
      leer: "We don't have an answer to that yet. ",
      leerLink: "Write to us",
      leerEnde: " and we will add it.",
    },
    band: {
      kicker: "Still wondering?",
      titel: "Question not listed? ",
      titelHl: "Write to us.",
      lead: "We answer personally. Good questions end up here in the FAQ afterwards.",
      nachricht: "Send a message",
      nachrichtKlein: "Answered by a human",
      hilfe: "Help centre",
      hilfeKlein: "Guides to everything in Prepped",
      schulen: "Enquiry for schools",
      schulenKlein: "For teachers, head teachers and school operators",
    },
  },
};
