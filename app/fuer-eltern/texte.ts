/**
 * Sprachdatei (lib/sprache.ts) für /fuer-eltern (Englisch: /en/for-parents). Eltern werden gesiezt (wie die Mails und
 * Seiten unter /eltern). Nur Fakten, die im Code stehen: Zustimmung unter 14 (lib/eltern.ts), Bezahlen über die Eltern
 * (lib/zahlung-dienst.ts, nur wenn der Schalter „bezahlen“ für alle an ist), Daten wie in lib/faq.ts.
 */
import type { Sprachdatei } from "@/lib/sprache";
import type { InfoKarte, InfoTeil } from "@/components/oeffentlich/info/Teile";

type Fakten = { tage: number; bis: string | null; gruender: number };

const de = {
  meta: {
    titel: "Für Eltern: Was Ihr Kind mit Prepped macht · Prepped",
    beschreibung: "Prepped für Eltern: Wie die Lern-App funktioniert, warum der KI-Tutor nicht vorsagt, Zustimmung unter 14, Daten und Kosten.",
  },
  pfad: { label: "Pfad", seite: "Für Eltern" },
  titel: "Für ",
  titelMark: "Eltern.",
  unter: "Was Ihr Kind mit Prepped macht, was die KI darf und was es kostet.",
  was: {
    kicker: "Kurz erklärt",
    titel: "Lernen mit dem Stoff aus dem Unterricht.",
    lead: "Eine Lern-App im Browser, von der Unterstufe bis zur Matura.",
    karten: [
      { titel: "Lernseiten und Lernkarten", text: ["Aus dem Stoff für die nächste Schularbeit. Mit Plus auch Übungen und ein Probetest."] },
      { titel: "Keine fertigen Hausübungen", text: ["Der KI-Tutor gibt zuerst einen Tipp, nicht gleich die Lösung."] },
      { titel: "Im Browser, ohne App-Store", text: ["Auf Handy, Tablet und Laptop."] },
    ] as InfoKarte[],
  },
  unter14: {
    kicker: "Unter 14",
    titel: "Ohne Ihre Zustimmung keine KI.",
    lead: "Nach der DSGVO brauchen wir bei Kindern unter 14 die Zustimmung der Eltern, bevor sie die KI-Funktionen nutzen.",
    wie: "So geht die Zustimmung",
    schritte: (f: Fakten) => [
      { titel: "Ihr Kind gibt an, dass es unter 14 ist", text: "Das fragen wir bei der Registrierung." },
      { titel: "Es trägt Ihre E-Mail-Adresse ein", text: "Unter „Mein Konto“. Sie bekommen eine Mail von Prepped." },
      { titel: "Sie entscheiden", text: `Über den Link in der Mail stimmen Sie zu oder nicht. Der Link gilt ${f.tage} Tage.` },
      { titel: "Zurücknehmen geht jederzeit", text: "Über den Link „Zustimmung widerrufen“ in derselben Mail. Die KI-Funktionen sind dann sofort gesperrt." },
    ],
    ohne: "Ohne Zustimmung: Lernseiten, Lernkarten, Gruppen und alles ohne KI gehen trotzdem. Gesperrt sind KI-Tutor, Hochladen mit KI und KI-Übungen.",
  },
  daten: {
    kicker: "Daten",
    titel: "Was mit den Daten passiert.",
    kurz: "Server und Datenbank liegen in der EU. KI-Anfragen gehen ohne Namen an Anthropic (USA). Kein Verkauf von Daten.",
    mehr: "Alle Details",
  },
  kosten: {
    kicker: "Kosten",
    titel: "Was es kostet.",
    karten: (f: Fakten, bezahlen: boolean): InfoKarte[] => [
      f.bis
        ? { titel: "Startphase", text: [`Bis ${f.bis} ist alles gratis, auch Plus.${f.gruender > 0 ? ` Wer sich bis dahin registriert, bekommt danach noch ${f.gruender} Monate Plus.` : ""}`] }
        : { titel: "Gratis-Plan", text: ["Der Gratis-Plan bleibt gratis. Es startet kein Abo von selbst."] },
      { titel: "Plus", text: ["Mehr Tutor-Fragen, Probetest, Matura-Training. Details unter ", { text: "Preise", href: "/preise" }, "."] },
      bezahlen
        ? { titel: "Wer zahlt", text: ["Unter 18 zahlt Ihr Kind nie selbst. Möchte es Plus, schickt es Ihnen eine Mail mit Link. Sie zahlen auf Ihrer eigenen Seite und können dort jederzeit kündigen."] }
        : { titel: "Wer zahlt", text: ["Im Moment gibt es nichts zu bezahlen. Plus gibt es derzeit über die Startphase, die Schule oder einen Code."] },
    ],
  },
  fragen: {
    kicker: "Fragen",
    titel: "Häufige Fragen von Eltern",
    hausuebung: {
      f: "Macht die KI die Hausübung für mein Kind?",
      a: "Nein. Der KI-Tutor schreibt keine fertigen Hausübungen. Bei Aufgaben gibt es zuerst einen Tipp, nicht gleich die Lösung.",
    },
    schule: {
      f: "Braucht mein Kind eine Schule, die Prepped nutzt?",
      a: "Nein. Mit Schule oder Lehrkraft geht mehr, weil die Lehrkraft Stoff freigeben kann. Hochladen, Lernseiten und der KI-Tutor gehen auch so.",
    },
    loeschen: {
      f: "Kann ich die Daten meines Kindes löschen lassen?",
      a: "Ja. Ihr Kind kann unter „Mein Konto“ seine Daten herunterladen und das Konto löschen. Sie können uns auch schreiben.",
    },
  },
  band: {
    titel: "Noch Fragen?",
    text: ["Schreiben Sie uns. Mehr Antworten in den ", { text: "häufigen Fragen", href: "/faq" }, "."] as InfoTeil[],
    knopf: "Nachricht schreiben",
    zweiter: "Demo ansehen",
  },
};

export type ElternTexte = typeof de;

export const TEXTE: Sprachdatei<ElternTexte> = {
  de,
  en: {
    meta: {
      titel: "For parents: what your child does with Prepped · Prepped",
      beschreibung: "Prepped for parents: how the study app works, why the AI tutor doesn't give away answers, consent under 14, data and costs.",
    },
    pfad: { label: "Breadcrumb", seite: "For parents" },
    titel: "For ",
    titelMark: "parents.",
    unter: "What your child does with Prepped, what the AI may do and what it costs.",
    was: {
      kicker: "In short",
      titel: "Learning with the material from class.",
      lead: "A study app in the browser, from lower secondary school to the Matura.",
      karten: [
        { titel: "Study pages and flashcards", text: ["From the material for the next class test (Schularbeit). With Plus also exercises and a practice test."] },
        { titel: "No ready-made homework", text: ["The AI tutor gives a hint first, not the answer straight away."] },
        { titel: "In the browser, no app store", text: ["On phone, tablet and laptop."] },
      ],
    },
    unter14: {
      kicker: "Under 14",
      titel: "No AI without your consent.",
      lead: "Under the GDPR, we need a parent's consent before children under 14 use the AI features.",
      wie: "How consent works",
      schritte: (f: Fakten) => [
        { titel: "Your child says they are under 14", text: "We ask this when they sign up." },
        { titel: "They enter your email address", text: "Under “My account”. You get an email from Prepped." },
        { titel: "You decide", text: `Use the link in the email to agree or not. The link is valid for ${f.tage} days.` },
        { titel: "You can withdraw at any time", text: "Via the “Withdraw consent” link in the same email. The AI features are then blocked immediately." },
      ],
      ohne: "Without consent: study pages, flashcards, groups and everything without AI still work. The AI tutor, uploading with AI and AI exercises are blocked.",
    },
    daten: {
      kicker: "Data",
      titel: "What happens to the data.",
      kurz: "Servers and the database are in the EU. AI requests go to Anthropic (USA) without names. No selling of data.",
      mehr: "All details",
    },
    kosten: {
      kicker: "Costs",
      titel: "What it costs.",
      karten: (f: Fakten, bezahlen: boolean): InfoKarte[] => [
        f.bis
          ? { titel: "Launch phase", text: [`Until ${f.bis}, everything is free, including Plus.${f.gruender > 0 ? ` Sign up by then and you get ${f.gruender} more months of Plus afterwards.` : ""}`] }
          : { titel: "Free plan", text: ["The free plan stays free. No subscription starts by itself."] },
        { titel: "Plus", text: ["More tutor questions, practice tests, Matura training. Details under ", { text: "pricing", href: "/preise" }, "."] },
        bezahlen
          ? { titel: "Who pays", text: ["Under 18, your child never pays themselves. If they want Plus, they send you an email with a link. You pay on your own page and can cancel there at any time."] }
          : { titel: "Who pays", text: ["At the moment there is nothing to pay. Plus is currently available through the launch phase, the school or a code."] },
      ],
    },
    fragen: {
      kicker: "Questions",
      titel: "Frequent questions from parents",
      hausuebung: {
        f: "Does the AI do my child's homework?",
        a: "No. The AI tutor doesn't write finished homework. For exercises, there is a hint first, not the solution straight away.",
      },
      schule: {
        f: "Does my child need a school that uses Prepped?",
        a: "No. With a school or teacher there is more, because the teacher can share material. Uploading, study pages and the AI tutor work anyway.",
      },
      loeschen: {
        f: "Can I have my child's data deleted?",
        a: "Yes. Your child can download their data and delete the account under “My account”. You can also write to us.",
      },
    },
    band: {
      titel: "Any questions?",
      text: ["Write to us. More answers in the ", { text: "FAQ", href: "/faq" }, "."],
      knopf: "Write a message",
      zweiter: "See the demo",
    },
  },
};
