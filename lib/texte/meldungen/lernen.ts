/** Meldungen auf Englisch, Bereich „lernen“ (siehe ./index.ts): genau gleicher deutscher Text → Englisch */
export const EN: Record<string, string> = {
  // lib/pruefungen.ts abstandText (Abstand zu einem Datum)
  heute: "today",
  morgen: "tomorrow",
  gestern: "yesterday",
  // lib/ansichten.ts (Grund, warum eine Ansicht nicht geht)
  "Auf dieser Seite gibt es keinen Text für einen Spickzettel.": "There's no text on this page for a cheat sheet.",
  "Für den Zeitstrahl braucht die Seite mindestens drei Abschnitte mit Jahreszahl oder Datum.":
    "For the timeline, the page needs at least three sections with a year or date.",
  // app/[fach]/[thema]/[bereich]/melden-aktion.ts
  "Nur ansehen: Melden geht hier nicht.": "View only: you can't report anything here.",
  "Fehler melden ist gerade nicht eingeschaltet.": "Reporting mistakes is switched off right now.",
  "Bitte wähle einen Grund.": "Please choose a reason.",
  "Bitte schreib kurz, worum es geht.": "Please write briefly what it's about.",
  "Diese Seite gibt es nicht.": "This page doesn't exist.",
  "Diese Seite gibt es nicht (mehr).": "This page doesn't exist (any more).",
  "Danke, wir schauen es uns an.": "Thanks, we'll take a look.",
  // app/sprachen/aktionen.ts
  "Beim „Ansehen als“ kannst du nichts anlegen.": "You can't create anything while viewing as someone else.",
  "Dieses Thema gibt es für dich nicht (oder es ist kein Sprach-Fach).": "This topic isn't available to you (or it isn't a language subject).",
  "Keine Vokabeln gefunden. Schreib pro Zeile „wort – übersetzung“.": "No vocab found. Write one \"word – translation\" per line.",
  "Gelöscht.": "Deleted.",
  "Gespeichert.": "Saved.",
  "Für diese Sprache gibt es keine Konjugationstabelle.": "There's no conjugation table for this language.",
  "Bitte das Verb eintragen.": "Please enter the verb.",
  "Bitte mindestens eine Zeit ausfüllen.": "Please fill in at least one tense.",
  "Bitte mindestens eine Zeit wählen.": "Please choose at least one tense.",
  "Verb gespeichert.": "Verb saved.",
  // components/bloecke/Lernhilfen.tsx (Foto der Rechnung, vom Server)
  "Das Foto ist zu groß.": "The photo is too big.",
  "Das ist kein Foto (JPG, PNG oder WebP).": "That isn't a photo (JPG, PNG or WebP).",
  "Die KI konnte dieses Foto nicht prüfen.": "The AI couldn't check this photo.",
  "Die KI ist gerade nicht erreichbar. Versuch es später nochmal.": "The AI can't be reached right now. Try again later.",
  "Die KI konnte diesen Text nicht korrigieren.": "The AI couldn't correct this text.",
  "Die KI ist gerade nicht erreichbar. Dein Text ist nicht verloren – versuch es gleich nochmal.":
    "The AI can't be reached right now. Your text isn't lost, try again in a moment.",
  "Beim „Als Nutzer ansehen“ geht das nicht.": "That doesn't work while viewing as a user.",
  "Die KI ist gerade nicht erreichbar. Vergleiche inzwischen mit der Musterlösung.": "The AI can't be reached right now. Compare with the model answer in the meantime.",
};

/** Meldungen mit wechselnden Teilen: Muster → Ersetzung ($1 …) */
export const MUSTER: [RegExp, string][] = [
  // lib/pruefungen.ts abstandText
  [/^in (\d+) Tagen$/, "in $1 days"],
  [/^vor (\d+) Tagen$/, "$1 days ago"],
  // app/[fach]/[thema]/[bereich]/melden-aktion.ts
  [/^Höchstens (\d+) Zeichen\.$/, "$1 characters max."],
  // app/sprachen/aktionen.ts
  [/^(\d+) Vokabeln gespeichert\.$/, "$1 vocab words saved."],
  [/^(\d+) Vokabeln gespeichert\. (\d+) Zeilen ohne „–“ übersprungen\.$/, "$1 vocab words saved. Skipped $2 lines without \"–\"."],
  [/^Die KI hat (\d+) Vokabeln gefunden\.$/, "The AI found $1 vocab words."],
  [/^„(.+)“ ist fertig\.$/, "\"$1\" is ready."],
  // lib/sprachen.ts antwortPruefen (Hinweis bei einer Vokabel)
  [/^Fast richtig – achte auf die Akzente: ([^]+)$/, "Almost: watch the accents: $1"],
  [/^Der Artikel gehört dazu: ([^]+)$/, "The article is part of it: $1"],
  [/^Falscher Artikel – richtig ist „(.+?)“: ([^]+)$/, "Wrong article, it should be \"$1\": $2"],
  // app/uebungen/lernhilfen.ts
  [/^Der Text ist viel zu lang \(höchstens etwa (\d+) Wörter\)\.$/, "The text is far too long (about $1 words max)."],
];
