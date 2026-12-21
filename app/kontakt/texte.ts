/**
 * Sprachdatei (lib/sprache.ts) für /kontakt (Englisch: /en/contact), das Kontaktformular und die Meldungen der
 * Server-Aktion (./aktionen.ts). Läuft am Server und im Browser.
 */
import type { Sprachdatei } from "@/lib/sprache";

/** Themen der Auswahl im Formular; ?thema=… in der Adresse wählt vor (z. B. /kontakt?thema=firmen von /kooperationen) */
export const THEMEN = ["allgemein", "eltern", "schule", "kooperation", "presse", "fehler"] as const;
export type Thema = (typeof THEMEN)[number];
/** Alte Adressen /kontakt?thema=firmen führen zur Kooperation */
export function themaAus(wert: unknown): Thema {
  if (wert === "firmen") return "kooperation";
  return istThema(wert) ? wert : "allgemein";
}
export function istThema(wert: unknown): wert is Thema {
  return typeof wert === "string" && (THEMEN as readonly string[]).includes(wert);
}

const de = {
  meta: {
    titel: "Kontakt · Prepped",
    beschreibung: "Schreib uns: Fragen, Ideen oder Probleme mit Prepped. Wir antworten per E-Mail.",
  },
  pfad: { label: "Pfad", seite: "Kontakt" },
  titel: "Schreib ",
  titelMark: "uns.",
  unter: "Wir antworten per E-Mail.",
  formularLabel: "Kontaktformular",
  schulen: "Schulen",
  schulenVor: "Anfragen für den Schul-Plan bitte über ",
  schulenLink: "Für Schulen",
  mailVor: "Oder schreib direkt an ",
  instagram: "Oder schick uns eine Nachricht auf Instagram: ",
  instagramZeit: "Antwort meist in 2 Tagen.",
  beantwortet: "Vielleicht schon beantwortet: ",
  faq: "FAQ",
  hilfe: "Hilfe",
  mehr: "Mehr über Prepped",
  mehrLinks: { eltern: "Für Eltern", kooperation: "Kooperationen", ueberUns: "Über uns" },
  formular: {
    angekommen: "Angekommen.",
    thema: "Worum geht's?",
    themen: {
      allgemein: "Allgemein",
      eltern: "Als Elternteil",
      schule: "Schule oder Lehrkraft",
      kooperation: "Kooperation",
      presse: "Presse",
      fehler: "Fehler melden",
    } as Record<Thema, string>,
    name: "Name",
    email: "E-Mail",
    nachricht: "Nachricht",
    webseite: "Webseite",
    wirdGesendet: "Wird gesendet …",
    senden: "Nachricht senden",
    datenschutz: "Wir nutzen deine Angaben nur, um dir zu antworten, und löschen sie spätestens nach 12 Monaten. Mehr in der ",
    datenschutzLink: "Datenschutzerklärung",
  },
  /** Meldungen von ./aktionen.ts */
  meldungen: {
    danke: "Danke! Wir antworten per E-Mail.",
    angekommen: "Danke! Deine Nachricht ist angekommen. Wir antworten per E-Mail.",
    name: "Bitte deinen Namen angeben.",
    email: "Bitte eine gültige E-Mail-Adresse angeben.",
    nachricht: "Bitte schreib uns ein paar Worte.",
    zuLang: (max: number) => `Höchstens ${max} Zeichen.`,
    pruefen: "Bitte prüfe deine Angaben.",
    zuViele: "Zu viele Nachrichten in kurzer Zeit. Bitte versuch es später nochmal.",
    /** Meldungen aus lib/botschutz.ts (deutsch) → Übersetzung; fehlt eine, bleibt der deutsche Text */
    bot: {} as Record<string, string>,
  },
};

export type KontaktTexte = typeof de;
export type KontaktFormularTexte = KontaktTexte["formular"];

export const TEXTE: Sprachdatei<KontaktTexte> = {
  de,
  en: {
    meta: {
      titel: "Contact · Prepped",
      beschreibung: "Write to us: questions, ideas or problems with Prepped. We reply by email.",
    },
    pfad: { label: "Breadcrumb", seite: "Contact" },
    titel: "Write to ",
    titelMark: "us.",
    unter: "We reply by email.",
    formularLabel: "Contact form",
    schulen: "Schools",
    schulenVor: "For school plan enquiries, please use ",
    schulenLink: "For schools",
    mailVor: "Or write directly to ",
    instagram: "Or send us a message on Instagram: ",
    instagramZeit: "We usually reply within 2 days.",
    beantwortet: "Maybe already answered: ",
    faq: "FAQ",
    hilfe: "Help",
    mehr: "More about Prepped",
    mehrLinks: { eltern: "For parents", kooperation: "Partnerships", ueberUns: "About us" },
    formular: {
      angekommen: "Received.",
      thema: "What is it about?",
      themen: {
        allgemein: "General",
        eltern: "As a parent",
        schule: "School or teacher",
        kooperation: "Partnership",
        presse: "Press",
        fehler: "Report a bug",
      },
      name: "Name",
      email: "Email",
      nachricht: "Message",
      webseite: "Website",
      wirdGesendet: "Sending …",
      senden: "Send message",
      datenschutz: "We only use your details to reply to you and delete them after 12 months at the latest. More in the ",
      datenschutzLink: "privacy policy",
    },
    meldungen: {
      danke: "Thank you! We'll reply by email.",
      angekommen: "Thank you! Your message has arrived. We'll reply by email.",
      name: "Please enter your name.",
      email: "Please enter a valid email address.",
      nachricht: "Please write us a few words.",
      zuLang: (max) => `${max} characters at most.`,
      pruefen: "Please check your details.",
      zuViele: "Too many messages in a short time. Please try again later.",
      bot: {
        "Die Sicherheitsprüfung hat nicht geklappt. Bitte lade die Seite neu und versuch es nochmal.":
          "The security check didn't work. Please reload the page and try again.",
        "Die Seite war zu lange offen. Bitte nochmal absenden.": "The page was open for too long. Please send it again.",
      },
    },
  },
};
