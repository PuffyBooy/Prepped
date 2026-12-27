/**
 * Sprachdatei (lib/sprache.ts) für /ueber-uns (Englisch: /en/about). Nur belegte Aussagen: Betreiber aus dem Impressum
 * (lib/rechtliches.ts), Daten wie in lib/faq.ts, Datenverkauf wie dort. Geschichte (seit 2026, allein, warum) von Alex am 15.12.2026.
 */
import type { Sprachdatei } from "@/lib/sprache";
import type { InfoKarte, InfoTeil } from "@/components/oeffentlich/info/Teile";

const de = {
  meta: {
    titel: "Über uns: Wer Prepped baut · Prepped",
    beschreibung: "Wer hinter Prepped steckt, warum es Prepped gibt und was uns beim Lernen mit KI wichtig ist.",
  },
  pfad: { label: "Pfad", seite: "Über uns" },
  titel: "Über ",
  titelMark: "uns.",
  unter: "Wer Prepped baut und warum.",
  wer: {
    kicker: "Wer",
    titel: "Gebaut in Österreich.",
    text: (name: string | null): InfoTeil[][] => [
      [
        name
          ? `Prepped gibt es seit 2026. Gegründet und gebaut hat es ${name}, als Privatperson in Österreich, derzeit allein. Es steht kein Konzern und kein Verlag dahinter.`
          : "Prepped gibt es seit 2026. Gebaut wird es von einer Privatperson in Österreich, derzeit allein. Es steht kein Konzern und kein Verlag dahinter.",
      ],
      ["Alle Angaben zum Betreiber stehen im ", { text: "Impressum", href: "/impressum" }, "."],
    ],
  },
  warum: {
    kicker: "Warum",
    titel: "Lernen mit deinem eigenen Stoff.",
    text: [
      ["Vor einer Schularbeit zählt der Stoff aus dem Unterricht. Eine gute Möglichkeit, damit zu lernen, gab es nicht. Darum gibt es Prepped."],
      ["Gedacht für Schüler:innen von der Unterstufe bis zur Matura und für Lehrkräfte, die ihren Stoff dafür freigeben."],
    ] as InfoTeil[][],
  },
  wichtig: {
    kicker: "Was uns wichtig ist",
    titel: "Unsere Regeln.",
    karten: (unter14: boolean): InfoKarte[] => [
      { titel: "Zuerst ein Tipp", text: ["Der KI-Tutor schreibt keine fertigen Hausübungen."] },
      { titel: "Kein Datenverkauf", text: ["Server und Datenbank liegen in der EU. Details in der ", { text: "Datenschutzerklärung", href: "/datenschutz" }, "."] },
      unter14
        ? { titel: "Kinder geschützt", text: ["Unter 14 gibt es KI-Funktionen erst, wenn die Eltern per Mail zugestimmt haben. Mehr ", { text: "für Eltern", href: "/fuer-eltern" }, "."] }
        : { titel: "Für Eltern erklärt", text: ["Was Prepped macht und was die KI darf, steht auf der Seite ", { text: "für Eltern", href: "/fuer-eltern" }, "."] },
      { titel: "Kein Abo von selbst", text: ["Was gratis ist und was Plus kostet, steht unter ", { text: "Preise", href: "/preise" }, "."] },
    ],
  },
  mitmachen: {
    kicker: "Mitmachen",
    titel: "Sag uns, was fehlt.",
    karten: [
      { titel: "Feedback und Ideen", text: ["Was fehlt, was nervt? ", { text: "Schreib uns", href: "/kontakt" }, ". Jede Nachricht wird gelesen."] },
      { titel: "Schulen und Lehrkräfte", text: ["Prepped für eure Klassen: ", { text: "Für Schulen", href: "/fuer-schulen" }, "."] },
      { titel: "Kooperationen", text: ["Mit uns zusammenarbeiten: ", { text: "Kooperationen", href: "/kooperationen" }, "."] },
      { titel: "Presse", text: ["Logo und Kontakt für Medien: ", { text: "Presse", href: "/presse" }, "."] },
    ] as InfoKarte[],
  },
  band: {
    titel: "Probier's aus.",
    text: ["Die Demo geht auch ohne Konto."] as InfoTeil[],
    textOhneDemo: ["Gratis registrieren. Fragen vorher? Schreib uns."] as InfoTeil[],
    knopf: "Kostenlos starten",
    zweiter: "Demo ansehen",
    kontakt: "Kontakt",
  },
};

export type UeberUnsTexte = typeof de;

export const TEXTE: Sprachdatei<UeberUnsTexte> = {
  de,
  en: {
    meta: {
      titel: "About us: who builds Prepped · Prepped",
      beschreibung: "Who is behind Prepped, why it exists and what matters to us when learning with AI.",
    },
    pfad: { label: "Breadcrumb", seite: "About us" },
    titel: "About ",
    titelMark: "us.",
    unter: "Who builds Prepped, and why.",
    wer: {
      kicker: "Who",
      titel: "Built in Austria.",
      text: (name: string | null): InfoTeil[][] => [
        [
          name
            ? `Prepped has existed since 2026. It was founded and is built by ${name}, as a private individual in Austria, currently alone. There is no corporation and no publisher behind it.`
            : "Prepped has existed since 2026. It is built by a private individual in Austria, currently alone. There is no corporation and no publisher behind it.",
        ],
        ["All details about the operator are in the ", { text: "imprint", href: "/impressum" }, "."],
      ],
    },
    warum: {
      kicker: "Why",
      titel: "Learning with your own material.",
      text: [
        ["Before a class test, the material from class is what counts. There was no good way to study with it. That's why Prepped exists."],
        ["Made for students from lower secondary school to the Matura, and for teachers who share their material for it."],
      ],
    },
    wichtig: {
      kicker: "What matters to us",
      titel: "Our rules.",
      karten: (unter14: boolean): InfoKarte[] => [
        { titel: "A hint first", text: ["The AI tutor doesn't write finished homework."] },
        { titel: "No data selling", text: ["Server and database are in the EU. Details in the ", { text: "privacy policy", href: "/datenschutz" }, "."] },
        unter14
          ? { titel: "Children protected", text: ["Under 14, AI features only work once the parents have agreed by email. More ", { text: "for parents", href: "/fuer-eltern" }, "."] }
          : { titel: "Explained for parents", text: ["What Prepped does and what the AI may do is on the page ", { text: "for parents", href: "/fuer-eltern" }, "."] },
        { titel: "No automatic subscription", text: ["What's free and what Plus costs is under ", { text: "pricing", href: "/preise" }, "."] },
      ],
    },
    mitmachen: {
      kicker: "Get involved",
      titel: "Tell us what's missing.",
      karten: [
        { titel: "Feedback and ideas", text: ["What's missing, what's annoying? ", { text: "Write to us", href: "/kontakt" }, ". Every message is read."] },
        { titel: "Schools and teachers", text: ["Prepped for your classes: ", { text: "For schools", href: "/fuer-schulen" }, "."] },
        { titel: "Partnerships", text: ["Work with us: ", { text: "Partnerships", href: "/kooperationen" }, "."] },
        { titel: "Press", text: ["Logo and contact for media: ", { text: "Press", href: "/presse" }, "."] },
      ],
    },
    band: {
      titel: "Try it.",
      text: ["The demo works without an account too."],
      textOhneDemo: ["Sign up for free. Questions first? Write to us."],
      knopf: "Start for free",
      zweiter: "See the demo",
      kontakt: "Contact",
    },
  },
};
