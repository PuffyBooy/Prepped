/**
 * Sprachdatei (lib/sprache.ts) für die kleinen Komponenten rund ums Anmelden: AuthRahmen, SchulWahl, CodeEingabe,
 * ElternBereich, Abgeschaltet, Abmelden. Läuft am Server und im Browser.
 */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  rahmen: {
    standardListe: ["Vokabeln", "Übersetzen", "Probetest"] as string[],
    handy: "Be prepped.",
    lernenMit: "Lernen mit prepped",
    zurStartseite: "Zur Startseite",
    plattformVon: "Eine Lernplattform von",
    keineSchule: "Noch keine Schule dabei?",
    demo: "Demo ausprobieren",
    findeSchule: "Finde deine Schule",
    zurueck: "← Zur Startseite",
  },
  schulWahl: {
    ohneSchule: "Ohne Schule",
    spaeterKonto: "Du kannst deine Schule später unter „Mein Konto“ hinzufügen.",
    aendern: "Ändern",
    platzhalter: "Name, Ort, PLZ oder Adresse deiner Schule",
    gefunden: "Gefundene Schulen",
    sucht: "Sucht …",
    sucheFehler: "Die Suche geht gerade nicht. Versuch es gleich nochmal.",
    keine: "Keine Schule gefunden.",
    spaeter: "Später im Konto hinzufügen",
    ohneWeiter: "Ohne Schule weiter",
  },
  code: { label: "Code" },
  eltern: {
    frage: "Bist du mindestens 14 Jahre alt?",
    erklaerung:
      "Unter 14 brauchen die KI-Funktionen (Tutor, Hochladen, KI-Übungen) laut Datenschutzrecht die Zustimmung deiner Eltern. Alles andere kannst du sofort nutzen. Wir speichern nur deine Antwort, kein Geburtsdatum.",
    ja: "Ja, mindestens 14",
    nein: "Nein, jünger",
    abbrechen: "Abbrechen",
    angegeben: (mind14: boolean) => `Du hast angegeben: ${mind14 ? "mindestens 14 Jahre" : "unter 14 Jahre"}.`,
    aendern: "Ändern",
    aendernGesperrt:
      "Ändern auf „mindestens 14“ geht erst, wenn deine Eltern zugestimmt haben. Bist du schon 14 und die Angabe war ein Versehen? Sag deiner Lehrkraft Bescheid oder schreib uns – wir ändern das dann.",
    zugestimmt: (datum: string) => `Deine Eltern haben am ${datum} zugestimmt. Du kannst die KI-Funktionen nutzen.`,
    zuruecknehmenFrage: "Zustimmung wirklich zurücknehmen? Danach sind die KI-Funktionen gesperrt, bis deine Eltern wieder zustimmen.",
    zuruecknehmen: "Zustimmung zurücknehmen",
    angefragt: (datum: string, email: string | null, linkOffen: boolean) =>
      `Wir haben deinen Eltern am ${datum} eine Mail geschickt${email ? ` (an ${email})` : ""}. ${linkOffen ? "Sobald sie zustimmen, kannst du die KI-Funktionen nutzen." : "Der Link darin ist abgelaufen – schick einfach eine neue Mail."}`,
    nochNicht:
      "Für die KI-Funktionen brauchen wir die Zustimmung deiner Eltern. Trag ihre E-Mail-Adresse ein: Sie bekommen eine Mail mit einer kurzen Erklärung und einem Knopf zum Zustimmen.",
    platzhalter: "eltern@beispiel.at",
    emailLabel: "E-Mail deiner Eltern",
    erneut: "Erneut senden",
    mail: "Mail an meine Eltern",
    // components/AlterFrageFenster.tsx: einmal nach dem Anmelden, wenn ein älteres Schüler-Konto die Frage noch nicht beantwortet hat
    fensterTitel: "Kurze Frage: Bist du mindestens 14?",
    fensterText: "Prepped nutzt fast überall KI. Unter 14 brauchst du dafür das OK deiner Eltern. Wir speichern kein Geburtsdatum, nur deine Antwort.",
    fensterElternTitel: "Dann fragen wir deine Eltern",
    fensterElternText:
      "Trag die E-Mail-Adresse deiner Eltern ein. Sie bekommen eine Mail und können mit einem Klick zustimmen. Lernseiten lesen, Lernkarten und Gruppen gehen schon jetzt.",
    fensterKonto: "Das geht auch später unter Mein Konto → Alter und Eltern.",
    spaeter: "Später",
  },
  abgeschaltet: { titel: "Gerade abgeschaltet", startseite: "Zur Startseite" },
  abmelden: { vergessen: "Auf diesem Gerät vergessen", abmelden: "Abmelden" },
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    rahmen: {
      standardListe: ["Vocabulary", "Translating", "Practice test"],
      handy: "Be prepped.",
      lernenMit: "Learning with prepped",
      zurStartseite: "To the home page",
      plattformVon: "A learning platform by",
      keineSchule: "Your school isn't on board yet?",
      demo: "Try the demo",
      findeSchule: "Find your school",
      zurueck: "← Home",
    },
    schulWahl: {
      ohneSchule: "No school",
      spaeterKonto: "You can add your school later under “My account”.",
      aendern: "Change",
      platzhalter: "Name, town, postcode or address of your school",
      gefunden: "Schools found",
      sucht: "Searching …",
      sucheFehler: "Search isn't working right now. Try again in a moment.",
      keine: "No school found.",
      spaeter: "Add it later in your account",
      ohneWeiter: "Continue without a school",
    },
    code: { label: "Code" },
    eltern: {
      frage: "Are you at least 14 years old?",
      erklaerung:
        "If you're under 14, data protection law says you need your parents' consent to use the AI features (tutor, uploads, AI exercises). You can use everything else straight away. We only save your answer, not your date of birth.",
      ja: "Yes, 14 or older",
      nein: "No, younger",
      abbrechen: "Cancel",
      angegeben: (mind14) => `You said you are ${mind14 ? "at least 14 years old" : "under 14 years old"}.`,
      aendern: "Change",
      aendernGesperrt:
        "You can only change this to “at least 14” once your parents have given consent. Are you already 14 and this was a mistake? Tell your teacher or write to us and we'll change it.",
      zugestimmt: (datum) => `Your parents gave their consent on ${datum}. You can use the AI features.`,
      zuruecknehmenFrage: "Really withdraw consent? The AI features will then be blocked until your parents give consent again.",
      zuruecknehmen: "Withdraw consent",
      angefragt: (datum, email, linkOffen) =>
        `We sent your parents an email on ${datum}${email ? ` (to ${email})` : ""}. ${linkOffen ? "As soon as they give consent, you can use the AI features." : "The link in it has expired, so just send a new email."}`,
      nochNicht:
        "For the AI features we need your parents' consent. Enter their email address: they'll get an email with a short explanation and a button to give consent.",
      platzhalter: "parents@example.com",
      emailLabel: "Your parents' email",
      erneut: "Send again",
      mail: "Email my parents",
      fensterTitel: "Quick question: are you at least 14?",
      fensterText: "Prepped uses AI almost everywhere. If you're under 14, you need your parents' OK for that. We don't save your date of birth, only your answer.",
      fensterElternTitel: "Then we'll ask your parents",
      fensterElternText:
        "Enter your parents' email address. They'll get an email and can give consent with one click. You can already read study pages and use flashcards and groups.",
      fensterKonto: "You can also do this later under My account → Age and parents.",
      spaeter: "Later",
    },
    abgeschaltet: { titel: "Switched off right now", startseite: "To the home page" },
    abmelden: { vergessen: "Forget me on this device", abmelden: "Sign out" },
  },
};
