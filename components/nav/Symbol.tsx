/**
 * Einheitliche Strich-Symbole für die Navigation (Leiste unten, Blätter am Handy, Aufklapp-Menüs).
 * Gleiche Strichstärke wie Suche, Glocke und Konto oben – statt bunter Emojis, die auf jedem Gerät anders aussehen.
 */
export type SymbolName =
  | "start"
  | "tutor"
  | "faecher"
  | "abgaben"
  | "pruefungen"
  | "kurse"
  | "stoff"
  | "postfach"
  | "mehr"
  | "termine"
  | "material"
  | "einreichungen"
  | "wuensche"
  | "einladungen"
  | "stern"
  | "ueben"
  | "frage"
  | "hochladen"
  | "uebersicht"
  | "klassen"
  | "personen"
  | "einstellungen"
  | "konto"
  | "plus"
  | "schliessen";

const PFADE: Record<SymbolName, React.ReactNode> = {
  start: (
    <>
      <path d="M3.5 10.5 12 3.5l8.5 7" />
      <path d="M5.5 9v10.5a1 1 0 0 0 1 1H10v-6h4v6h3.5a1 1 0 0 0 1-1V9" />
    </>
  ),
  tutor: <path d="M20.5 11.5a8 8 0 0 1-11.7 7.1L4 20l1.3-4.4A8 8 0 1 1 20.5 11.5z" />,
  faecher: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
      <path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5" />
    </>
  ),
  abgaben: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
      <path d="M8 12.3l2.8 2.8L16.2 9.6" />
    </>
  ),
  pruefungen: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  kurse: (
    <>
      <path d="M2.5 9.5L12 5l9.5 4.5L12 14z" />
      <path d="M6.5 11.5v4.3c0 1.6 2.5 3 5.5 3s5.5-1.4 5.5-3v-4.3M21.5 9.5v5" />
    </>
  ),
  stoff: (
    <>
      <path d="M12 3.5l8.5 4.5-8.5 4.5L3.5 8z" />
      <path d="M3.5 12.2l8.5 4.5 8.5-4.5M3.5 16.2l8.5 4.5 8.5-4.5" />
    </>
  ),
  postfach: (
    <>
      <path d="M3.5 13.5L6.2 5h11.6l2.7 8.5V18a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18z" />
      <path d="M3.5 13.5h4.8l1.4 2.5h4.6l1.4-2.5h4.8" />
    </>
  ),
  mehr: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="2" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="2" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="2" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="2" />
    </>
  ),
  termine: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  material: <path d="M19.5 11.2l-7.7 7.7a5 5 0 0 1-7.1-7.1l8.3-8.3a3.3 3.3 0 0 1 4.7 4.7l-8.2 8.2a1.7 1.7 0 0 1-2.4-2.4l7.4-7.4" />,
  einreichungen: (
    <>
      <path d="M12 3.5v10.5M7.8 9.8L12 14l4.2-4.2" />
      <path d="M4 14.5V18a2.5 2.5 0 0 0 2.5 2.5h11A2.5 2.5 0 0 0 20 18v-3.5" />
    </>
  ),
  wuensche: (
    <>
      <path d="M9.2 17.5h5.6M10.2 20.5h3.6" />
      <path d="M12 3.5a6 6 0 0 0-3.6 10.8c.6.5 1 1.3 1 2.2v1h5.2v-1c0-.9.4-1.7 1-2.2A6 6 0 0 0 12 3.5z" />
    </>
  ),
  einladungen: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="3" />
      <path d="M4.5 7.5l7.5 5.5 7.5-5.5" />
    </>
  ),
  stern: <path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.6L12 16.7l-5.1 2.7 1-5.6-4.1-4 5.7-.8z" />,
  // Glühbirne mit Funken: eigene Übungen
  ueben: (
    <>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z" />
    </>
  ),
  frage: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M9.6 9.6a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .9-1 1.6v.4M12 17h.01" />
    </>
  ),
  hochladen: (
    <>
      <path d="M12 20.5V10M7.8 14.2L12 10l4.2 4.2" />
      <path d="M4 9.5V6a2.5 2.5 0 0 1 2.5-2.5h11A2.5 2.5 0 0 1 20 6v3.5" />
    </>
  ),
  uebersicht: (
    <>
      <rect x="3.5" y="3.5" width="7.5" height="9" rx="2" />
      <rect x="13" y="3.5" width="7.5" height="5" rx="2" />
      <rect x="13" y="11" width="7.5" height="9.5" rx="2" />
      <rect x="3.5" y="15" width="7.5" height="5.5" rx="2" />
    </>
  ),
  klassen: (
    <>
      <rect x="3.5" y="4" width="17" height="12" rx="2.5" />
      <path d="M8 20.5l4-4.5 4 4.5" />
    </>
  ),
  personen: (
    <>
      <circle cx="9" cy="8.5" r="3.5" />
      <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M15.5 5a3.3 3.3 0 0 1 0 6.6M18 14.4c2 .7 3.5 2.7 3.5 5.6" />
    </>
  ),
  einstellungen: (
    <>
      <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
      <circle cx="15" cy="7" r="2.2" />
      <circle cx="9" cy="17" r="2.2" />
    </>
  ),
  konto: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  schliessen: <path d="M6 6l12 12M18 6L6 18" />,
};

export default function NavSymbol({ name, groesse = 22 }: { name: SymbolName; groesse?: number }) {
  return (
    <svg
      className="nav-symbol"
      width={groesse}
      height={groesse}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {PFADE[name]}
    </svg>
  );
}
