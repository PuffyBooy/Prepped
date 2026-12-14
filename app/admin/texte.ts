import { SPRACHEN, type Sprachdatei, type Sprache } from "@/lib/sprache";
import { datumKurz, datumMitZeit, ZEITZONE } from "@/lib/zeit";

/**
 * Gemeinsame Texte des Admin-Bereichs (Etappe 3 der Mehrsprachigkeit): Navigation (Namen aus lib/admin-menue.ts),
 * Kopf, Rahmen und oft gebrauchte Wörter. Andere Admin-Seiten dürfen von hier lesen.
 * Die Namen in lib/admin-menue.ts bleiben Deutsch (sie sind auch Schlüssel): angezeigt wird navName(name, sprache).
 */

/** Wie datumKurz (lib/zeit.ts), aber in der Sprache der Seite: Deutsch genau wie bisher */
export function datumKurzIn(wert: Date | string | null | undefined, sprache: Sprache): string {
  if (sprache === "de" || !wert) return datumKurz(wert);
  const d = typeof wert === "string" ? new Date(wert) : wert;
  if (Number.isNaN(d.getTime())) return "–";
  return d.toLocaleDateString(SPRACHEN[sprache].intl, { timeZone: ZEITZONE, day: "numeric", month: "short", year: "numeric" });
}

/** Wie datumMitZeit (lib/zeit.ts), aber in der Sprache der Seite: Deutsch genau wie bisher */
export function datumMitZeitIn(wert: Date | string | null | undefined, sprache: Sprache): string {
  if (sprache === "de") return datumMitZeit(wert);
  if (!wert) return "never";
  const d = typeof wert === "string" ? new Date(wert) : wert;
  return d.toLocaleString(SPRACHEN[sprache].intl, { timeZone: ZEITZONE, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** Namen der Bereiche, Seiten und Gruppen im Admin-Menü: deutscher Name → Englisch */
const NAV_EN: Record<string, string> = {
  // Bereiche
  Übersicht: "Overview",
  Schulen: "Schools",
  Personen: "People",
  Klassen: "Classes",
  Pläne: "Plans",
  Postfach: "Inbox",
  KI: "AI",
  Inhalte: "Content",
  Medien: "Media",
  Server: "Server",
  System: "System",
  // Seiten
  "Alle Schulen": "All schools",
  Kurse: "Courses",
  Prüfungen: "Exams",
  Anfragen: "Requests",
  "Alle Personen": "All people",
  "Namen prüfen": "Check names",
  "Einladungen & Codes": "Invites & codes",
  Einladungslinks: "Invite links",
  "Einladungs-Programm": "Invite programme",
  "Tester & Schalter": "Testers & switches",
  Alles: "Everything",
  Vorschläge: "Suggestions",
  Mitschriften: "Notes",
  Wünsche: "Wishes",
  Feedback: "Feedback",
  Umfragen: "Surveys",
  Meldungen: "Reports",
  "Alle Fächer": "All subjects",
  "Alle Themen": "All topics",
  "Stoff hochladen": "Upload material",
  Medienablage: "Media library",
  Einstellungen: "Settings",
  "Zustand & Backup": "Status & backup",
  Hintergrund: "Background jobs",
  Updates: "Updates",
  Überwachung: "Monitoring",
  "E-Mail": "Email",
  Sicherheit: "Security",
  "Impressum & Datenschutz": "Imprint & privacy",
  Nutzung: "Usage",
  Protokoll: "Log",
  // Gruppen der Seitenleiste
  Betrieb: "Operations",
  Menschen: "People",
  Angebot: "Offering",
  Technik: "Technical",
  // Kopf
  Suche: "Search",
};

/** Name aus dem Admin-Menü (lib/admin-menue.ts) in der Sprache der Seite; Unbekanntes bleibt wie es ist */
export function navName(name: string, sprache: Sprache): string {
  return sprache === "de" ? name : (NAV_EN[name] ?? name);
}

/** Teile der Zeile unter einem Suchtreffer (lib/admin-suche.ts, mit „ · “ getrennt) auf Englisch */
const SUCH_TEIL_EN: Record<string, string> = {
  "Schüler:in": "Student",
  Lehrkraft: "Teacher",
  Admin: "Admin",
  gesperrt: "blocked",
  Gruppe: "Group",
  Klasse: "Class",
  Kurs: "Course",
  Fach: "Subject",
  Thema: "Topic",
  Protokoll: "Log",
  Ansehen: "View",
  "Fach im Admin": "Subject in admin",
};
const SUCH_MUSTER_EN: [RegExp, string][] = [
  [/^(\d+)\. Stufe$/, "Year $1"],
  [/^1 Mitglied$/, "1 member"],
  [/^(\d+) Mitglieder$/, "$1 members"],
  [/^1 Themen$/, "1 topic"],
  [/^(\d+) Themen$/, "$1 topics"],
  [/^Admin → (.+)$/, "Admin → $1"],
];

/** Gruppen der Admin-Suche (lib/admin-suche.ts, nach id) */
const SUCH_GRUPPE_EN: Record<string, string> = {
  personen: "People",
  schulen: "Schools",
  klassen: "Classes & groups",
  kurse: "Courses",
  themen: "Subjects & topics",
  seiten: "Admin pages",
};

/** Name einer Gruppe der Admin-Suche */
export function suchGruppe(g: { id: string; name: string }, sprache: Sprache): string {
  return sprache === "de" ? g.name : (SUCH_GRUPPE_EN[g.id] ?? g.name);
}

/** Titel eines Suchtreffers: nur Admin-Seiten werden übersetzt, sonst sind es Namen */
export function suchTitel(titel: string, sprache: Sprache, gruppe: string): string {
  return sprache === "de" || gruppe !== "seiten" ? titel : (NAV_EN[titel] ?? titel);
}

/** Feste Wörter eines Suchtreffers (Unterzeile, Knöpfe, Titel von Admin-Seiten) übersetzen; Namen bleiben */
export function suchText(text: string, sprache: Sprache): string {
  if (sprache === "de") return text;
  return text
    .split(" · ")
    .map((teil) => {
      if (SUCH_TEIL_EN[teil]) return SUCH_TEIL_EN[teil];
      for (const [m, ersatz] of SUCH_MUSTER_EN)
        if (m.test(teil)) return teil.replace(m, ersatz).replace(/^Admin → (.+)$/, (_, b: string) => `Admin → ${NAV_EN[b] ?? b}`);
      return teil;
    })
    .join(" · ");
}

/** Namen aus lib/ (fehlende Impressum-Angaben, Server-Kacheln), die in Listen auf der Übersicht stehen */
const BEGRIFF_EN: Record<string, string> = {
  Name: "Name",
  Adresse: "Address",
  "E-Mail": "Email",
  Hosting: "Hosting",
  "ZVR-Zahl": "ZVR number",
  "vertretungsbefugte Person": "authorised representative",
  Unternehmensgegenstand: "business purpose",
  Schulerhalter: "school operator",
  Schulleitung: "head teacher",
  Datenbank: "Database",
  KI: "AI",
  "Takt (Erinnerungen)": "Clock (reminders)",
  Speicherplatz: "Disk space",
  "Server-Pflege": "Server maintenance",
  Backup: "Backup",
};

/** Begriff aus lib/ (siehe BEGRIFF_EN) in der Sprache der Seite */
export function begriff(text: string, sprache: Sprache): string {
  return sprache === "de" ? text : (BEGRIFF_EN[text] ?? text);
}

const de = {
  // Rahmen (layout.tsx)
  metaTitel: "Admin",
  workerStill: (text: string) => `Hintergrund-Arbeit steht: ${text} Transkripte, PDFs, KI-Seitenbau und der Zeitplan bleiben liegen.`,
  zumHintergrund: "Zum Hintergrund",
  zweiFaktorFehlt: "Du hast noch keine Zwei-Faktor-Anmeldung. Große Aktionen (Personen löschen, Rollen ändern, Schalter umstellen, Exporte, Server …) sind gesperrt, bis du eine Authenticator-App oder einen Passkey einrichtest.",
  zweiFaktorEinrichten: "Jetzt einrichten",
  // Navigation und Kopf (AdminNavigation.tsx)
  menue: "Admin-Menü",
  admin: "Admin",
  kiAn: "KI ist an",
  kiAus: "KI ist aus",
  mailAn: "E-Mail ist an",
  mailAus: "nicht eingerichtet",
  tabsLabel: (bereich: string) => `${bereich}: Bereiche`,
  // häufige Wörter
  wort: {
    speichern: "Speichern",
    abbrechen: "Abbrechen",
    loeschen: "Löschen",
    bearbeiten: "Bearbeiten",
    ansehen: "Ansehen",
    zurueck: "Zurück",
    suchen: "Suchen",
    filtern: "Filtern",
    alle: "Alle",
    keine: "Keine",
    ja: "Ja",
    nein: "Nein",
    neu: "neu",
    name: "Name",
    rolle: "Rolle",
    schule: "Schule",
    klasse: "Klasse",
    stufe: "Stufe",
    erstellt: "Erstellt",
    aktionen: "Aktionen",
    gespeichert: "Gespeichert",
    wirdGespeichert: "Speichert …",
  },
  // Suchfeld oben (AdminSuche.tsx) und Ergebnisseite (suche/page.tsx)
  suche: {
    platzhalter: "Suchen: Person, Schule, Klasse, Kurs, Thema …",
    label: "Im Admin suchen",
    trefferLabel: "Treffer",
    laedt: "Suche …",
    nichts: "Nichts gefunden.",
    alle: (q: string) => `Alle Treffer zu „${q}“ zeigen (Enter) →`,
    metaTitel: "Suche",
    seitePlatzhalter: "Name, #Nummer, E-Mail, Schule, Klasse, Kurs, Thema …",
    begriff: "Suchbegriff",
    knopf: "Suchen",
    leer: "Gib oben einen Namen, eine #Nummer, eine E-Mail-Adresse, eine Schule, Klasse, einen Kurs oder ein Thema ein. Tipp: „/“ springt auf jeder Admin-Seite ins Suchfeld.",
    nichtsZu: (q: string) => `Nichts gefunden zu „${q}“. Tipp: weniger Wörter oder nur einen Teil des Namens eingeben.`,
    anzahl: (n: number, q: string) => `${n === 1 ? "1 Treffer" : `${n} Treffer`} zu „${q}“`,
  },
  // Besucher (Besucher.tsx, auf Admin → Nutzung)
  besucher: {
    titel: "Besucher (30 Tage)",
    hinweis: "Nur wer im Cookie-Banner „Statistik“ erlaubt hat. Ohne IP-Adressen, nach 14 Monaten gelöscht.",
    besucher: "Besucher",
    neu: "davon neu",
    ohneLogin: "ohne Login (Startseite, Demo)",
    aufrufe: "Seitenaufrufe",
    proTag: "Besucher pro Tag",
    tag: (tag: number, monat: number, besucher: number, aufrufe: number) => `${tag}.${monat}.: ${besucher} Besucher, ${aufrufe} Aufrufe`,
    seite: "Seite",
    aufrufeKurz: "Aufrufe",
    leer: "Noch keine Daten.",
    quelle: "Gekommen von",
  },
  /** Name einer Schulstufe (lib/stufen.ts stufeName) */
  stufeName: (n: number) => `${n}. Klasse`,
  // Stufe wählen (StufeWahl.tsx)
  stufeWahl: {
    keine: "keine Stufe",
    alleSetzen: (n: number, stufe: string) => `Alle ${n} Themen auf ${stufe} setzen?`,
  },
  // „+ Neu“ (NeuMenue.tsx)
  neuMenue: {
    titel: { fach: "Neues Fach", thema: "Neues Thema", klasse: "Neue Klasse", kurs: "Neuer Kurs" },
    knopf: "+ Neu",
    fach: "Fach",
    fachBsp: "z. B. Geschichte",
    hochladen: "Stoff hochladen",
    hochladenUnter: "KI macht Themen daraus",
    thema: "Thema",
    themaUnter: "von Hand",
    klasse: "Klasse",
    klasseBsp: "z. B. 3a",
    kurs: "Kurs",
    kursUnter: "Fach + Klasse + Lehrkraft",
    person: "Person / Einladung",
    personUnter: "Link oder Code",
    pruefung: "Prüfung",
    schliessen: "Schließen",
    name: "Name",
    fuerKlasse: "Für welche Klasse?",
    alleKlassen: "alle Klassen",
    titelFeld: "Titel",
    titelBsp: "z. B. Lineare Funktionen",
    themaHinweis: "Danach geht es gleich in den Baukasten. Oder lade Material hoch und lass die KI das Thema bauen.",
    erkannt: (stufe: string) => `${stufe} – stimmt das nicht, unten ändern.`,
    erkennen: "Die Klasse (1–8) wird aus dem Namen erkannt.",
    stufe: "Stufe",
    ausNamen: "aus dem Namen",
    schuljahr: "Schuljahr (optional)",
    schuljahrBsp: "z. B. 2026/27",
    lehrkraft: "Lehrkraft",
    keineLehrkraft: "noch keine (kann später dazu)",
    keineKlasse: "Es gibt noch keine Klasse – zuerst eine Klasse anlegen.",
    abbrechen: "Abbrechen",
    legtAn: "Legt an …",
    anlegen: "Anlegen",
  },
  // Übersicht (page.tsx)
  ue: {
    punkte: {
      anfragen: (n: number) => (n === 1 ? "Neue Schul-Anfrage" : "Neue Schul-Anfragen"),
      vorschlaege: (n: number) => (n === 1 ? "Offener Vorschlag" : "Offene Vorschläge"),
      mitschriften: (n: number) => (n === 1 ? "Neue Mitschrift" : "Neue Mitschriften"),
      meldungen: (n: number) => (n === 1 ? "Offene Meldung" : "Offene Meldungen"),
      feedback: () => "Neues Feedback",
      wuensche: (n: number) => (n === 1 ? "Offener Wunsch" : "Offene Wünsche"),
      fragen: (n: number) => (n === 1 ? "Offene Frage für Lehrer" : "Offene Fragen für Lehrer"),
      probleme: (n: number) => (n === 1 ? "Problem im Protokoll" : "Probleme im Protokoll"),
    } as Record<string, (n: number) => string>,
    unter: {
      anfragen: "Über „Als Schule anfragen“",
      vorschlaege: "Änderung an allgemeinem Stoff",
      mitschriften: "Von Schüler:innen hochgeladen",
      meldungen: "Fehler auf Lernseiten",
      feedback: "Aus dem Feedback-Knopf",
      wuensche: "Stoff, den sich jemand wünscht",
      fragen: "Noch nicht beantwortet",
      probleme: "Warnungen oder Fehler, letzte 7 Tage",
    } as Record<string, string>,
    ansehen: "Ansehen",
    pruefen: "Prüfen",
    lesen: "Lesen",
    ergaenzen: "Ergänzen",
    einrichten: "Einrichten",
    eintragen: "Eintragen",
    ruhig: {
      anfragen: "Schul-Anfragen",
      vorschlaege: "Vorschläge",
      mitschriften: "neue Mitschriften",
      meldungen: "Meldungen",
      feedback: "Feedback",
      wuensche: "offene Wünsche",
      fragen: "Fragen für Lehrer",
      probleme: "Probleme im Protokoll",
    } as Record<string, string>,
    ohneStufe: (n: number) => (n === 1 ? "Eine Klasse ohne Stufe" : `${n} Klassen ohne Stufe`),
    ohneStufeUnter: "Die Schüler sehen dann keinen Stoff ihrer Klasse",
    schwelle: (n: number) => `${n === 1 ? "Eine Schule" : `${n} Schulen`} über der Schwelle`,
    schwelleUnter: "Aktive Schüler, noch nicht offiziell",
    server: "Problem am Server",
    impressum: "Impressum unvollständig",
    impressumFehlt: (liste: string) => `${liste} fehlen`,
    mailAus: "E-Mail ist nicht eingerichtet",
    mailAusUnter: "Willkommens-Mails, „Passwort vergessen“ und Einladungen gehen nicht raus",
    keinEmpfaenger: "Kein Empfänger für Benachrichtigungen",
    gedrosselt: "KI gedrosselt",
    schulenGedrosselt: (n: number) => `${n} ${n === 1 ? "Schule" : "Schulen"} gedrosselt`,
    budgetAus: "Das KI-Budget ist aufgebraucht",
    bremseAus: "Bremse aus",
    bremse: (prozent: number, budget: string, gedrosselt: boolean) => `${prozent} % von ${budget}${gedrosselt ? " – gedrosselt!" : ""}`,
    keinBudget: "kein Gesamtbudget",
    bestand: { faecher: "Fächer", klassen: "Klassen", kurse: "Kurse", personen: "Personen" },
    startphase: (tage: string, n: number) => ` · Startphase läuft noch ${tage} ${n === 1 ? "Tag" : "Tage"}`,
    zuTun: "Zu tun",
    offen: (n: number) => `${n} offen`,
    erledigt: "alles erledigt",
    allesRuhig: "Alles ruhig:",
    heute: "Heute",
    aktivHeute: "Schüler heute aktiv",
    in7Tagen: (n: string) => `${n} in 7 Tagen`,
    kiHeute: "KI-Kosten heute",
    monat: (betrag: string) => `Monat ${betrag}`,
    neueSchulen: (n: number): string => (n === 1 ? "Neue Schule" : "Neue Schulen"),
    in7: "in 7 Tagen",
    einladungen: (n: number): string => (n === 1 ? "Gültige Einladung" : "Gültige Einladungen"),
    neueNutzer: (n: string) => `${n} neue Nutzer in 7 Tagen`,
    bestandTitel: "Bestand",
    neuAnlegen: (text: string) => `${text}: neu anlegen`,
    neu: "neu",
  },
  /** Rollen (Werte aus der Datenbank) */
  rollen: { schueler: "Schüler", lehrkraft: "Lehrkraft", admin: "Admin" } as Record<string, string>,
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    metaTitel: "Admin",
    workerStill: (text) => `Background work has stopped: ${text} Transcripts, PDFs, AI page building and the schedule are on hold.`,
    zumHintergrund: "Go to background jobs",
    zweiFaktorFehlt: "You don't have two-factor sign-in yet. Big actions (deleting people, changing roles, switching features, exports, server …) are locked until you set up an authenticator app or a passkey.",
    zweiFaktorEinrichten: "Set it up now",
    menue: "Admin menu",
    admin: "Admin",
    kiAn: "AI is on",
    kiAus: "AI is off",
    mailAn: "Email is on",
    mailAus: "not set up",
    tabsLabel: (bereich) => `${bereich}: sections`,
    wort: {
      speichern: "Save",
      abbrechen: "Cancel",
      loeschen: "Delete",
      bearbeiten: "Edit",
      ansehen: "View",
      zurueck: "Back",
      suchen: "Search",
      filtern: "Filter",
      alle: "All",
      keine: "None",
      ja: "Yes",
      nein: "No",
      neu: "new",
      name: "Name",
      rolle: "Role",
      schule: "School",
      klasse: "Class",
      stufe: "Year",
      erstellt: "Created",
      aktionen: "Actions",
      gespeichert: "Saved",
      wirdGespeichert: "Saving …",
    },
    suche: {
      platzhalter: "Search: person, school, class, course, topic …",
      label: "Search admin",
      trefferLabel: "Results",
      laedt: "Searching …",
      nichts: "Nothing found.",
      alle: (q) => `Show all results for “${q}” (Enter) →`,
      metaTitel: "Search",
      seitePlatzhalter: "Name, #number, email, school, class, course, topic …",
      begriff: "Search term",
      knopf: "Search",
      leer: "Type a name, #number, email address, school, class, course or topic above. Tip: “/” jumps to the search box on every admin page.",
      nichtsZu: (q) => `Nothing found for “${q}”. Tip: use fewer words or just part of the name.`,
      anzahl: (n, q) => `${n === 1 ? "1 result" : `${n} results`} for “${q}”`,
    },
    besucher: {
      titel: "Visitors (30 days)",
      hinweis: "Only people who allowed “Statistics” in the cookie banner. No IP addresses, deleted after 14 months.",
      besucher: "Visitors",
      neu: "of them new",
      ohneLogin: "not logged in (home page, demo)",
      aufrufe: "Page views",
      proTag: "Visitors per day",
      tag: (tag, monat, besucher, aufrufe) => `${tag}/${monat}: ${besucher} ${besucher === 1 ? "visitor" : "visitors"}, ${aufrufe} ${aufrufe === 1 ? "view" : "views"}`,
      seite: "Page",
      aufrufeKurz: "Views",
      leer: "No data yet.",
      quelle: "Came from",
    },
    stufeName: (n) => `Year ${n}`,
    stufeWahl: {
      keine: "no year",
      alleSetzen: (n, stufe) => `Set all ${n} topics to ${stufe}?`,
    },
    neuMenue: {
      titel: { fach: "New subject", thema: "New topic", klasse: "New class", kurs: "New course" },
      knopf: "+ New",
      fach: "Subject",
      fachBsp: "e.g. History",
      hochladen: "Upload material",
      hochladenUnter: "AI turns it into topics",
      thema: "Topic",
      themaUnter: "by hand",
      klasse: "Class",
      klasseBsp: "e.g. 3a",
      kurs: "Course",
      kursUnter: "Subject + class + teacher",
      person: "Person / invite",
      personUnter: "Link or code",
      pruefung: "Exam",
      schliessen: "Close",
      name: "Name",
      fuerKlasse: "For which year?",
      alleKlassen: "all years",
      titelFeld: "Title",
      titelBsp: "e.g. Linear functions",
      themaHinweis: "Next you go straight to the builder. Or upload material and let the AI build the topic.",
      erkannt: (stufe) => `${stufe}: if that's wrong, change it below.`,
      erkennen: "The year (1–8) is read from the name.",
      stufe: "Year",
      ausNamen: "from the name",
      schuljahr: "School year (optional)",
      schuljahrBsp: "e.g. 2026/27",
      lehrkraft: "Teacher",
      keineLehrkraft: "none yet (can be added later)",
      keineKlasse: "There are no classes yet. Create a class first.",
      abbrechen: "Cancel",
      legtAn: "Creating …",
      anlegen: "Create",
    },
    ue: {
      punkte: {
        anfragen: (n) => (n === 1 ? "New school request" : "New school requests"),
        vorschlaege: (n) => (n === 1 ? "Open suggestion" : "Open suggestions"),
        mitschriften: (n) => (n === 1 ? "New notes upload" : "New notes uploads"),
        meldungen: (n) => (n === 1 ? "Open report" : "Open reports"),
        feedback: () => "New feedback",
        wuensche: (n) => (n === 1 ? "Open wish" : "Open wishes"),
        fragen: (n) => (n === 1 ? "Open question for teachers" : "Open questions for teachers"),
        probleme: (n) => (n === 1 ? "Problem in the log" : "Problems in the log"),
      },
      unter: {
        anfragen: "Via “Request as a school”",
        vorschlaege: "Change to shared material",
        mitschriften: "Uploaded by students",
        meldungen: "Errors on study pages",
        feedback: "From the feedback button",
        wuensche: "Material someone would like",
        fragen: "Not answered yet",
        probleme: "Warnings or errors, last 7 days",
      },
      ansehen: "View",
      pruefen: "Review",
      lesen: "Read",
      ergaenzen: "Fill in",
      einrichten: "Set up",
      eintragen: "Add",
      ruhig: {
        anfragen: "school requests",
        vorschlaege: "suggestions",
        mitschriften: "new notes",
        meldungen: "reports",
        feedback: "feedback",
        wuensche: "open wishes",
        fragen: "questions for teachers",
        probleme: "problems in the log",
      },
      ohneStufe: (n) => (n === 1 ? "One class without a year" : `${n} classes without a year`),
      ohneStufeUnter: "Their students won't see any material for their class",
      schwelle: (n) => `${n === 1 ? "One school" : `${n} schools`} over the threshold`,
      schwelleUnter: "Active students, not official yet",
      server: "Problem on the server",
      impressum: "Imprint incomplete",
      impressumFehlt: (liste) => `Missing: ${liste}`,
      mailAus: "Email is not set up",
      mailAusUnter: "Welcome emails, “Forgot password” and invites are not sent",
      keinEmpfaenger: "No recipient for notifications",
      gedrosselt: "AI throttled",
      schulenGedrosselt: (n) => `${n} ${n === 1 ? "school" : "schools"} throttled`,
      budgetAus: "The AI budget is used up",
      bremseAus: "Brake off",
      bremse: (prozent, budget, gedrosselt) => `${prozent} % of ${budget}${gedrosselt ? ", throttled!" : ""}`,
      keinBudget: "no overall budget",
      bestand: { faecher: "Subjects", klassen: "Classes", kurse: "Courses", personen: "People" },
      startphase: (tage, n) => ` · Launch phase: ${tage} ${n === 1 ? "day" : "days"} left`,
      zuTun: "To do",
      offen: (n) => `${n} open`,
      erledigt: "all done",
      allesRuhig: "All quiet:",
      heute: "Today",
      aktivHeute: "Students active today",
      in7Tagen: (n) => `${n} in 7 days`,
      kiHeute: "AI costs today",
      monat: (betrag) => `Month ${betrag}`,
      neueSchulen: (n) => (n === 1 ? "New school" : "New schools"),
      in7: "in 7 days",
      einladungen: (n) => (n === 1 ? "Valid invite" : "Valid invites"),
      neueNutzer: (n) => `${n} new users in 7 days`,
      bestandTitel: "Totals",
      neuAnlegen: (text) => `${text}: create new`,
      neu: "new",
    },
    rollen: { schueler: "Student", lehrkraft: "Teacher", admin: "Admin" },
  },
};
