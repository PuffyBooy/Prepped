/**
 * Sprachdatei (lib/sprache.ts) für /ueber-uns (Englisch: /en/about). Nur belegte Aussagen: Betreiber aus dem Impressum
 * (lib/rechtliches.ts), Daten wie in lib/faq.ts, „keine Werbung“ wie dort. Geschichte (seit 2026, allein, warum) von Alex am 15.12.2026.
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
  unter: "Wer Prepped baut und was uns dabei wichtig ist.",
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
    titel: "Lernen mit dem Stoff, der wirklich drankommt.",
    text: [
      ["Prepped ist entstanden, weil es keine gute Möglichkeit gab, wirklich mit dem eigenen Stoff aus dem Unterricht zu lernen. Vor einer Schularbeit zählt genau dieser Stoff, nicht irgendein Lehrbuch. Prepped macht aus diesem Stoff Lernseiten, Lernkarten und Übungen, mit einer Checkliste, damit man sieht, wie bereit man ist."],
      ["Gedacht für Schüler:innen von der Unterstufe bis zur Matura und für Lehrkräfte, die ihren Stoff dafür freigeben."],
    ] as InfoTeil[][],
  },
  wichtig: {
    kicker: "Was uns wichtig ist",
    titel: "Unsere Regeln.",
    karten: (unter14: boolean): InfoKarte[] => [
      { titel: "Tipps statt Lösungen", text: ["Der KI-Tutor schreibt keine fertigen Hausübungen. Er hilft dir drauf, damit du es selbst kannst."] },
      { titel: "Keine Werbung", text: ["Kein Verkauf von Daten. Server und Datenbank liegen in der EU. Details in der ", { text: "Datenschutzerklärung", href: "/datenschutz" }, "."] },
      unter14
        ? { titel: "Kinder geschützt", text: ["Unter 14 gibt es KI-Funktionen erst, wenn die Eltern per Mail zugestimmt haben. Mehr ", { text: "für Eltern", href: "/fuer-eltern" }, "."] }
        : { titel: "Für Eltern erklärt", text: ["Was Prepped macht und was die KI darf, steht auf der Seite ", { text: "für Eltern", href: "/fuer-eltern" }, "."] },
      { titel: "Ehrlich bei den Kosten", text: ["Gratis heißt gratis. Ein Abo startet nie von selbst. Alles auf der Seite ", { text: "Preise", href: "/preise" }, "."] },
    ],
  },
  mitmachen: {
    kicker: "Mitmachen",
    titel: "Sag uns, was fehlt.",
    karten: [
      { titel: "Feedback und Ideen", text: ["Was fehlt, was nervt, was gut ist: ", { text: "Schreib uns", href: "/kontakt" }, ". Jede Nachricht wird gelesen."] },
      { titel: "Schulen und Lehrkräfte", text: ["Prepped für eure Klassen oder die ganze Schule: ", { text: "Für Schulen", href: "/fuer-schulen" }, "."] },
      { titel: "Firmen und Sponsoring", text: ["Eine Schule unterstützen oder zusammenarbeiten: ", { text: "Zusammenarbeit", href: "/fuer-firmen" }, "."] },
      { titel: "Presse", text: ["Kurzbeschreibung, Logo und Kontakt für Medien: ", { text: "Presse", href: "/presse" }, "."] },
    ] as InfoKarte[],
  },
  band: {
    titel: "Probier's aus.",
    text: ["Gratis registrieren, oder zuerst ohne Konto in die Demo schauen."] as InfoTeil[],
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
    unter: "Who builds Prepped and what matters to us.",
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
      titel: "Learning with the material that is actually tested.",
      text: [
        ["Prepped started because there was no good way to actually study with your own material from class. Before a class test, that material is what counts, not some textbook. Prepped turns that material into study pages, flashcards and exercises, with a checklist so you can see how ready you are."],
        ["Made for students from lower secondary school to the Matura, and for teachers who share their material for it."],
      ],
    },
    wichtig: {
      kicker: "What matters to us",
      titel: "Our rules.",
      karten: (unter14: boolean): InfoKarte[] => [
        { titel: "Hints, not answers", text: ["The AI tutor doesn't write finished homework. It helps you get there so you can do it yourself."] },
        { titel: "No ads", text: ["No selling of data. Server and database are in the EU. Details in the ", { text: "privacy policy", href: "/datenschutz" }, "."] },
        unter14
          ? { titel: "Children protected", text: ["Under 14, AI features only work once the parents have agreed by email. More ", { text: "for parents", href: "/fuer-eltern" }, "."] }
          : { titel: "Explained for parents", text: ["What Prepped does and what the AI may do is on the page ", { text: "for parents", href: "/fuer-eltern" }, "."] },
        { titel: "Honest about costs", text: ["Free means free. A subscription never starts by itself. Everything on the ", { text: "pricing", href: "/preise" }, " page."] },
      ],
    },
    mitmachen: {
      kicker: "Get involved",
      titel: "Tell us what's missing.",
      karten: [
        { titel: "Feedback and ideas", text: ["What's missing, what's annoying, what's good: ", { text: "write to us", href: "/kontakt" }, ". Every message is read."] },
        { titel: "Schools and teachers", text: ["Prepped for your classes or the whole school: ", { text: "For schools", href: "/fuer-schulen" }, "."] },
        { titel: "Companies and sponsoring", text: ["Support a school or work with us: ", { text: "Partners", href: "/fuer-firmen" }, "."] },
        { titel: "Press", text: ["Short description, logo and contact for media: ", { text: "Press", href: "/presse" }, "."] },
      ],
    },
    band: {
      titel: "Try it.",
      text: ["Sign up for free, or look at the demo first without an account."],
      textOhneDemo: ["Sign up for free. Questions first? Write to us."],
      knopf: "Start for free",
      zweiter: "See the demo",
      kontakt: "Contact",
    },
  },
};
