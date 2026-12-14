/**
 * Sprachdatei (lib/sprache.ts) für /eltern/plus, /eltern/plus/danke und /eltern/plus/verwalten (Eltern bezahlen Plus
 * für ihr Kind, Schalter „bezahlen“). Rechtlich bedeutsam (Widerrufsrecht, FAGG § 18): die englische Fassung muss
 * inhaltlich genau der deutschen entsprechen. Eltern werden gesiezt.
 */
import type { Sprachdatei } from "@/lib/sprache";

type Ergebnis = { titel: string; text: string };

const de = {
  metaTitel: "Plus für Ihr Kind",
  metaDanke: "Danke",
  metaVerwalten: "Abo verwalten",
  tag: "Prepped Plus",
  testmodus: "Testmodus",
  testHinweis: "Testmodus: Es wird kein echtes Geld abgebucht.",
  frage: (kind: string) => `${kind} wünscht sich Prepped Plus`,
  einleitung: (kind: string) =>
    `${kind} lernt mit Prepped, einer Lernplattform für die Schule, und hat Sie gebeten, Plus zu bezahlen. Plus gilt dann für das Konto von ${kind}.`,
  wasPlus: "Das ist in Plus dabei",
  tutorMehr: "Mehr Fragen an den KI-Tutor pro Tag",
  preis: (betrag: string, intervall: string) => `${betrag} ${intervall}`,
  bedingungen:
    "Das Abo verlängert sich automatisch. Sie können jederzeit kündigen, Plus läuft dann bis zum Ende des bezahlten Zeitraums. Bezahlt wird sicher über Stripe; Prepped speichert keine Kartendaten.",
  sofort: "Ich möchte, dass Plus sofort beginnt.",
  widerruf: "Mir ist bewusst, dass ich dadurch mein 14-tägiges Widerrufsrecht verliere.",
  mehrIn: "Mehr in den",
  nutzungsbedingungen: "Nutzungsbedingungen",
  und: "und der",
  datenschutz: "Datenschutzerklärung",
  zurKasse: "Weiter zur Kasse",
  stand: {
    bezahlt: {
      titel: "Plus ist schon bezahlt ✓",
      text: "Für diese Anfrage ist alles erledigt. Das Abo verwalten Sie über den Link in Ihrer Bestätigungsmail.",
    },
    abgelaufen: {
      titel: "Die Anfrage ist abgelaufen",
      text: "Ihr Kind kann Ihnen unter „Mein Konto → Mitgliedschaft“ eine neue Mail schicken.",
    },
    ungueltig: {
      titel: "Link ungültig",
      text: "Der Link stimmt nicht oder gilt nicht mehr. Ihr Kind kann Ihnen unter „Mein Konto → Mitgliedschaft“ eine neue Mail schicken.",
    },
  } as Record<string, Ergebnis>,
  fehler: {
    haken: "Bitte setzen Sie beide Häkchen.",
    bremse: "Zu viele Versuche. Bitte warten Sie eine Viertelstunde und versuchen Sie es dann nochmal.",
    kasse: "Die Kasse konnte nicht geöffnet werden. Bitte versuchen Sie es später nochmal.",
  } as Record<string, string>,
  danke: {
    titel: "Danke! ✓",
    text: "Die Zahlung ist angekommen. Plus wird in wenigen Augenblicken für Ihr Kind freigeschaltet.",
    mail: "Sie bekommen eine Bestätigung per Mail. Darin steht auch der Link, mit dem Sie das Abo verwalten oder kündigen.",
  },
  verwalten: {
    titel: "Abo verwalten",
    text: "Über den Knopf kommen Sie zum Kundenportal unseres Zahlungsanbieters Stripe. Dort können Sie die Zahlungsart ändern, Rechnungen ansehen oder das Abo kündigen.",
    knopf: "Zum Kundenportal",
    fehler: "Das Kundenportal konnte nicht geöffnet werden. Der Link ist vielleicht nicht mehr gültig. Bitte versuchen Sie es später nochmal oder schreiben Sie uns (Kontakt im Impressum).",
  },
  wasIst: "Was ist Prepped?",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    metaTitel: "Plus for your child",
    metaDanke: "Thank you",
    metaVerwalten: "Manage subscription",
    tag: "Prepped Plus",
    testmodus: "Test mode",
    testHinweis: "Test mode: no real money is charged.",
    frage: (kind) => `${kind} would like Prepped Plus`,
    einleitung: (kind) =>
      `${kind} is learning with Prepped, a learning platform for school, and has asked you to pay for Plus. Plus then applies to ${kind}'s account.`,
    wasPlus: "What's included in Plus",
    tutorMehr: "More questions to the AI tutor per day",
    preis: (betrag, intervall) => `${betrag} ${intervall}`,
    bedingungen:
      "The subscription renews automatically. You can cancel at any time; Plus then runs until the end of the paid period. Payment is handled securely by Stripe; Prepped does not store any card details.",
    sofort: "I want Plus to start right away.",
    widerruf: "I understand that this means I lose my 14-day right of withdrawal.",
    mehrIn: "More in the",
    nutzungsbedingungen: "terms of use",
    und: "and the",
    datenschutz: "privacy policy",
    zurKasse: "Continue to checkout",
    stand: {
      bezahlt: {
        titel: "Plus has already been paid ✓",
        text: "Everything is done for this request. You can manage the subscription via the link in your confirmation email.",
      },
      abgelaufen: {
        titel: "The request has expired",
        text: "Your child can send you a new email under “My account → Membership”.",
      },
      ungueltig: {
        titel: "Invalid link",
        text: "The link is incorrect or no longer valid. Your child can send you a new email under “My account → Membership”.",
      },
    },
    fehler: {
      haken: "Please tick both boxes.",
      bremse: "Too many attempts. Please wait a quarter of an hour and then try again.",
      kasse: "The checkout could not be opened. Please try again later.",
    },
    danke: {
      titel: "Thank you! ✓",
      text: "Your payment has arrived. Plus will be unlocked for your child in a few moments.",
      mail: "You'll receive a confirmation by email. It also contains the link to manage or cancel the subscription.",
    },
    verwalten: {
      titel: "Manage subscription",
      text: "The button takes you to the customer portal of our payment provider Stripe. There you can change the payment method, view invoices or cancel the subscription.",
      knopf: "Go to customer portal",
      fehler: "The customer portal could not be opened. The link may no longer be valid. Please try again later or write to us (contact details in the legal notice).",
    },
    wasIst: "What is Prepped?",
  },
};
