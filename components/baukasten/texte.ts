/** Texte des Text-Editors im Baukasten (./TextEditor.tsx), siehe lib/sprache.ts */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  formel: "Formel (LaTeX)",
  formelPlatzhalter: "z. B. \\frac{a}{b}",
  formelBearbeiten: "Formel bearbeiten",
  fertig: "Fertig",
  alsMarkdown: "Als Markdown bearbeiten",
  format: (label: string) => `${label}: Format`,
  fett: "Fett (Strg+B)",
  /** Buchstabe auf dem Fett-Knopf */
  fettZeichen: "F",
  kursiv: "Kursiv (Strg+I)",
  kursivZeichen: "K",
  code: "Code",
  liste: "Liste",
  nummern: "Nummerierte Liste",
  link: "Link",
  adresse: "Adresse (https://…)",
  formelImText: "Formel im Text ($…$)",
  formelAbgesetzt: "Formel abgesetzt ($$…$$)",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    formel: "Formula (LaTeX)",
    formelPlatzhalter: "e.g. \\frac{a}{b}",
    formelBearbeiten: "Edit formula",
    fertig: "Done",
    alsMarkdown: "Edit as Markdown",
    format: (label) => `${label}: formatting`,
    fett: "Bold (Ctrl+B)",
    fettZeichen: "B",
    kursiv: "Italic (Ctrl+I)",
    kursivZeichen: "I",
    code: "Code",
    liste: "List",
    nummern: "Numbered list",
    link: "Link",
    adresse: "Address (https://…)",
    formelImText: "Inline formula ($…$)",
    formelAbgesetzt: "Display formula ($$…$$)",
  },
};
