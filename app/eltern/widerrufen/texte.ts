/**
 * Sprachdatei (lib/sprache.ts) für /eltern/widerrufen (Eltern nehmen die Zustimmung zur KI-Nutzung zurück, DSGVO
 * Art. 7 Abs. 3). Rechtlich bedeutsam: die englische Fassung muss inhaltlich genau der deutschen entsprechen.
 */
import type { Sprachdatei } from "@/lib/sprache";

type Ergebnis = { titel: string; text: string };

const de = {
  metaTitel: "Zustimmung widerrufen",
  ergebnis: {
    ja: {
      titel: "Ihre Zustimmung ist widerrufen ✓",
      text: "Die KI-Funktionen von Prepped (KI-Tutor, Hochladen, KI-Übungen …) sind für Ihr Kind ab sofort gesperrt. Alles andere kann es weiter nutzen. Möchten Sie später doch zustimmen, kann Ihr Kind Ihnen unter „Mein Konto“ eine neue Mail schicken.",
    },
    fehler: {
      titel: "Link ungültig",
      text: "Der Link ist unbekannt oder wurde schon benutzt (dann ist die Zustimmung bereits widerrufen). Hat Ihr Kind Ihnen inzwischen eine neue Mail geschickt, nutzen Sie bitte den Link darin – oder schreiben Sie uns (Kontakt im Impressum).",
    },
    bremse: { titel: "Zu viele Versuche", text: "Bitte warten Sie eine Viertelstunde und versuchen Sie es dann nochmal." },
  } as Record<string, Ergebnis>,
  tag: "Eltern-Zustimmung",
  frage: (kind: string) => `Zustimmung für ${kind} widerrufen?`,
  benutzername: "Benutzername",
  stand: (zugestimmt: boolean): string =>
    zugestimmt
      ? "Sie haben der Nutzung der KI-Funktionen zugestimmt. Mit dem Knopf unten nehmen Sie diese Zustimmung zurück."
      : "Sie haben (noch) nicht zugestimmt. Mit dem Knopf unten wird die Anfrage beendet und der Zustimmungs-Link ungültig.",
  folgen:
    "Danach sind die KI-Funktionen für Ihr Kind sofort gesperrt; Lernseiten, Lernkarten und Gruppen gehen weiter. Was bis jetzt an die KI geschickt wurde, bleibt davon unberührt (laut Anbieter nach spätestens 30 Tagen gelöscht). Die Altersangabe Ihres Kindes wird wieder auf „unter 14“ gesetzt. Mehr in der",
  datenschutzerklaerung: "Datenschutzerklärung",
  widerrufen: "Zustimmung widerrufen",
  wasIst: "Was ist Prepped?",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    metaTitel: "Withdraw consent",
    ergebnis: {
      ja: {
        titel: "Your consent has been withdrawn ✓",
        text: "The AI features of Prepped (AI tutor, uploads, AI exercises …) are blocked for your child from now on. Your child can keep using everything else. If you want to give consent later after all, your child can send you a new email under “My account”.",
      },
      fehler: {
        titel: "Invalid link",
        text: "The link is unknown or has already been used (in that case consent has already been withdrawn). If your child has sent you a new email in the meantime, please use the link in it – or write to us (contact details in the legal notice).",
      },
      bremse: { titel: "Too many attempts", text: "Please wait a quarter of an hour and then try again." },
    },
    tag: "Parental consent",
    frage: (kind) => `Withdraw consent for ${kind}?`,
    benutzername: "username",
    stand: (zugestimmt) =>
      zugestimmt
        ? "You have given consent to the use of the AI features. The button below withdraws this consent."
        : "You have not given consent (yet). The button below ends the request and makes the consent link invalid.",
    folgen:
      "After that, the AI features are blocked for your child immediately; study pages, flashcards and groups keep working. Data already sent to the AI is not affected (according to the provider, it is deleted after 30 days at the latest). Your child's age information is set back to “under 14”. More in the",
    datenschutzerklaerung: "privacy policy",
    widerrufen: "Withdraw consent",
    wasIst: "What is Prepped?",
  },
};
