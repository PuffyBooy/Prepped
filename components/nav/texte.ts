/**
 * Sprachdatei (lib/sprache.ts) für die Leiste der App: Kopfzeile, Leiste unten am Handy, Schnellsuche (Strg+K),
 * Such-Knopf und Lade-Balken. Läuft am Server und im Browser.
 */
import type { Sprachdatei, Sprache } from "@/lib/sprache";

const de = {
  rolle: { admin: "Admin", lehrkraft: "Lehrkraft", mitglied: "Schüler:in" },
  neu: (zahl: number) => `${zahl} neu`,
  offen: (zahl: number) => `${zahl} offen`,
  mitOffen: (text: string, zahl: number) => `${text}, ${zahl} offen`,
  mitNeu: (text: string, zahl: number) => `${text}, ${zahl} neu`,
  alsNaechstes: "Als Nächstes",
  postfach: "Postfach",
  postfachNeu: (zahl: number) => `Postfach, ${zahl} neu`,
  zuHeute: "Zu Heute",
  zurStartseite: "Zur Startseite",
  logoVon: (name: string) => `Logo ${name}`,
  hauptmenue: "Hauptmenü",
  konto: (name: string) => `Konto: ${name}`,
  darstellung: "Darstellung",
  schliessen: "Schließen",
  laedt: "Seite wird geladen",
  suche: {
    suchen: "Suchen",
    mitKuerzel: "Suchen (Strg+K)",
    platzhalter: "Suchen …",
    taste: "Strg K",
  },
  befehle: {
    dialog: "Schnellsuche",
    platzhalter: "Wohin? Thema, Prüfung, Kurs, Seite …",
    suchen: "Suchen",
    nichts: "Nichts gefunden.",
    imStoff: (q: string) => `Im ganzen Stoff suchen: „${q}“`,
    adminSuche: (q: string) => `In allem suchen (Admin): „${q}“`,
    adminSucheUnter: "Personen, Schulen, Klassen, Kurse, Themen, Seiten",
    mehr: "Mehr",
    auswaehlen: "auswählen",
    oeffnen: "öffnen",
    schliessen: "schließen",
  },
};

export const NAV_TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    rolle: { admin: "Admin", lehrkraft: "Teacher", mitglied: "Student" },
    neu: (zahl) => `${zahl} new`,
    offen: (zahl) => `${zahl} open`,
    mitOffen: (text, zahl) => `${text}, ${zahl} open`,
    mitNeu: (text, zahl) => `${text}, ${zahl} new`,
    alsNaechstes: "Coming up",
    postfach: "Inbox",
    postfachNeu: (zahl) => `Inbox, ${zahl} new`,
    zuHeute: "Go to Today",
    zurStartseite: "Go to home page",
    logoVon: (name) => `${name} logo`,
    hauptmenue: "Main menu",
    konto: (name) => `Account: ${name}`,
    darstellung: "Appearance",
    schliessen: "Close",
    laedt: "Page is loading",
    suche: {
      suchen: "Search",
      mitKuerzel: "Search (Ctrl+K)",
      platzhalter: "Search …",
      taste: "Ctrl K",
    },
    befehle: {
      dialog: "Quick search",
      platzhalter: "Where to? Topic, exam, course, page …",
      suchen: "Search",
      nichts: "Nothing found.",
      imStoff: (q) => `Search all study material: “${q}”`,
      adminSuche: (q) => `Search everything (admin): “${q}”`,
      adminSucheUnter: "People, schools, classes, courses, topics, pages",
      mehr: "More",
      auswaehlen: "select",
      oeffnen: "open",
      schliessen: "close",
    },
  },
};

/**
 * Texte aus lib/navigation.ts und lib/befehle.ts (dort Deutsch): deutscher Text → Englisch (Schüler:innen, Lehrkräfte
 * und Admin).
 */
const NAV_EN: Record<string, string> = {
  // Leiste und Menüs (lib/navigation.ts)
  Heute: "Today",
  Lernen: "Learn",
  Hochladen: "Upload",
  Gruppen: "Groups",
  Tutor: "Tutor",
  "Alle Fächer": "All subjects",
  "Prüfungen & Kalender": "Exams & calendar",
  Prüfungen: "Exams",
  Abgaben: "Assignments",
  Übungen: "Practice",
  Fehlerheft: "Mistake log",
  Matura: "Matura",
  Probeschularbeit: "Mock class test",
  Notenrechner: "Grade calculator",
  Dranbleiben: "Stay on track",
  Formelsammlung: "Formula booklet",
  Merkzettel: "Saved",
  "Mein Stoff": "My material",
  "Meine Klasse": "My class",
  "Deine Schulklasse und ihre Termine": "Your class and its dates",
  "Meine Klassen": "My classes",
  "Deine Schulklassen und ihre Termine": "Your classes and their dates",
  "Zusammen lernen": "Study together",
  "Meine Gruppen": "My groups",
  "Lerngruppen mit Freund:innen": "Study groups with friends",
  "Gruppe gründen": "Start a group",
  Gründen: "Start",
  "Du lädst die anderen ein": "You invite the others",
  "Mit Code beitreten": "Join with a code",
  "Mit Code": "Join",
  "Code von Gruppe oder Lehrkraft": "Code from a group or teacher",
  Schule: "School",
  "Meine Kurse": "My courses",
  "Fächer mit Stoff & Abgaben der Lehrkraft": "Subjects with material & assignments from your teacher",
  "Frage an die Lehrkraft": "Ask your teacher",
  "Frage stellen": "Ask",
  "Was im Unterricht unklar war": "Anything that was unclear in class",
  "Mein Konto": "My account",
  "Meine Chats": "My chats",
  "Freunde einladen": "Invite friends",
  Mitgliedschaft: "Membership",
  Einstellungen: "Settings",
  Hilfe: "Help",
  // Schnellsuche (lib/befehle.ts)
  Startseite: "Home page",
  "Fragen zum ganzen Stoff": "Questions about all your material",
  "Beispiele abhaken": "Tick off exercises",
  "alle Termine": "all dates",
  Üben: "Practice",
  "eigenes Übungsset bauen": "build your own practice set",
  "falsche Antworten wiederholen": "go over wrong answers again",
  "Matura-Training": "Matura training",
  "Aufgaben im Matura-Format (Mathe, Sprachen, Deutsch, mündlich)": "Tasks in Matura format (maths, languages, German, oral)",
  "mit Uhr, Punkten und Note – aus deinem Stoff oder für eine Prüfung": "with timer, points and grade, from your material or for an exam",
  "Was brauche ich für den Zweier?": "What do I need for a 2?",
  "Tagesziel, Serie und Lernplan bis zur Prüfung": "Daily goal, streak and study plan up to the exam",
  "Mathematik, offiziell (Matura)": "Maths, official (Matura)",
  "Meine Tutor-Chats": "My tutor chats",
  "Fragen für den Lehrer": "Questions for the teacher",
  "Mitschrift hochladen": "Upload notes",
  "Profil, Schule, Plan, Sicherheit, Erinnerungen, Daten": "Profile, school, plan, security, reminders, data",
  "Mein Konto · Plan, Plus und was drin ist": "My account · plan, Plus and what's included",
  "Anmeldung und Sicherheit": "Sign-in and security",
  "Mein Konto · E-Mail, Passwort, Passkeys, Zwei-Faktor, Geräte": "My account · email, password, passkeys, two-factor, devices",
  Benachrichtigungen: "Notifications",
  "Mein Konto · Erinnerungen per Mail, Kalender-Abo": "My account · email reminders, calendar subscription",
  "Meine Daten": "My data",
  "Mein Konto · herunterladen, KI-Zustimmung, Konto löschen": "My account · download, AI consent, delete account",
  Fach: "Subject",
  "Anleitungen zu allem": "Guides to everything",
  // Lehrkräfte (lib/navigation.ts, lib/befehle.ts)
  Unterricht: "Teaching",
  "Prüfungen & Termine": "Exams & dates",
  Termine: "Dates",
  "Alle Prüfungen": "All exams",
  "Schüler einladen": "Invite students",
  Baukasten: "Builder",
  "Neues Thema": "New topic",
  "Meine Themen": "My topics",
  Material: "Material",
  "Zur Freigabe": "To approve",
  "Fächer (Schüler-Sicht)": "Subjects (student view)",
  "Schüler-Sicht": "Student view",
  Postfach: "Inbox",
  "Gruppen der Schule": "School groups",
  "Kurse, Klassen": "Courses, classes",
  "Meine Themen und Lernseiten, mit KI oder selbst": "My topics and study pages, with AI or by yourself",
  Mediathek: "Media library",
  "Schularbeitsplan einlesen": "Import class test schedule",
  Einreichungen: "Submissions",
  "Uploads der Schüler": "Student uploads",
  Einladungen: "Invites",
  "Schüler und Lehrkräfte einladen": "Invite students and teachers",
  "Kurs anlegen": "Create a course",
  Kurs: "Course",
  // Admin (lib/admin-menue.ts, lib/navigation.ts, lib/befehle.ts)
  Admin: "Admin",
  Übersicht: "Overview",
  Schulen: "Schools",
  Personen: "People",
  Klassen: "Classes",
  Kurse: "Courses",
  Fächer: "Subjects",
  Pläne: "Plans",
  KI: "AI",
  Inhalte: "Content",
  Medien: "Media",
  Server: "Server",
  System: "System",
  "Admin-Übersicht": "Admin overview",
  "Admin – Stoff, Kurse, Prüfungen je Fach": "Admin: material, courses, exams per subject",
  "Admin – alle Schulen, nach aktiven Schülern": "Admin: all schools, by active students",
  "Tester & Schalter": "Testers & switches",
  "Admin → Personen – Tester, Feature-Schalter": "Admin → People: testers, feature switches",
  "Admin – Startphase, Pläne, Einlösecodes": "Admin: launch phase, plans, redeem codes",
  Feedback: "Feedback",
  "Admin → Postfach – Rückmeldungen aus der App": "Admin → Inbox: feedback from the app",
  Umfragen: "Surveys",
  "Admin → Postfach – Auswertung der kurzen Fragen, Stellen an/aus": "Admin → Inbox: results of the short questions, places on/off",
  Meldungen: "Reports",
  "Admin → Postfach – gemeldete Fehler auf Lernseiten": "Admin → Inbox: reported mistakes on study pages",
  Medienablage: "Media storage",
  "Admin → Medien – Bilder, Videos, Dateien": "Admin → Media: images, videos, files",
  "Admin-Suche": "Admin search",
  "Admin – Personen, Schulen, Klassen, Kurse, Themen finden": "Admin: find people, schools, classes, courses, topics",
  "Stoff hochladen": "Upload material",
  "Admin – KI macht Themen daraus": "Admin: AI turns it into topics",
  "Admin – Anfragen, Vorschläge, Mitschriften, Wünsche": "Admin: enquiries, suggestions, notes, requests",
  "Admin → Server": "Admin → Server",
  "E-Mail-Einstellungen": "Email settings",
  "Admin → System": "Admin → System",
  "KI-Einstellungen": "AI settings",
  "Admin → KI": "Admin → AI",
  Protokoll: "Log",
};

/** Text aus lib/navigation.ts oder lib/befehle.ts in der Sprache der Seite (Unbekanntes bleibt Deutsch) */
export function navText(text: string, sprache: Sprache): string;
export function navText(text: string | undefined, sprache: Sprache): string | undefined;
export function navText(text: string | undefined, sprache: Sprache) {
  if (!text || sprache === "de") return text;
  return NAV_EN[text] ?? text;
}

/** Kurzform der Prüfungsart (lib/pruefungen.ts ART_KURZ) */
const ART_KURZ_EN: Record<string, string> = { SA: "Class test", Test: "Test", SWH: "Oral review", Mündlich: "Oral", Termin: "Event" };
export function artKurzText(kurz: string, sprache: Sprache) {
  return sprache === "de" ? kurz : (ART_KURZ_EN[kurz] ?? kurz);
}

/** Prüfungsart (lib/pruefungen.ts Art) in der Schnellsuche, z. B. „Schularbeit · 12. Dez. 2026“ */
const ART_EN: Record<string, string> = { Schularbeit: "Class test", Test: "Test", Stundenwiederholung: "Oral review", "Mündliche Prüfung": "Oral exam", Sonstiges: "Other" };
export function befehlUnter(unter: string | undefined, sprache: Sprache): string | undefined {
  if (!unter || sprache === "de") return unter;
  if (NAV_EN[unter]) return NAV_EN[unter];
  const [art, ...rest] = unter.split(" · ");
  if (rest.length && ART_EN[art]) return [ART_EN[art], ...rest].join(" · ");
  if (unter.startsWith("Hilfe – ")) return `Help: ${unter.slice("Hilfe – ".length)}`;
  return unter;
}
