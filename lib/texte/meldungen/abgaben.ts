/** Meldungen auf Englisch, Bereich „abgaben“ (siehe ./index.ts): genau gleicher deutscher Text → Englisch */
export const EN: Record<string, string> = {
  // Abgaben (app/abgaben/aktionen.ts, lib/abgaben.ts)
  "Dieses Blatt gibt es für dich nicht.": "This sheet isn't available to you.",
  "Frage zurückgezogen.": "Question withdrawn.",
  "Frage gespeichert.": "Question saved.",
  "Kommentar gespeichert.": "Comment saved.",
  "Diese Datei gibt es nicht.": "This file doesn't exist.",
  "Die Frist ist vorbei, das Blatt ist gesperrt.": "The deadline has passed, so the sheet is locked.",
  "Dieses Beispiel gibt es auf dem Blatt nicht.": "This exercise isn't on the sheet.",
  "Konnte nicht gespeichert werden.": "Couldn't be saved.",
  // Datei-Abgabe (app/api/hochladen/abgabe, lib/abgaben.ts, lib/hochladen.ts, lib/browser/hochladen.ts)
  "Bitte eine Datei auswählen.": "Please choose a file.",
  "Bitte eine Datei auswählen (diese ist leer).": "Please choose a file (this one is empty).",
  "Bei diesem Blatt gibt es keine Datei-Abgabe.": "This sheet doesn't take file uploads.",
  "Ungültiger Dateiname.": "Invalid file name.",
  "Teilen in der Gruppe geht nur mit eigenen Mitschriften. Bitte bestätige, dass die Datei keine Fotos oder Kopien aus Schulbüchern, Arbeitsheften oder fremden Arbeitsblättern enthält – solche Unterlagen lädst du besser unter „+ Hochladen“ nur für dich hoch.":
    "Sharing in the group only works with your own notes. Please confirm that the file doesn't contain photos or copies from textbooks, workbooks or other people's worksheets – it's better to upload those under “+ Upload” just for yourself.",
  "Nur Fotos (JPG, PNG, HEIC, WebP) oder PDF.": "Only photos (JPG, PNG, HEIC, WebP) or PDF.",
  "Die Datei ist zu groß für den Webserver.": "The file is too big for the web server.",
  "Zu viele Uploads auf einmal. Bitte kurz warten und nochmal versuchen.": "Too many uploads at once. Please wait a moment and try again.",
  "Der Server ist gerade beschäftigt oder startet neu. Bitte in einer Minute nochmal versuchen.":
    "The server is busy or restarting. Please try again in a minute.",
  "Bitte melde dich neu an (die Anmeldung ist abgelaufen).": "Please log in again (your login has expired).",
  "Keine Verbindung. Bitte prüfe das Internet und versuch es nochmal.": "No connection. Please check your internet and try again.",
  "Die Verbindung bricht immer wieder ab. Später nochmal dieselbe Datei wählen – es geht dann an derselben Stelle weiter.":
    "The connection keeps dropping. Choose the same file again later and it will carry on where it stopped.",
  "Speichern hat nicht geklappt. Bitte später nochmal versuchen.": "Saving didn't work. Please try again later.",
  // Freunde einladen (app/freunde/aktionen.ts)
  "Diese Farbe gibt es nicht.": "This colour doesn't exist.",
  "Die Rahmenfarbe schaltest du mit 3 echten Einladungen frei.": "You unlock the frame colour with 3 real invites.",
  // Postfach (lib/postfach.ts): Einträge für Schüler:innen
  "Antwort auf dein Feedback": "Reply to your feedback",
  "Antwort auf deine Meldung": "Reply to your report",
  "Deine Frage ist geklärt": "Your question has been answered",
  "Dein Wunsch ist erledigt": "Your request has been dealt with",
  "Deine Mitschrift wurde angenommen": "Your notes were accepted",
  "Deine Mitschrift wurde nicht angenommen": "Your notes were not accepted",
};

/** Meldungen mit wechselnden Teilen: Muster → Ersetzung ($1 …) */
export const MUSTER: [RegExp, string][] = [
  // Abgaben
  [/^„(.+)“ ist hochgeladen\.$/, "“$1” has been uploaded."],
  [/^Die Datei ist zu groß \(höchstens (\d+) MB\)\.$/, "The file is too big (max. $1 MB)."],
  [/^Das Hochladen hat nicht geklappt \(Fehler (\d+)\)\. Bitte nochmal versuchen\.$/, "The upload didn't work (error $1). Please try again."],
  // Plus-Guthaben (lib/einladen-programm.ts, Grund)
  [/^Eingeladen von @(.+)$/, "Invited by @$1"],
  [/^Stufe (\d+): 1 echte Einladung$/, "Level $1: 1 real invite"],
  [/^Stufe (\d+): (\d+) echte Einladungen$/, "Level $1: $2 real invites"],
  // Postfach (lib/postfach.ts)
  [/^Einladung in die Gruppe (.+)$/, "Invite to the group $1"],
  [/^@(\S+) hat dich eingeladen\. Annehmen oder ablehnen unter Gruppen\.$/, "@$1 invited you. Accept or decline under Groups."],
  [/^Du bist eingeladen\. Annehmen oder ablehnen unter Gruppen\.$/, "You've been invited. Accept or decline under Groups."],
  [/^(.+) endet bald$/, "$1 ends soon"],
  [/^(.+) · noch abschließen$/, "$1 · just needs finishing"],
  [/^(.+) · noch 1 Beispiele$/, "$1 · 1 exercise left"],
  [/^(.+) · noch (\d+) Beispiele$/, "$1 · $2 exercises left"],
];
