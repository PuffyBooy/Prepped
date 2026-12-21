/**
 * Sprachdatei (lib/sprache.ts) für /kooperationen (Englisch: /en/partners). Früher /fuer-firmen „Zusammenarbeit &
 * Sponsoring“, umbenannt laut docs/copy-audit/14-endentscheidung-chefredakteur.md (3.10). Bewusst ohne Preise, Logos,
 * Partner oder Zahlen: drei Wege als Kurzzeile mit „Mehr dazu“, eine Datenzusage, ein Knopf zum Kontaktformular.
 */
import type { Sprachdatei } from "@/lib/sprache";
import type { InfoKarteMehr, InfoTeil } from "@/components/oeffentlich/info/Teile";

const de = {
  meta: {
    titel: "Kooperationen · Prepped",
    beschreibung: "Mit Prepped etwas für Schüler:innen machen: Inhalte beisteuern, eine Schule unterstützen oder eine eigene Idee umsetzen.",
  },
  pfad: { label: "Pfad", seite: "Kooperationen" },
  titel: "",
  titelMark: "Kooperationen",
  unter: "Für alle, die mit Prepped etwas für Schüler:innen machen wollen.",
  wege: {
    kicker: "Wege",
    titel: "Drei Möglichkeiten",
    karten: [
      {
        titel: "Inhalte",
        kurz: "Euer Fachwissen für Schüler:innen.",
        mehr: ["Ihr kennt ein Fach oder einen Beruf gut? Wir überlegen mit euch, wie das beim Lernen hilft, zum Beispiel als Beitrag im ", { text: "Ratgeber", href: "/ratgeber" }, "."],
      },
      {
        titel: "Aktionen für Schulen",
        kurz: "Eine Schule mit Prepped unterstützen.",
        mehr: ["Ihr übernehmt den ", { text: "Schul-Plan", href: "/fuer-schulen#plaene" }, " einer Schule: Plus für alle bestätigten Schulmitglieder, mit eigenem KI-Budget der Schule. Auch Projekte mit Schulen sind möglich."],
      },
      {
        titel: "Eigene Idee",
        kurz: "Ihr habt etwas anderes im Kopf.",
        mehr: ["Eine Aktion, ein Wettbewerb, ein gemeinsames Projekt? Erzählt es uns in ein paar Sätzen."],
      },
    ] as InfoKarteMehr[],
  },
  daten: {
    kicker: "Daten",
    titel: "Keine Schülerdaten für Partner.",
    text: [
      "Kooperationspartner bekommen keine Daten von Schüler:innen. Wie eine Unterstützung sichtbar wird, klären wir gemeinsam, und die Schule muss zustimmen. ",
      { text: "Mehr im Datenschutz", href: "/datenschutz" },
      ".",
    ] as InfoTeil[],
  },
  band: {
    titel: "Schreibt uns.",
    text: (mail: string): InfoTeil[] => ["Ein paar Sätze reichen. Oder direkt an ", { text: mail, href: `mailto:${mail}` }, "."],
    knopf: "Kooperation anfragen",
    zweiter: "Per Mail",
  },
  mehrDazu: "Mehr dazu",
};

export type KooperationenTexte = typeof de;

export const TEXTE: Sprachdatei<KooperationenTexte> = {
  de,
  en: {
    meta: {
      titel: "Partnerships · Prepped",
      beschreibung: "Do something for students with Prepped: contribute content, support a school or bring your own idea.",
    },
    pfad: { label: "Breadcrumb", seite: "Partnerships" },
    titel: "",
    titelMark: "Partnerships",
    unter: "For anyone who wants to do something for students with Prepped.",
    wege: {
      kicker: "Ways",
      titel: "Three options",
      karten: [
        {
          titel: "Content",
          kurz: "Your expertise for students.",
          mehr: ["You know a subject or a profession well? We'll work out with you how it helps students learn, for example as a piece in the ", { text: "guides", href: "/ratgeber" }, "."],
        },
        {
          titel: "Activities for schools",
          kurz: "Support a school with Prepped.",
          mehr: ["You cover the ", { text: "school plan", href: "/fuer-schulen#plaene" }, " for one school: Plus for all confirmed school members, with the school's own AI budget. Projects with schools are possible too."],
        },
        {
          titel: "Your own idea",
          kurz: "You have something else in mind.",
          mehr: ["A campaign, a competition, a joint project? Tell us in a few sentences."],
        },
      ],
    },
    daten: {
      kicker: "Data",
      titel: "No student data for partners.",
      text: [
        "Partners get no data about students. How support becomes visible is something we agree on together, and the school has to agree. ",
        { text: "More in the privacy policy", href: "/datenschutz" },
        ".",
      ],
    },
    band: {
      titel: "Write to us.",
      text: (mail) => ["A few sentences are enough. Or write directly to ", { text: mail, href: `mailto:${mail}` }, "."],
      knopf: "Ask about a partnership",
      zweiter: "By email",
    },
    mehrDazu: "More",
  },
};
