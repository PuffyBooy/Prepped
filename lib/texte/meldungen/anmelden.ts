/** Meldungen auf Englisch, Bereich „anmelden“ (siehe ./index.ts): genau gleicher deutscher Text → Englisch */
export const EN: Record<string, string> = {
  // app/login/aktionen.ts, LoginFormular
  "Bitte gib deinen Benutzernamen oder deine E-Mail-Adresse ein.": "Please enter your username or email address.",
  "Bitte gib die 6 Ziffern aus der Mail ein.": "Please enter the 6 digits from the email.",
  "Der Code stimmt nicht. Schau nochmal in die Mail.": "That code isn't right. Check the email again.",
  "Der Code ist abgelaufen. Hol dir einfach einen neuen.": "The code has expired. Just get a new one.",
  "Zu oft falsch. Dieser Code gilt nicht mehr, hol dir einen neuen.": "Too many wrong tries. This code no longer works, get a new one.",
  "Dein Account ist gesperrt.": "Your account is blocked.",
  // lib/botschutz.ts
  "Die Sicherheitsprüfung hat nicht geklappt. Bitte lade die Seite neu und versuch es nochmal.":
    "The security check didn't work. Please reload the page and try again.",
  "Die Seite war zu lange offen. Bitte nochmal absenden.": "The page was open for too long. Please send it again.",
  // lib/versuchsbremse.ts (warteText)
  "Zu viele Anfragen. Bitte gleich nochmal.": "Too many requests. Please try again in a moment.",
  // lib/auth.ts (Better Auth)
  "Dein Konto ist bei Sacré Coeur – du wirst dorthin weitergeleitet.": "Your account is at Sacré Coeur. We're sending you there.",
  "Diese Anmeldung ist gerade nicht möglich.": "This way of signing in isn't available right now.",
  "Neue Konten gehen gerade nur mit einem Code.": "New accounts currently need a code.",
  "Dein Account ist gesperrt. Wende dich an den Admin.": "Your account is blocked. Please contact the admin.",
  // lib/sozial-fehler.ts (Google/Apple)
  "Neue Konten gehen gerade nur mit einem Code von deiner Lehrkraft oder Schule. Registrier dich damit – Google kannst du danach im Konto unter Sicherheit verbinden.":
    "New accounts currently need a code from your teacher or school. Sign up with it, then you can connect Google in your account under Security.",
  "Es gibt schon ein Konto mit dieser Mail-Adresse. Melde dich zuerst wie gewohnt an und verbinde Google dann im Konto unter „Anmeldung & Sicherheit“.":
    "There's already an account with this email address. Sign in the usual way first, then connect Google in your account under “Sign-in & security”.",
  "Der Anbieter hat uns keine E-Mail-Adresse geschickt. Bitte melde dich anders an.": "The provider didn't send us an email address. Please sign in another way.",
  "Abgebrochen. Du kannst es jederzeit nochmal versuchen.": "Cancelled. You can try again any time.",
  "Anmelden über den Anbieter hat nicht geklappt. Bitte versuch es nochmal oder melde dich anders an.":
    "Signing in with the provider didn't work. Please try again or sign in another way.",

  // app/registrieren/aktionen.ts
  "Zu viele Versuche. Bitte warte 15 Minuten.": "Too many attempts. Please wait 15 minutes.",
  "Bitte prüfe deine Eingaben.": "Please check what you entered.",
  "Bitte eine gültige E-Mail-Adresse angeben.": "Please enter a valid email address.",
  "Bitte gib deinen Vornamen ein.": "Please enter your first name.",
  "Vorname: bitte nur Buchstaben.": "First name: letters only, please.",
  "Bitte gib deinen Nachnamen ein.": "Please enter your last name.",
  "Nachname: bitte nur Buchstaben.": "Last name: letters only, please.",
  "Der Code ist zu lang.": "The code is too long.",
  "Bitte setz den Haken: Ohne dein OK zu den Nutzungsbedingungen können wir dein Konto nicht anlegen.": "Please tick the box: we can't create your account without your OK to the terms of use.",
  "Die beiden Passwörter sind nicht gleich.": "The two passwords don't match.",
  "Bitte beantworte noch die Frage, ob du mindestens 14 Jahre alt bist.": "Please answer the question whether you're at least 14 years old.",
  "E-Mail deiner Eltern: Bitte eine gültige E-Mail-Adresse angeben.": "Your parents' email: Please enter a valid email address.",
  "E-Mail deiner Eltern: Das ist deine eigene Adresse. Bitte die E-Mail-Adresse deiner Eltern eintragen.":
    "Your parents' email: That's your own address. Please enter your parents' email address.",
  "Mit dieser E-Mail-Adresse gibt es schon einen Account. Passwort vergessen? Dann über „Passwort vergessen“ ein neues festlegen.":
    "There's already an account with this email address. Forgotten your password? Set a new one with “Forgot password”.",
  "Bitte wähle zuerst deine Schule aus – der Schul-Code gehört zu ihr.": "Please choose your school first. The school code belongs to it.",
  "Bitte gib den Code von deiner Lehrkraft oder Schule ein.": "Please enter the code from your teacher or school.",
  "Dieser Einladungslink ist nicht mehr gültig. Bitte frag nach einem neuen.": "This invitation link is no longer valid. Please ask for a new one.",
  "Der Code stimmt nicht.": "That code isn't right.",
  "Das Passwort ist zu kurz oder zu lang.": "The password is too short or too long.",
  "Das hat nicht geklappt. Versuch es bitte nochmal.": "That didn't work. Please try again.",
  // lib/benutzername.ts
  "Diesen Benutzernamen gibt es schon. Nimm bitte einen anderen.": "That username is already taken. Please pick another one.",
  "Dieser Benutzername ist gerade reserviert (jemand hat ihn vor Kurzem abgelegt). Nimm bitte einen anderen.":
    "This username is reserved right now (someone stopped using it recently). Please pick another one.",
  "Benutzername: 3–30 Zeichen, nur a–z, 0–9, Punkt, Unterstrich oder Bindestrich.":
    "Username: 3 to 30 characters, only a–z, 0–9, full stop, underscore or hyphen.",
  // lib/namenspruefung.ts
  "Namen wie „admin“, „lehrer“ oder „prepped“ sind für das Team und Lehrkräfte reserviert. Nimm bitte einen anderen.":
    "Names like “admin”, “lehrer” or “prepped” are reserved for the team and teachers. Please pick another one.",
  "Dieser Name passt leider nicht zu Prepped. Nimm bitte einen anderen.": "Sorry, this name doesn't fit Prepped. Please pick another one.",
  "Bitte gib deinen echten Namen ein. Falls das wirklich dein Name ist, schreib uns kurz über „Feedback“ – wir schalten ihn frei.":
    "Please enter your real name. If this really is your name, send us a quick note via “Feedback” and we'll approve it.",
  // lib/schulwahl.ts
  "Diese Schule gibt es nicht. Bitte wähle sie nochmal aus der Liste.": "This school doesn't exist. Please choose it again from the list.",
  "Diese Schule gibt es laut Schulverzeichnis nicht mehr.": "According to the school directory, this school no longer exists.",
  "Der Schul-Code stimmt nicht.": "The school code isn't right.",

  // app/registrieren/bestaetigen/aktionen.ts
  "Bitte gib den 6-stelligen Code aus der Mail ein.": "Please enter the 6-digit code from the email.",
  "Der Code ist abgelaufen. Hol dir einen neuen.": "The code has expired. Get a new one.",
  "Trag zuerst im Konto eine E-Mail-Adresse ein.": "First add an email address in your account.",
  "Deine E-Mail-Adresse ist schon bestätigt.": "Your email address is already confirmed.",
  "Der E-Mail-Versand ist gerade nicht eingerichtet. Sag dem Admin Bescheid.": "Sending emails isn't set up right now. Please tell the admin.",
  "Das hat nicht geklappt. Versuch es bitte gleich nochmal.": "That didn't work. Please try again in a moment.",

  // app/passwort-vergessen/aktionen.ts
  "Bitte Benutzername oder E-Mail-Adresse eingeben.": "Please enter your username or email address.",
  "Bitte einen gültigen Benutzernamen oder eine E-Mail-Adresse eingeben.": "Please enter a valid username or email address.",
  "Wenn es diesen Account mit einer E-Mail-Adresse gibt, ist jetzt eine Mail mit einem Link unterwegs (1 Stunde gültig). Schau auch im Spam-Ordner nach.":
    "If this account exists and has an email address, an email with a link is on its way (valid for 1 hour). Check your spam folder too.",
  // app/passwort-neu/aktionen.ts
  "Der Link ist ungültig. Fordere unter „Passwort vergessen“ einen neuen an.": "The link isn't valid. Request a new one under “Forgot password”.",
  "Das Passwort ist zu lang.": "The password is too long.",
  "Der Link ist abgelaufen oder wurde schon benutzt. Fordere unter „Passwort vergessen“ einen neuen an.":
    "The link has expired or has already been used. Request a new one under “Forgot password”.",

  // app/fast-fertig/aktionen.ts
  "Das geht nur direkt nach dem Anmelden mit Google oder Apple.": "This only works straight after signing in with Google or Apple.",
  "Bitte bestätige den Hinweis zur Statistik und die Datenschutzerklärung.": "Please confirm the note about statistics and the privacy policy.",
  "Dein Benutzername ist schon gespeichert. Lade die Seite neu.": "Your username is already saved. Reload the page.",

  // app/einladung/aktionen.ts
  "Dieser Einladungslink ist nicht mehr gültig.": "This invitation link is no longer valid.",
  "In der Demo geht das nicht – an eurer Schule schon.": "This doesn't work in the demo, but it will at your school.",

  // app/konto/eltern-aktionen.ts und lib/eltern.ts (components/ElternBereich.tsx)
  "Das brauchst du nicht.": "You don't need this.",
  "Danke! Du kannst die KI-Funktionen nutzen.": "Thanks! You can use the AI features.",
  "Danke! Für die KI-Funktionen brauchen wir noch die Zustimmung deiner Eltern.": "Thanks! For the AI features we still need your parents' consent.",
  "Die Zustimmung ist zurückgenommen. Die KI-Funktionen sind wieder gesperrt.": "Consent has been withdrawn. The AI features are blocked again.",
  "Das ist deine eigene Adresse. Bitte die E-Mail-Adresse deiner Eltern eintragen.": "That's your own address. Please enter your parents' email address.",
  "Deine Eltern haben schon zugestimmt.": "Your parents have already given consent.",
  "Der Mail-Versand ist gerade nicht eingerichtet. Bitte sag deiner Lehrkraft Bescheid.": "Sending emails isn't set up right now. Please tell your teacher.",
  "Heute sind schon genug Mails an deine Eltern gegangen. Morgen geht es wieder.": "Enough emails have gone to your parents today. You can send another one tomorrow.",
  "Die Mail konnte nicht verschickt werden. Bitte versuch es später nochmal.": "The email couldn't be sent. Please try again later.",
  "Du hast angegeben, dass du unter 14 bist. Das kannst du nicht selbst ändern, solange deine Eltern nicht zugestimmt haben. Bist du inzwischen 14? Dann bitte deine Eltern, über den Link in ihrer Mail zuzustimmen, oder sag deiner Lehrkraft Bescheid – sie kann uns bitten, die Angabe zu ändern.":
    "You said you are under 14. You can't change this yourself as long as your parents haven't given consent. Are you 14 now? Then ask your parents to give consent via the link in their email, or tell your teacher – they can ask us to change it.",

  // lib/eltern.ts kiSperreStreng (Hochladen, Gruppen-Upload, Lernen tiefer …)
  "Diese KI-Funktion ist erst ab 14 oder mit Zustimmung deiner Eltern da. Gib unter Mein Konto → Alter und Eltern an, ob du mindestens 14 bist – sonst können deine Eltern dort zustimmen.":
    "This AI feature is only available from age 14 or with your parents' consent. Say under My account → Age and parents whether you're at least 14 – otherwise your parents can give consent there.",

  // lib/funktion-pflicht.ts (components/Abgeschaltet.tsx)
  "Diese Funktion ist gerade abgeschaltet. Bitte versuch es später nochmal.": "This feature is switched off right now. Please try again later.",
};

/** Meldungen mit wechselnden Teilen: Muster → Ersetzung ($1 …) */
export const MUSTER: [RegExp, string][] = [
  [/^Zu viele Anfragen\. Bitte in (\d+) Minuten nochmal\.$/, "Too many requests. Please try again in $1 minutes."],
  [/^Zu viele falsche Versuche\. Bitte warte (\d+) Minuten\.$/, "Too many wrong attempts. Please wait $1 minutes."],
  [/^Du kannst in (\d+) Sekunden einen neuen Code anfordern\.$/, "You can request a new code in $1 seconds."],
  [/^Bitte warte noch (\d+) Sekunden\.$/, "Please wait another $1 seconds."],
  [/^Neuer Code ist unterwegs\. Er gilt (\d+) Minuten\.$/, "A new code is on its way. It's valid for $1 minutes."],
  [/^Das Passwort braucht mindestens (\d+) Zeichen\.$/, "Your password needs at least $1 characters."],
  [
    /^Zu ähnlich zu (.+), der ist schon vergeben\. Punkt, Unterstrich und Bindestrich zählen gleich\.$/,
    "Too similar to $1, which is already taken. Full stops, underscores and hyphens count as the same.",
  ],
  [/^Die Mail ist gerade erst verschickt worden\. Eine neue geht in 1 Minute\.$/, "The email has only just been sent. You can send a new one in 1 minute."],
  [/^Die Mail ist gerade erst verschickt worden\. Eine neue geht in (\d+) Minuten\.$/, "The email has only just been sent. You can send a new one in $1 minutes."],
];
