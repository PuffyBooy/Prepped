/** Meldungen auf Englisch, Bereich „baukasten“ (siehe ./index.ts): genau gleicher deutscher Text → Englisch */
export const EN: Record<string, string> = {
  // Baukasten (app/baukasten/[seite]/aktionen.ts, modus-aktionen.ts)
  "Diese Seite gehört nicht dir.": "This page isn't yours.",
  "Gespeichert.": "Saved.",
  "Originaldateien (Fotos, PDFs, z. B. aus Schulbüchern) kommen nicht auf geteilte Lernseiten – dort steht nur, was die KI daraus gemacht hat. Nimm deine Datei stattdessen für „KI aus Material“.":
    "Original files (photos, PDFs, e.g. from textbooks) don't go on shared study pages – only what the AI made from them. Use your file for “AI from material” instead.",
  "Der gewählte Block ist nicht gültig.": "The selected block isn't valid.",
  "Dieses Material gehört nicht dir.": "This material isn't yours.",
  "Bitte beschreibe kurz, was die KI tun soll.": "Please briefly describe what the AI should do.",
  "Bitte beschreibe kurz, was die KI mit der Seite tun soll.": "Please briefly describe what the AI should do with the page.",
  "Die Seite hat ungültige Bausteine – bitte zuerst speichern und neu laden.": "The page has invalid blocks. Please save first and reload.",
  "Die Seite ist noch leer – zuerst etwas daraufschreiben.": "The page is still empty. Write something on it first.",
  "Schreib zuerst ein paar Wörter zum Thema oder etwas Text auf die Seite.": "First write a few words about the topic or some text on the page.",
  "Keine Verbindung zum Server.": "No connection to the server.",
  // KI im Baukasten (lib/baukasten/ki.ts, lib/baukasten-schueler.ts, lib/ki-bau.ts)
  "Die Seite ist zu groß, um sie auf einmal mit der KI zu überarbeiten. Wähle einen Abschnitt (Baustein) aus und nutze „KI für diesen Baustein“.":
    "The page is too big to revise with the AI in one go. Select a section (block) and use “AI for this block”.",
  "Diesen Block kann die KI nicht bearbeiten (Bilder, Videos, Dateien und Links bleiben, wie sie sind).":
    "The AI can't edit this block (images, videos, files and links stay as they are).",
  "Bitte zuerst Material auswählen.": "Please choose material first.",
  "Die KI hat keine Bausteine geliefert. Bitte nochmal versuchen.": "The AI didn't return any blocks. Please try again.",
  "Die KI ist gerade nicht erreichbar. Bitte später nochmal versuchen.": "The AI can't be reached right now. Please try again later.",
  "Die KI hat diesen Auftrag abgelehnt.": "The AI declined this request.",
  "Die Antwort der KI war unvollständig. Bitte nochmal versuchen.": "The AI's answer was incomplete. Please try again.",
  "Die Antwort der KI passt nicht zum Format. Bitte nochmal versuchen.": "The AI's answer doesn't match the format. Please try again.",
  "Die Seite ist noch leer – zuerst etwas daraufschreiben oder „Mit KI aus Material“ bauen.":
    "The page is still empty. Write something on it first or build it “With AI from material”.",
  "Auf dieser Seite gibt es nichts, was die KI bearbeiten kann (Bilder, Videos, Dateien und Links bleiben, wie sie sind).":
    "There's nothing on this page the AI can edit (images, videos, files and links stay as they are).",
  "In der Demo ist die KI im Baukasten aus.": "The AI in the page builder is off in the demo.",
  "Die KI ist noch nicht eingerichtet (Admin → System → KI).": "The AI hasn't been set up yet (Admin → System → AI).",
  "Der Seitenbau mit KI ist ausgeschaltet.": "Building pages with AI is switched off.",
  "Eigene Übungen mit KI sind an deiner Schule ausgeschaltet.": "Your own AI exercises are switched off at your school.",
  // Freigeben, Fach-Typ (components/FreigebenKnopf.tsx, components/FachTypWahl.tsx)
  "Unbekannter Stoff.": "Unknown material.",
  "Diesen Stoff kannst du nicht zuweisen (er gehört einer anderen Lehrkraft).": "You can't assign this material (it belongs to another teacher).",
  "In der Demo geht nur der allgemeine Stoff.": "In the demo, only the general material works.",
  "Freigegeben.": "Published.",
  "Versteckt.": "Hidden.",
  "Bitte melde dich an.": "Please sign in.",
  "Dieses Fach gibt es nicht.": "This subject doesn't exist.",
  "Den Typ dieses Fachs kannst du nicht ändern.": "You can't change the type of this subject.",
  "Diese Funktion ist gerade abgeschaltet.": "This feature is switched off at the moment.",
  "Unbekannter Typ.": "Unknown type.",
};

/** Meldungen mit wechselnden Teilen: Muster → Ersetzung ($1 …) */
export const MUSTER: [RegExp, string][] = [
  [/^Speichern geht nicht: Der Link „([\s\S]+)“ ist keine gültige Adresse \(https:\/\/…\)\.$/, "Can't save: the link “$1” isn't a valid address (https://…)."],
  [/^Speichern geht nicht: ([\s\S]*)$/, "Can't save: $1"],
  [/^Fehler der KI \((.+)\)\. Bitte später nochmal versuchen\. \(Fehler-Nr\. ([^)]+)\)$/, "AI error ($1). Please try again later. (Error no. $2)"],
  [/^Du hast heute schon alle (\d+) KI-Fragen verbraucht\. Morgen geht es weiter!$/, "You've already used all $1 AI questions today. More tomorrow!"],
  [/^Dein KI-Budget für diesen Monat \((.+)\) ist aufgebraucht\. Ab dem 1\. geht es wieder\.$/, "Your AI budget for this month ($1) is used up. It starts again on the 1st."],
];
