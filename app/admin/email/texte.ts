import type { Sprachdatei } from "@/lib/sprache";
import type { Ereignis } from "@/lib/mail";
import type { ErinnerungArt } from "@/lib/erinnerungen";

/** Admin → System → E-Mail – Deutsch und Englisch (lib/sprache.ts). Namen der Ereignisse/Erinnerungen: Deutsch aus lib/, hier nur Englisch. */
const de = {
  titel: "E-Mail",
  absender: (a: string) => `Absender: ${a}`,
  nichtEingerichtet: "E-Mail ist noch nicht eingerichtet: Zugang unten eintragen.",
  vorschauTitel: "Vorschau aller Mails",
  vorschauHilfe: "So sehen die automatischen Mails aus – mit Beispieldaten. Es wird nichts verschickt.",
  zuletzt: "Zuletzt verschickt",
  ereignisse: null as Record<Ereignis, { name: string; hilfe: string }> | null,
  erinnerungen: null as Record<ErinnerungArt, { name: string; hilfe: string }> | null,
};

const en: typeof de = {
  titel: "Email",
  absender: (a) => `Sender: ${a}`,
  nichtEingerichtet: "Email is not set up yet: enter the access details below.",
  vorschauTitel: "Preview of all emails",
  vorschauHilfe: "This is how the automatic emails look, with sample data. Nothing is sent.",
  zuletzt: "Recently sent",
  ereignisse: {
    registrierung: { name: "New sign-up", hilfe: "Someone creates their own account (with a code or an invite)." },
    anfrage: { name: "New school enquiry", hilfe: "Someone fills in \"Enquire as a school\" on the home page." },
    kontakt: { name: "New contact message", hilfe: "Someone writes via the form on /kontakt (also lands under Inbox → Feedback)." },
    einladung: { name: "Invite accepted", hilfe: "An invited teacher or student has signed up." },
    wunsch: { name: "New material request", hilfe: "Someone requests new material." },
    mitschrift: { name: "New notes", hilfe: "Someone uploads notes." },
    termine: { name: "Material missing before an exam", hilfe: "14 and 7 days before an exam, if there is no material or no pages for it yet." },
    alarm: { name: "Server alert", hilfe: "Disk almost full, many errors, backup too old … (rules under Admin → Monitoring)" },
  },
  erinnerungen: {
    pruefung: { name: "Exams", hilfe: "7, 3 and 1 day before a class test or test, with the material" },
    abgabe: { name: "Assignments", hilfe: "1 day before an assignment deadline, if tasks are still missing" },
    lehrkraft: { name: "Exams in my courses (teachers)", hilfe: "14 and 7 days before, with the state of the material" },
    mitteilung: { name: "Announcements from my courses", hilfe: "when a teacher also sends a message to the course by email" },
    plan: { name: "Notes about my plan", hilfe: "once, before the starter phase ends and Plus features need a code" },
  },
};

export const TEXTE: Sprachdatei<typeof de> = { de, en };
