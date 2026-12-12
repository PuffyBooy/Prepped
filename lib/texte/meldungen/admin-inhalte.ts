/** Meldungen auf Englisch, Bereich „admin_inhalte“ (siehe ./index.ts): genau gleicher deutscher Text → Englisch */

/** Admin → Meldungen (app/admin/meldungen/aktionen.ts): Entscheidung + Hinweis, ob die Person Bescheid bekommt */
const MELDUNG_ENTSCHEIDUNG: Record<string, string> = {
  "Seite ausgeblendet.": "Page hidden.",
  "Thema ausgeblendet.": "Topic hidden.",
  "Erledigt.": "Done.",
  "Abgelehnt.": "Rejected.",
};
const MELDUNG_PERSON: Record<string, string> = {
  "": "",
  " Die Person bekommt Bescheid (Postfach und Mail).": " The person will be told (inbox and email).",
  " Die Person sieht es in ihrem Postfach.": " The person will see it in their inbox.",
};

export const EN: Record<string, string> = {
  // Medienablage (app/admin/medien/aktionen.ts)
  "Diesen Eintrag gibt es nicht mehr.": "This entry no longer exists.",
  "Das darfst du nicht.": "You're not allowed to do that.",
  "Bitte einen Titel eingeben.": "Please enter a title.",
  "Unverändert.": "Unchanged.",
  "Umbenannt.": "Renamed.",
  "Gelöscht.": "Deleted.",
  "Ungültige Eingabe.": "Invalid input.",
  "Zusammengelegt.": "Merged.",
  // KI (app/admin/ki/aktionen.ts)
  "Es ist noch kein API-Key eingetragen.": "No API key has been entered yet.",
  "Ausgeschaltet – es gibt nur noch die normale Wortsuche.": "Switched off. Only the normal word search is left.",
  "Wird aufgebaut – beim ersten Mal lädt der Server das Modell (ca. 130 MB), das dauert ein paar Minuten.":
    "Building. The first time, the server downloads the model (about 130 MB), which takes a few minutes.",
  // Podcasts / Stimmen (app/admin/aktionen.ts, angezeigt in app/admin/ki/StimmeFormular.tsx)
  "Das sieht nicht wie ein ElevenLabs-API-Key aus.": "That doesn't look like an ElevenLabs API key.",
  "Zum Einschalten bitte beide Stimmen auswählen.": "To switch on, please choose both voices.",
  "Bitte eine Stimme auswählen.": "Please choose a voice.",
  "Preis: 0 bis 5 $.": "Price: 0 to 5 $.",
  "Gespeichert.": "Saved.",
  "Bitte zuerst beide Stimmen auswählen.": "Please choose both voices first.",
  "Bitte zuerst den ElevenLabs-Key speichern.": "Please save the ElevenLabs key first.",
  "So klingt es.": "This is how it sounds.",
  "Zu viele Anfragen. Bitte gleich nochmal.": "Too many requests. Please try again in a moment.",
  // Umfragen (app/admin/umfragen/aktionen.ts)
  "Diese Stelle gibt es nicht.": "This survey point doesn't exist.",
  // Feedback (app/admin/feedback/aktionen.ts)
  "Dieses Feedback gibt es nicht mehr.": "This feedback no longer exists.",
  "Status: Neu.": "Status: New.",
  "Status: In Arbeit.": "Status: In progress.",
  "Status: Erledigt.": "Status: Done.",
  "Bitte eine Antwort schreiben.": "Please write a reply.",
  "Antwort ungültig.": "Invalid reply.",
  "Antwort gespeichert und per Mail verschickt.": "Reply saved and sent by email.",
  "Antwort gespeichert (steht im Postfach der Person).": "Reply saved (it's in the person's inbox).",
  // Meldungen (app/admin/meldungen/aktionen.ts)
  "Diese Meldung gibt es nicht mehr.": "This report no longer exists.",
  "Wieder offen.": "Open again.",
  ...Object.fromEntries(
    Object.entries(MELDUNG_ENTSCHEIDUNG).flatMap(([de, en]) => Object.entries(MELDUNG_PERSON).map(([dePerson, enPerson]) => [de + dePerson, en + enPerson])),
  ),
  // Material & Videos (app/admin/aktionen.ts, angezeigt in app/admin/material/*)
  "Bitte eine ganze Zahl (MB).": "Please enter a whole number (MB).",
  "Bitte eine ganze Zahl (Seiten).": "Please enter a whole number (pages).",
  "Preis ungültig.": "Invalid price.",
  "Bitte eine Auswahl für Videos treffen.": "Please choose an option for videos.",
  "Es gibt nichts mehr zu verkleinern.": "There's nothing left to shrink.",
  // Prüfungen (app/admin/aktionen.ts, angezeigt in app/admin/pruefungen/PruefungFormular.tsx)
  "Diese Klasse gibt es nicht.": "This class doesn't exist.",
  "Bitte eine Art auswählen.": "Please choose a type.",
  "Bitte einen Titel eingeben (höchstens 80 Zeichen).": "Please enter a title (max. 80 characters).",
  "Bitte ein gültiges Datum wählen.": "Please choose a valid date.",
  "Die Notiz ist zu lang (höchstens 500 Zeichen).": "The note is too long (max. 500 characters).",
  "Bitte prüfe deine Eingaben.": "Please check what you entered.",
  "Bitte ein Fach auswählen.": "Please choose a subject.",
  "Diese Prüfung gibt es nicht mehr.": "This exam no longer exists.",
  // Vorschläge (app/admin/aktionen.ts, lib/vorschlaege.ts)
  "Übernommen – gilt jetzt für alle.": "Applied. It now counts for everyone.",
  "Diesen Vorschlag gibt es nicht mehr.": "This suggestion no longer exists.",
};

/** Meldungen mit wechselnden Teilen: Muster → Ersetzung ($1 …) */
export const MUSTER: [RegExp, string][] = [
  // Medienablage
  [/^Zusammengelegt – unter 1 MB frei geworden\.$/, "Merged. Less than 1 MB freed."],
  [/^Zusammengelegt – (\d+) MB frei geworden\.$/, "Merged. $1 MB freed."],
  // KI-Prüflauf
  [/^(\d+) von (\d+) in Ordnung · (.+)$/, "$1 of $2 OK · $3"],
  // Stimmen
  [/^(\d+) Stimmen gefunden\.$/, "$1 voices found."],
  // Umfragen (Name der Stelle bleibt Deutsch)
  [/^„(.+)“ ist jetzt an\.$/, "“$1” is now on."],
  [/^„(.+)“ ist jetzt aus\.$/, "“$1” is now off."],
  // Material & Videos
  [/^Videos: mindestens (\d+) MB\.$/, "Videos: at least $1 MB."],
  [/^Videos: höchstens (\d+) MB\.$/, "Videos: at most $1 MB."],
  [/^Dateien \(Schüler\): mindestens (\d+) MB\.$/, "Files (students): at least $1 MB."],
  [/^Dateien \(Schüler\): höchstens (\d+) MB\.$/, "Files (students): at most $1 MB."],
  [/^Dateien \(Lehrkräfte\): mindestens (\d+) MB\.$/, "Files (teachers): at least $1 MB."],
  [/^Dateien \(Lehrkräfte\): höchstens (\d+) MB\.$/, "Files (teachers): at most $1 MB."],
  [/^Seiten: mindestens (\d+)\.$/, "Pages: at least $1."],
  [/^Seiten: höchstens (\d+)\.$/, "Pages: at most $1."],
  [/^1 Datei wird im Hintergrund verkleinert – eine nach der anderen\. Den Stand siehst du in der Mediathek\.$/, "1 file is being shrunk in the background. You can see the progress in the media library."],
  [/^(\d+) Dateien werden im Hintergrund verkleinert – eine nach der anderen\. Den Stand siehst du in der Mediathek\.$/, "$1 files are being shrunk in the background, one after the other. You can see the progress in the media library."],
  // Prüfungen (Titel und Fach bleiben, wie sie sind)
  [/^Gespeichert: (.+) \((.+)\) für 1 Klasse mit 1 Thema\.$/, "Saved: $1 ($2) for 1 class with 1 topic."],
  [/^Gespeichert: (.+) \((.+)\) für 1 Klasse mit (\d+) Themen\.$/, "Saved: $1 ($2) for 1 class with $3 topics."],
  [/^Gespeichert: (.+) \((.+)\) für (\d+) Klassen mit 1 Thema\.$/, "Saved: $1 ($2) for $3 classes with 1 topic."],
  [/^Gespeichert: (.+) \((.+)\) für (\d+) Klassen mit (\d+) Themen\.$/, "Saved: $1 ($2) for $3 classes with $4 topics."],
  [/^Gespeichert: (.+) \((.+)\) mit 1 Thema\.$/, "Saved: $1 ($2) with 1 topic."],
  [/^Gespeichert: (.+) \((.+)\) mit (\d+) Themen\.$/, "Saved: $1 ($2) with $3 topics."],
];
