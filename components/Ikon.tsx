/**
 * Strich-Icons (Etappe 6, Styleguide V1): eigene SVG-Pfade im 24er-Raster, eine Strichstärke, Farbe = Textfarbe.
 * Statt Emojis, die auf jedem Gerät anders aussehen. Keine Bibliothek – ein neues Icon ist ein Eintrag in PFADE.
 *   <Ikon name="ziel" />              dekorativ (aria-hidden)
 *   <Ikon name="suche" titel="Suche" /> mit Namen für Screenreader
 * components/nav/Symbol.tsx (Navigation) benutzt dieselben Pfade.
 */
export type IkonName =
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
  | "schliessen"
  | "ziel"
  | "stift"
  | "matura"
  | "formel"
  | "glocke"
  | "suche"
  | "mond"
  | "sonne"
  | "karten"
  | "mikrofon"
  | "funken"
  | "pfeil"
  | "zurueck"
  | "runter"
  | "haken"
  | "warnung"
  | "server"
  | "ki"
  | "bild"
  | "schule"
  | "schloss"
  | "sanduhr"
  | "uhr"
  | "kaefer"
  | "herz"
  | "play"
  | "liste"
  | "weiter"
  | "kalender"
  | "datei"
  | "kamera"
  | "punkte"
  | "kopfhoerer"
  | "lautsprecher"
  | "flagge"
  | "licht"
  | "tafel"
  | "pause";

export const PFADE: Record<IkonName, React.ReactNode> = {
  weiter: <path d="M9.5 6l6 6-6 6" />,
  kopfhoerer: (
    <>
      <path d="M4 15.5V12a8 8 0 0 1 16 0v3.5" />
      <rect x="3.5" y="14" width="4.5" height="6.5" rx="1.8" />
      <rect x="16" y="14" width="4.5" height="6.5" rx="1.8" />
    </>
  ),
  lautsprecher: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    </>
  ),
  schloss: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" />
    </>
  ),
  flagge: <path d="M5.5 21V4.5M5.5 4.5h11l-2.2 4 2.2 4h-11" />,
  licht: (
    <>
      <path d="M9 17.5h6M10 20.5h4" />
      <path d="M12 3.5a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V17h5.2v-.7c0-.8.4-1.5 1-2A6 6 0 0 0 12 3.5z" />
    </>
  ),
  punkte: (
    <>
      <circle cx="5.5" cy="12" r="1.2" />
      <circle cx="12" cy="12" r="1.2" />
      <circle cx="18.5" cy="12" r="1.2" />
    </>
  ),
  kalender: (
    <>
      <rect x="4" y="5.5" width="16" height="14.5" rx="2.5" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  datei: (
    <>
      <path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8z" />
      <path d="M14 3.5V8h4.5M9 13h6M9 16.5h4" />
    </>
  ),
  kamera: (
    <>
      <path d="M4 8.5a2 2 0 0 1 2-2h2l1.5-2h5L16 6.5h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  uhr: (
    <>
      <circle cx="12" cy="13" r="7.5" />
      <path d="M12 9.5V13l2.5 1.5M10 3h4" />
    </>
  ),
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
  // Etappe 6: weitere Strich-Icons aus dem Styleguide (statt Emojis)
  ziel: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="0.8" />
    </>
  ),
  stift: (
    <>
      <path d="M15.5 4.5l4 4L8.5 19.5 4 20.5l1-4.5z" />
      <path d="M13.5 6.5l4 4" />
    </>
  ),
  matura: (
    <>
      <path d="M2.5 9.5L12 5l9.5 4.5L12 14z" />
      <path d="M6.5 11.5v4.3c0 1.6 2.5 3 5.5 3s5.5-1.4 5.5-3v-4.3" />
    </>
  ),
  formel: <path d="M17.5 5H6.5l6 7-6 7h11" />,
  glocke: (
    <>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </>
  ),
  suche: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M20 20l-4.2-4.2" />
    </>
  ),
  mond: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
  sonne: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" />
    </>
  ),
  karten: (
    <>
      <rect x="3.5" y="6.5" width="13" height="14" rx="2.5" />
      <path d="M8 3.5h10a2.5 2.5 0 0 1 2.5 2.5v11" />
    </>
  ),
  mikrofon: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3.5" />
    </>
  ),
  funken: <path d="M12 3.5l1.8 5.2 5.2 1.8-5.2 1.8L12 17.5l-1.8-5.2L5 10.5l5.2-1.8zM18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />,
  pfeil: <path d="M5 12h14M13 6l6 6-6 6" />,
  zurueck: <path d="M19 12H5M11 6l-6 6 6 6" />,
  runter: <path d="M6 9l6 6 6-6" />,
  haken: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  warnung: (
    <>
      <path d="M10.3 4.2L2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z" />
      <path d="M12 9.5v4.5M12 17.2h.01" />
    </>
  ),
  server: (
    <>
      <rect x="3.5" y="4" width="17" height="7" rx="2" />
      <rect x="3.5" y="13" width="17" height="7" rx="2" />
      <path d="M7.5 7.5h.01M7.5 16.5h.01" />
    </>
  ),
  ki: (
    <>
      <rect x="5" y="7" width="14" height="12" rx="3" />
      <path d="M12 3.5V7M9.5 12.5v1.5M14.5 12.5v1.5M2.5 12v3M21.5 12v3" />
    </>
  ),
  bild: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
      <circle cx="9" cy="10" r="1.8" />
      <path d="M20.5 15.5l-4.5-4.5-8.5 8.5" />
    </>
  ),
  schule: (
    <>
      <path d="M3 20.5h18M5 20.5V10l7-5.5 7 5.5v10.5" />
      <path d="M10 20.5v-5h4v5" />
    </>
  ),
  // Etappe 6.3 (Mitgliedschaft, Feedback): Schloss, Sanduhr, Uhr, Käfer (Fehler), Herz (Lob), Abspielen, Liste
  sanduhr: <path d="M6.5 3.5h11M6.5 20.5h11M7.5 3.5c0 4.5 4.5 5.5 4.5 8.5s-4.5 4-4.5 8.5M16.5 3.5c0 4.5-4.5 5.5-4.5 8.5s4.5 4 4.5 8.5" />,
  kaefer: (
    <>
      <rect x="7" y="8" width="10" height="13" rx="5" />
      <path d="M12 12v9M9 5.5 10.5 8M15 5.5 13.5 8M3.5 13H7M17 13h3.5M4.5 8.5 7 10M19.5 8.5 17 10M4.5 18.5 7 17M19.5 18.5 17 17" />
    </>
  ),
  herz: <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" />,
  play: <path d="M8 5.5v13l10.5-6.5z" />,
  pause: <path d="M8.5 5.5v13M15.5 5.5v13" />,
  // Tafel-Modus (components/seite/Tafel.tsx): Tafel mit Kreidestrich, zwei Beine
  tafel: (
    <>
      <rect x="3" y="4" width="18" height="12.5" rx="1.8" />
      <path d="M7 9.5c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0M7.5 20.5l1.5-4M16.5 20.5l-1.5-4" />
    </>
  ),
  liste: (
    <>
      <rect x="3.5" y="4" width="6" height="6" rx="1.5" />
      <rect x="3.5" y="14" width="6" height="6" rx="1.5" />
      <path d="M13 7h7.5M13 17h7.5" />
    </>
  ),
};

export default function Ikon({ name, groesse = 20, titel, className, strich = 1.8 }: { name: IkonName; groesse?: number; titel?: string; className?: string; strich?: number }) {
  return (
    <svg
      className={className ? `ikon ${className}` : "ikon"}
      width={groesse}
      height={groesse}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strich}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={titel ? "img" : undefined}
      aria-label={titel}
      aria-hidden={titel ? undefined : true}
    >
      {PFADE[name]}
    </svg>
  );
}
