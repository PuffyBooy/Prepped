import type { Sprachdatei } from "@/lib/sprache";

/** Texte von Admin › Personen › Namen prüfen */
const de = {
  metaTitel: "Namen prüfen",
  titel: "Namen prüfen",
  erklaerung:
    "Durchsucht alle Konten (außer Admins) nach Benutzernamen, Vor- und Nachnamen mit Beleidigungen, sexuellen Begriffen, Hass, Extremismus, Gewalt oder Drogen – und nach Namen, die nach Team, Lehrkraft oder Prepped klingen (bei Lehrkräften erlaubt). Neue Namen werden beim Registrieren und Umbenennen schon automatisch geprüft; diese Liste ist für bestehende Konten. „Zurücksetzen“ vergibt einen neutralen Benutzernamen, den die Person sofort selbst ändern kann; „Namen leeren“ löscht den Vor-/Nachnamen, er wird beim nächsten Besuch neu abgefragt. Die Person bekommt jeweils eine Mail (wenn sie eine Adresse hat). „Passt“ nimmt das Konto aus der Liste, bis sich ein Name ändert.",
  keine: "Keine unpassenden Namen gefunden.",
  anzahl: (n: number) => ` ${n === 1 ? "Konto" : "Konten"} mit Treffer`,
  ohneBenutzername: "(ohne Benutzername)",
  keinName: "(kein Name)",
  rolle: { mitglied: "Schüler:in", lehrkraft: "Lehrkraft", admin: "Admin" } as Record<string, string>,
  gesperrt: "gesperrt",
  seit: (datum: string) => `seit ${datum}`,
  keineMail: "keine Mail-Adresse",
  feld: { benutzername: "Benutzername", vorname: "Vorname", nachname: "Nachname" } as Record<string, string>,
  grund: {
    rolle: "Rolle (Admin/Lehrkraft/Team)",
    beleidigung: "Beleidigung",
    sexuell: "Sexuell",
    hass: "Hass/Rassismus",
    extremismus: "Extremismus/NS",
    gewalt: "Gewalt",
    drogen: "Drogen",
  } as Record<string, string>,
  erkannt: " · erkannt:",
  // NamenAktionen
  zuruecksetzenTitel: "Neutralen Namen vergeben – die Person kann sich sofort selbst einen neuen aussuchen",
  zuruecksetzen: "Benutzernamen zurücksetzen",
  leerenTitel: "Unpassenden Vor-/Nachnamen löschen – wird beim nächsten Besuch neu abgefragt",
  leeren: "Namen leeren",
  passt: "Passt (ist ok)",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    metaTitel: "Check names",
    titel: "Check names",
    erklaerung:
      "Searches all accounts (except admins) for usernames, first and last names with insults, sexual terms, hate, extremism, violence or drugs, and for names that sound like the team, a teacher or Prepped (allowed for teachers). New names are already checked automatically when signing up and renaming; this list is for existing accounts. “Reset” gives a neutral username that the person can change straight away; “Clear name” deletes the first/last name, which is asked for again on the next visit. The person gets an email each time (if they have an address). “Fine” takes the account off the list until a name changes.",
    keine: "No inappropriate names found.",
    anzahl: (n) => ` ${n === 1 ? "account" : "accounts"} with a match`,
    ohneBenutzername: "(no username)",
    keinName: "(no name)",
    rolle: { mitglied: "Student", lehrkraft: "Teacher", admin: "Admin" },
    gesperrt: "blocked",
    seit: (datum) => `since ${datum}`,
    keineMail: "no email address",
    feld: { benutzername: "Username", vorname: "First name", nachname: "Last name" },
    grund: {
      rolle: "Role (admin/teacher/team)",
      beleidigung: "Insult",
      sexuell: "Sexual",
      hass: "Hate/racism",
      extremismus: "Extremism/Nazi",
      gewalt: "Violence",
      drogen: "Drugs",
    },
    erkannt: " · detected:",
    zuruecksetzenTitel: "Give a neutral name: the person can pick a new one straight away",
    zuruecksetzen: "Reset username",
    leerenTitel: "Delete the inappropriate first/last name: it's asked for again on the next visit",
    leeren: "Clear name",
    passt: "Fine (it's ok)",
  },
};
