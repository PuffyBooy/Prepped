/** Meldungen auf Englisch, Bereich „allgemein“ (siehe ./index.ts): genau gleicher deutscher Text → Englisch */
export const EN: Record<string, string> = {
  // allgemein
  "Bitte melde dich an.": "Please sign in.",
  "Das hat nicht geklappt. Bitte versuch es nochmal.": "That didn't work. Please try again.",
  "Keine Verbindung. Bitte versuch es nochmal.": "No connection. Please try again.",
  "Schreib bitte etwas mehr (mindestens 5 Zeichen).": "Please write a bit more (at least 5 characters).",
  "Ungültige Auswahl.": "Invalid choice.",
  "Diese Gruppe gibt es nicht (mehr).": "This group doesn't exist (any more).",
  "Das darf in dieser Gruppe nur der Gruppen-Admin.": "In this group, only the group admin can do that.",
  // Feedback (app/api/feedback)
  "Nur ansehen: Ändern geht hier nicht.": "View only: you can't make changes here.",
  "Feedback ist gerade nicht eingeschaltet.": "Feedback is switched off right now.",
  "Keine Daten.": "No data.",
  "Bitte schreib kurz, worum es geht.": "Please write briefly what it's about.",
  "Danke! Dein Feedback ist angekommen.": "Thanks! We got your feedback.",
  // Fehler melden (app/[fach]/[thema]/[bereich]/melden-aktion.ts)
  "Nur ansehen: Melden geht hier nicht.": "View only: you can't report anything here.",
  "Fehler melden ist gerade nicht eingeschaltet.": "Reporting mistakes is switched off right now.",
  "Bitte wähle einen Grund.": "Please choose a reason.",
  "Diese Seite gibt es nicht.": "This page doesn't exist.",
  "Diese Seite gibt es nicht (mehr).": "This page doesn't exist (any more).",
  "Danke, wir schauen es uns an.": "Thanks, we'll take a look.",
  // Wünsche (app/wuensche/aktionen.ts)
  "Dieses Fach oder Thema gibt es nicht.": "This subject or topic doesn't exist.",
  "Danke! Dein Wunsch ist angekommen.": "Thanks! We got your request.",
  // Fragen für den Lehrer (app/fragen/aktionen.ts)
  "Die Frage steht schon auf der Liste.": "That question is already on the list.",
  "Gemerkt! Die Frage steht jetzt auf der Liste für den Lehrer.": "Got it! The question is now on the list for your teacher.",
};

/** Meldungen mit wechselnden Teilen: Muster → Ersetzung ($1 …) */
export const MUSTER: [RegExp, string][] = [
  [/^Das hat nicht geklappt\. Bitte versuch es nochmal\. \(Fehler-Nr\. ([^)]+)\)$/, "That didn't work. Please try again. (Error no. $1)"],
  [/^Höchstens (\d+) Zeichen\.$/, "Max. $1 characters."],
  [/^Das Bild ist zu groß \(höchstens (\d+) MB\)\.$/, "The image is too big (max. $1 MB)."],
  [/^Du hast heute schon (\d+) Wünsche geschickt\. Morgen geht's wieder\.$/, "You've already sent $1 requests today. You can send more tomorrow."],
  [/^Du hast heute schon (\d+) Fragen gesammelt\. Morgen geht's wieder\.$/, "You've already added $1 questions today. You can add more tomorrow."],
  [/^Du hast in der letzten Stunde schon (\d+) Meldungen geschickt\. Bitte versuch es später nochmal\.$/, "You've already sent $1 reports in the last hour. Please try again later."],
  [/^Du hast heute schon (\d+) Meldungen geschickt\. Bitte versuch es morgen nochmal\.$/, "You've already sent $1 reports today. Please try again tomorrow."],
];
