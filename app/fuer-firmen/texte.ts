/**
 * Sprachdatei (lib/sprache.ts) für /fuer-firmen „Zusammenarbeit & Sponsoring“ (Englisch: /en/partners).
 * Bewusst ohne Preise, Logos, Partner oder Zahlen: nur Wege, wie man zusammenarbeiten kann, und „sprecht uns an“.
 */
import type { Sprachdatei } from "@/lib/sprache";
import type { InfoKarte, InfoTeil } from "@/components/oeffentlich/info/Teile";

const de = {
  meta: {
    titel: "Zusammenarbeit & Sponsoring · Prepped",
    beschreibung: "Eine Schule mit Prepped unterstützen, Fachwissen beitragen oder zusammenarbeiten: So geht es, und das gibt es bei uns nicht.",
  },
  pfad: { label: "Pfad", seite: "Zusammenarbeit" },
  titel: "Zusammenarbeit & ",
  titelMark: "Sponsoring.",
  unter: "Ihr wollt Schüler:innen beim Lernen unterstützen? Sprecht uns an.",
  wege: {
    kicker: "Wege",
    titel: "So kann es aussehen.",
    lead: "Jede Zusammenarbeit ist anders. Das sind Beispiele, keine fertigen Pakete.",
    karten: [
      {
        titel: "Eine Schule unterstützen",
        text: ["Ihr übernehmt den ", { text: "Schul-Plan", href: "/fuer-schulen#plaene" }, " für eine Schule: Plus für alle bestätigten Schulmitglieder, mit eigenem KI-Budget der Schule."],
      },
      {
        titel: "Fachwissen beitragen",
        text: ["Ihr kennt euch in einem Fach oder Beruf aus? Wir reden gern darüber, wie euer Wissen Schüler:innen beim Lernen hilft, zum Beispiel im ", { text: "Ratgeber", href: "/ratgeber" }, "."],
      },
      {
        titel: "Eigene Idee",
        text: ["Ihr habt etwas anderes im Kopf, eine Aktion, ein Projekt mit Schulen? Erzählt es uns."],
      },
      {
        titel: "Presse und Medien",
        text: ["Kurzbeschreibung, Logo und Kontakt stehen auf der Seite ", { text: "Presse", href: "/presse" }, "."],
      },
    ] as InfoKarte[],
  },
  regeln: {
    kicker: "Klare Grenzen",
    titel: "Was es bei uns nicht gibt.",
    text: [
      "Keine Werbung in der App und keine Weitergabe von Daten der Schüler:innen, auch nicht an Sponsoren. Wie eine Unterstützung sichtbar wird, besprechen wir gemeinsam, und die Schule muss einverstanden sein. Mehr dazu in der ",
      { text: "Datenschutzerklärung", href: "/datenschutz" },
      ".",
    ] as InfoTeil[],
  },
  ablauf: {
    kicker: "Ablauf",
    titel: "In drei Schritten.",
    schritte: [
      { titel: "Schreibt uns", text: "Über das Kontaktformular mit dem Thema „Firmen & Sponsoring“ oder per Mail. Ein paar Sätze reichen." },
      { titel: "Wir reden darüber", text: "Wir melden uns und klären, was ihr vorhabt und was zu Prepped passt." },
      { titel: "Gemeinsam festlegen", text: "Erst wenn beide Seiten einverstanden sind, geht es los." },
    ],
  },
  band: {
    titel: "Sprecht uns an.",
    text: (mail: string): InfoTeil[] => ["Am einfachsten über das Kontaktformular, oder direkt an ", { text: mail, href: `mailto:${mail}` }, "."],
    knopf: "Anfrage schicken",
    zweiter: "Per Mail",
  },
};

export type FuerFirmenTexte = typeof de;

export const TEXTE: Sprachdatei<FuerFirmenTexte> = {
  de,
  en: {
    meta: {
      titel: "Partnerships & sponsoring · Prepped",
      beschreibung: "Support a school with Prepped, contribute expertise or work with us: how it works, and what we don't do.",
    },
    pfad: { label: "Breadcrumb", seite: "Partners" },
    titel: "Partnerships & ",
    titelMark: "sponsoring.",
    unter: "Want to help students learn? Talk to us.",
    wege: {
      kicker: "Ways",
      titel: "What it can look like.",
      lead: "Every partnership is different. These are examples, not ready-made packages.",
      karten: [
        {
          titel: "Support a school",
          text: ["You cover the ", { text: "school plan", href: "/fuer-schulen#plaene" }, " for one school: Plus for all confirmed school members, with the school's own AI budget."],
        },
        {
          titel: "Contribute expertise",
          text: ["You know a subject or a profession well? We're happy to talk about how your knowledge can help students learn, for example in the ", { text: "guides", href: "/ratgeber" }, "."],
        },
        {
          titel: "Your own idea",
          text: ["You have something else in mind, a campaign or a project with schools? Tell us about it."],
        },
        {
          titel: "Press and media",
          text: ["Short description, logo and contact are on the ", { text: "press", href: "/presse" }, " page (in German)."],
        },
      ],
    },
    regeln: {
      kicker: "Clear limits",
      titel: "What we don't do.",
      text: [
        "No ads in the app and no sharing of students' data, not with sponsors either. How support becomes visible is something we agree on together, and the school has to agree. More in the ",
        { text: "privacy policy", href: "/datenschutz" },
        ".",
      ],
    },
    ablauf: {
      kicker: "How it works",
      titel: "In three steps.",
      schritte: [
        { titel: "Write to us", text: "Use the contact form with the topic “Companies & sponsoring”, or send an email. A few sentences are enough." },
        { titel: "We talk", text: "We get back to you and work out what you have in mind and what fits Prepped." },
        { titel: "Agree together", text: "Things only start once both sides agree." },
      ],
    },
    band: {
      titel: "Talk to us.",
      text: (mail) => ["The easiest way is the contact form, or write directly to ", { text: mail, href: `mailto:${mail}` }, "."],
      knopf: "Send a request",
      zweiter: "By email",
    },
  },
};
