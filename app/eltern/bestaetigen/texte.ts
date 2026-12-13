/**
 * Sprachdatei (lib/sprache.ts) für /eltern/bestaetigen (Zustimmung der Eltern, DSGVO). Rechtlich bedeutsam: die
 * englische Fassung muss inhaltlich genau der deutschen entsprechen.
 */
import type { Sprachdatei } from "@/lib/sprache";

type Ergebnis = { titel: string; text: string };

const de = {
  metaTitel: "Zustimmung der Eltern",
  ergebnis: {
    ja: {
      titel: "Danke, Ihre Zustimmung ist gespeichert ✓",
      text: "Ihr Kind kann die KI-Funktionen von Prepped ab sofort nutzen. Zurücknehmen geht jederzeit: über den Link „Zustimmung widerrufen“ in unserer Mail (bitte aufheben), Ihr Kind unter „Mein Konto“, oder Sie schreiben uns (Kontakt im Impressum).",
    },
    nein: {
      titel: "Sie haben nicht zugestimmt",
      text: "Das ist in Ordnung. Ihr Kind kann Prepped weiter nutzen – nur ohne die KI-Funktionen. Ändern Sie Ihre Meinung, kann Ihr Kind Ihnen unter „Mein Konto“ eine neue Mail schicken.",
    },
    fehler: {
      titel: "Link ungültig",
      text: "Der Link ist abgelaufen oder wurde schon benutzt. Ihr Kind kann Ihnen unter „Mein Konto“ eine neue Mail schicken.",
    },
    bremse: { titel: "Zu viele Versuche", text: "Bitte warten Sie eine Viertelstunde und versuchen Sie es dann nochmal." },
  } as Record<string, Ergebnis>,
  tag: "Eltern-Zustimmung",
  frage: (kind: string) => `Darf ${kind} die KI-Funktionen nutzen?`,
  benutzername: "Benutzername",
  einleitung:
    "lernt mit Prepped, einer Lernplattform für die Schule: Lernseiten, Lernkarten, Übungen und ein KI-Tutor, der bei Fragen zum Stoff hilft. Ihr Kind hat angegeben, noch nicht 14 Jahre alt zu sein. Nach dem Datenschutzrecht (DSGVO) brauchen wir deshalb Ihre Zustimmung, bevor es die KI-Funktionen nutzt.",
  wasGeht: "Was an die KI geht",
  daten:
    "Fragen an den Tutor, der Gesprächsverlauf, mitgeschickte Fotos, Antworten bei KI-Übungen und hochgeladene Unterlagen – jeweils mit dem passenden Lernstoff. Der Name Ihres Kindes wird nicht mitgeschickt. Die KI betreibt",
  usa: " Die Daten werden in den USA verarbeitet (abgesichert mit EU-Standardvertragsklauseln); laut Anbieter werden sie nicht zum Trainieren verwendet und nach spätestens 30 Tagen gelöscht.",
  sprache: " Sprachaufnahmen (wenn Ihr Kind mit dem Tutor spricht) gehen zum Abschreiben an ElevenLabs Inc. (USA) und werden nicht gespeichert.",
  ohne: "Ohne Zustimmung kann Ihr Kind alles andere weiter nutzen. Zurücknehmen geht jederzeit. Mehr in der",
  datenschutzerklaerung: "Datenschutzerklärung",
  zustimmen: "Ich stimme zu",
  nichtZustimmen: "Ich stimme nicht zu",
  wasIst: "Was ist Prepped?",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    metaTitel: "Parental consent",
    ergebnis: {
      ja: {
        titel: "Thank you, your consent has been saved ✓",
        text: "Your child can use the AI features of Prepped from now on. You can withdraw consent at any time: via the “Withdraw consent” link in our email (please keep it), your child under “My account”, or you can write to us (contact details in the legal notice).",
      },
      nein: {
        titel: "You have not given consent",
        text: "That's fine. Your child can keep using Prepped, just without the AI features. If you change your mind, your child can send you a new email under “My account”.",
      },
      fehler: {
        titel: "Invalid link",
        text: "The link has expired or has already been used. Your child can send you a new email under “My account”.",
      },
      bremse: { titel: "Too many attempts", text: "Please wait a quarter of an hour and then try again." },
    },
    tag: "Parental consent",
    frage: (kind) => `May ${kind} use the AI features?`,
    benutzername: "username",
    einleitung:
      "is learning with Prepped, a learning platform for school: study pages, flashcards, exercises and an AI tutor that helps with questions about the material. Your child has stated that they are not yet 14 years old. Under data protection law (GDPR) we therefore need your consent before they use the AI features.",
    wasGeht: "What is sent to the AI",
    daten:
      "Questions to the tutor, the chat history, photos sent along, answers in AI exercises and uploaded documents, each together with the relevant learning material. Your child's name is not sent. The AI is operated by",
    usa: " The data is processed in the USA (safeguarded by EU standard contractual clauses); according to the provider, it is not used for training and is deleted after 30 days at the latest.",
    sprache: " Voice recordings (when your child talks to the tutor) are sent to ElevenLabs Inc. (USA) for transcription and are not stored.",
    ohne: "Without consent, your child can keep using everything else. You can withdraw consent at any time. More in the",
    datenschutzerklaerung: "privacy policy",
    zustimmen: "I give my consent",
    nichtZustimmen: "I do not give my consent",
    wasIst: "What is Prepped?",
  },
};
