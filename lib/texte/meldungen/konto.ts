/** Meldungen auf Englisch, Bereich „konto“ (siehe ./index.ts): genau gleicher deutscher Text → Englisch */
export const EN: Record<string, string> = {
  // app/konto/konto-aktionen.ts
  "Diesen Avatar gibt es so nicht. Bitte nochmal wählen.": "That avatar doesn't exist. Please choose again.",
  "Avatar gespeichert.": "Avatar saved.",
  "Wieder Initialen.": "Back to initials.",
  "Zu viele Versuche. Bitte warte 15 Minuten.": "Too many attempts. Please wait 15 minutes.",
  "Gespeichert.": "Saved.",
  "Beim „Als Nutzer ansehen“ kann kein Code eingelöst werden.": "You can't redeem a code while viewing as this user.",
  // app/konto/aktionen.ts
  "Bitte tippe zur Bestätigung genau deinen Benutzernamen ein.": "To confirm, please type your username exactly.",
  "Dein Konto und deine Daten sind gelöscht.": "Your account and your data have been deleted.",
  "Zu oft geändert. Bitte versuch es in einer Stunde nochmal.": "Changed too often. Please try again in an hour.",
  "Bitte eine gültige E-Mail-Adresse angeben.": "Please enter a valid email address.",
  "Das ist schon deine Adresse.": "That's already your address.",
  "Diese E-Mail-Adresse gehört schon zu einem anderen Account.": "This email address already belongs to another account.",
  "Trag zuerst eine E-Mail-Adresse ein.": "Add an email address first.",
  "Schon mehrmals geschickt. Bitte warte eine Stunde und schau im Spam-Ordner nach.": "Already sent several times. Please wait an hour and check your spam folder.",
  "Der E-Mail-Versand ist gerade nicht eingerichtet. Sag dem Admin Bescheid.": "Sending emails isn't set up right now. Please tell the admin.",
  "Bitte Vor- und Nachname eintragen.": "Please enter your first and last name.",
  "Höchstens 60 Zeichen.": "60 characters at most.",
  "Bitte nur Buchstaben (auch Bindestrich, Apostroph, Leerzeichen).": "Letters only, please (hyphens, apostrophes and spaces are fine too).",
  // app/konto/schul-aktionen.ts
  "Bitte such zuerst deine Schule und wähle sie aus.": "Please search for your school and select it first.",
  "An dieser Schule bist du schon. Bestätigen kannst du sie oben mit „Code eingeben“.": "You're already at this school. You can confirm it above with “Enter code”.",
  "Zu viele Versuche mit Schul-Codes. Bitte warte eine Stunde.": "Too many attempts with school codes. Please wait an hour.",
  "Hinzugefügt. Bestätigen kannst du die Schule mit dem Schul-Code oder deiner Schul-Mail-Adresse.": "Added. You can confirm the school with the school code or your school email address.",
  "Bitte gib den Schul-Code ein.": "Please enter the school code.",
  "An dieser Schule bist du nicht.": "You're not at this school.",
  "Bestätigt.": "Confirmed.",
  "Hauptschule geändert.": "Main school changed.",
  "Schule verlassen.": "You've left the school.",
  // lib/schulen.ts (schuleBeitreten)
  "Diese Schule gibt es nicht.": "This school doesn't exist.",
  "Diese Schule gibt es laut Schulverzeichnis nicht mehr.": "According to the school directory, this school no longer exists.",
  "Der Schul-Code stimmt nicht.": "That school code isn't right.",
  // app/konto/geraete-aktionen.ts
  "Beim „Als Nutzer ansehen“ können keine Geräte abgemeldet werden.": "You can't log out devices while viewing as this user.",
  "Dieses Gerät gibt es nicht mehr – oder es ist das, mit dem du gerade da bist.": "This device no longer exists, or it's the one you're using right now.",
  "Das Gerät ist abgemeldet.": "The device has been logged out.",
  "Du bist nicht mehr angemeldet. Bitte melde dich neu an.": "You're no longer logged in. Please log in again.",
  "Du warst sonst nirgends angemeldet.": "You weren't logged in anywhere else.",
  "1 anderes Gerät ist abgemeldet.": "1 other device has been logged out.",
  // app/konto/lernen-aktionen.ts, umfragen-aktionen.ts
  "Deine Gruppen sehen wieder, welche Themen du lernst.": "Your groups can see which topics you're learning again.",
  "Deine Gruppen sehen nicht mehr, was du lernst.": "Your groups can no longer see what you're learning.",
  "Wir fragen dich nicht mehr.": "We won't ask you any more.",
  // app/konto/klassen-puls-aktionen.ts
  "Der Klassen-Puls ist wieder an – du zählst auch wieder mit.": "The class pulse is on again – you're counted again too.",
  "Klassen-Puls aus: Du siehst ihn nicht mehr und wirst auch nicht mitgezählt.": "Class pulse off: you won't see it and won't be counted either.",
  "Ab und zu kommt wieder eine kurze Frage.": "Now and then you'll get a quick question again.",
  // app/konto/wochenziel-aktionen.ts
  "Das Wochenziel ist hier nicht verfügbar.": "The weekly goal isn't available here.",
  // app/konto/eltern-aktionen.ts
  "Das brauchst du nicht.": "You don't need this.",
  "Danke! Du kannst die KI-Funktionen nutzen.": "Thanks! You can use the AI features.",
  "Danke! Für die KI-Funktionen brauchen wir noch die Zustimmung deiner Eltern.": "Thanks! For the AI features we still need your parents' consent.",
  "Die Zustimmung ist zurückgenommen. Die KI-Funktionen sind wieder gesperrt.": "Consent has been withdrawn. The AI features are locked again.",
  // lib/plaene.ts (codeEinloesen)
  "Bitte gib den ganzen Code ein.": "Please enter the whole code.",
  "Diesen Code gibt es nicht. Bitte prüf die Schreibweise.": "That code doesn't exist. Please check the spelling.",
  "Dieser Code ist abgelaufen.": "This code has expired.",
  "Dieser Code wurde schon zu oft eingelöst.": "This code has already been redeemed too many times.",
  "Diesen Code hast du schon eingelöst.": "You've already redeemed this code.",
  "Der Plan zu diesem Code ist gerade nicht verfügbar.": "The plan for this code isn't available right now.",
  // lib/gruppen.ts (mitCodeBeitreten)
  "Diesen Code gibt es nicht. Schau nochmal genau (z. B. ABCD-EFGH).": "That code doesn't exist. Have another close look (e.g. ABCD-EFGH).",
  // lib/benutzername.ts, lib/namenspruefung.ts (Benutzername ändern, Name)
  "Das ist schon dein Benutzername.": "That's already your username.",
  "Diesen Benutzernamen gibt es schon. Nimm bitte einen anderen.": "That username is already taken. Please choose another one.",
  "Dieser Benutzername ist gerade reserviert (jemand hat ihn vor Kurzem abgelegt). Nimm bitte einen anderen.":
    "This username is reserved right now (someone gave it up recently). Please choose another one.",
  "Benutzername: 3–30 Zeichen, nur a–z, 0–9, Punkt, Unterstrich oder Bindestrich.": "Username: 3 to 30 characters, only a–z, 0–9, full stop, underscore or hyphen.",
  "Namen wie „admin“, „lehrer“ oder „prepped“ sind für das Team und Lehrkräfte reserviert. Nimm bitte einen anderen.":
    "Names like “admin”, “lehrer” or “prepped” are reserved for the team and teachers. Please choose another one.",
  "Dieser Name passt leider nicht zu Prepped. Nimm bitte einen anderen.": "Sorry, that name doesn't fit Prepped. Please choose another one.",
  "Bitte gib deinen echten Namen ein. Falls das wirklich dein Name ist, schreib uns kurz über „Feedback“ – wir schalten ihn frei.":
    "Please enter your real name. If that really is your name, send us a quick note via “Feedback” and we'll approve it.",
  // lib/session.ts demoSperre, lib/fehler.ts
  "In der Demo geht das nicht – an eurer Schule schon.": "That doesn't work in the demo, but it will at your school.",
};

/** Meldungen mit wechselnden Teilen: Muster → Ersetzung ($1 …) */
export const MUSTER: [RegExp, string][] = [
  [/^Dein Benutzername ist jetzt @(.+)\. Melde dich ab sofort damit an\.$/, "Your username is now @$1. Use it to log in from now on."],
  [/^Hinzugefügt und bestätigt \(per Schul-Mail-Adresse\)\.$/, "Added and confirmed (by school email address)."],
  [/^Hinzugefügt und bestätigt \(per Schul-Code\)\.$/, "Added and confirmed (by school code)."],
  [/^Hinzugefügt und bestätigt \(durch eine Lehrkraft\)\.$/, "Added and confirmed (by a teacher)."],
  [/^Hinzugefügt und bestätigt \(durch den Admin\)\.$/, "Added and confirmed (by the admin)."],
  [/^(\d+) andere Geräte sind abgemeldet\.$/, "$1 other devices have been logged out."],
  [/^Gespeichert\. Wir haben dir eine Bestätigungs-Mail an (.+) geschickt\.$/, "Saved. We've sent a confirmation email to $1."],
  [/^Mail an (.+) ist unterwegs\.$/, "An email to $1 is on its way."],
  [/^Eingelöst! Du hast jetzt (.+) bis (\d+)\.(\d+)\.(\d+)\.$/, "Redeemed! You now have $1 until $2/$3/$4."],
  [/^Du bist jetzt in der Gruppe (.+)\.$/, "You're now in the group $1."],
  [/^Du bist jetzt in der Klasse (.+)\.$/, "You're now in the class $1."],
  [/^Du kannst deinen Benutzernamen nur einmal in (\d+) Tagen ändern\. Wieder ab (.+)\.$/, "You can only change your username once every $1 days. Next possible on $2."],
  [/^Zu ähnlich zu (.+), der ist schon vergeben\. Punkt, Unterstrich und Bindestrich zählen gleich\.$/, "Too similar to $1, which is already taken. Full stops, underscores and hyphens count as the same."],
  [/^Zu viele Anfragen\. Bitte in (\d+) Minuten nochmal\.$/, "Too many requests. Please try again in $1 minutes."],
  [/^Zu viele Anfragen\. Bitte gleich nochmal\.$/, "Too many requests. Please try again in a moment."],
  [/^Das hat nicht geklappt\. Bitte versuch es nochmal\. \(Fehler-Nr\. (.+)\)$/, "That didn't work. Please try again. (Error no. $1)"],
];
