# E-Mail für Prepped einrichten

Prepped verschickt Mails über ein ganz normales Postfach deiner Domain (SMTP). Damit bekommst du Benachrichtigungen
(neue Registrierung, Schul-Anfrage, angenommene Einladung …) und kannst Einladungslinks direkt per Mail an Lehrkräfte schicken.
Ohne Einrichtung läuft alles weiter, nur ohne Mails.

## Die 5 Adressen

| Adresse | Wofür | Wer liest sie |
|---|---|---|
| **hallo@prepped.at** | Öffentlicher Kontakt: im Impressum, auf der Startseite und als **Antwortadresse** aller automatischen Mails. Wenn jemand auf eine Prepped-Mail antwortet, landet es hier. | du, regelmäßig |
| **noreply@prepped.at** | **Absender** der automatischen Mails. Prepped meldet sich mit diesem Postfach am Mailserver an. Wird nur zum Senden benutzt. | niemand (Autoresponder: „Bitte an hallo@prepped.at schreiben“) |
| **admin@prepped.at** | **Benachrichtigungen an dich**: neue Registrierungen, Anfragen, Einladungen. Auch gut für Konten bei Oracle, GitHub, Let's Encrypt usw. Steht nirgends öffentlich. | du |
| **datenschutz@prepped.at** | Datenschutz-Anfragen (Auskunft, Löschung, Widerruf). Wirkt seriös und ist für Schulen ein Pluspunkt. Kann einfach eine **Weiterleitung** an hallo@ sein. | du (über Weiterleitung) |
| **schulen@prepped.at** | Für Schulen und Lehrkräfte: Kooperationen, Fragen von Lehrkräften, Rückmeldungen auf Einladungen. Trennt „Geschäftliches“ vom Alltag. Auch das kann vorerst eine Weiterleitung sein. | du |

Echte Postfächer brauchst du eigentlich nur drei: **hallo@**, **noreply@** und **admin@**. Die anderen beiden können
Weiterleitungen sein. So bleibt mehr Platz, falls später jemand mithilft (z. B. bekommt dann eine zweite Person schulen@).

## 1. Postfächer anlegen (World4You)

1. Im World4You-Kundenbereich die Domain **prepped.at** öffnen → **E-Mail** → **Postfach anlegen**.
2. Anlegen: `hallo@prepped.at`, `noreply@prepped.at`, `admin@prepped.at`, jeweils mit einem langen, eigenen Passwort.
3. `datenschutz@` und `schulen@` als **Weiterleitung** (Alias) auf `hallo@prepped.at` anlegen.
4. Bei `noreply@` eine Abwesenheitsnotiz einschalten: „Diese Adresse wird nicht gelesen. Bitte schreib an hallo@prepped.at.“
5. Unter den E-Mail-Einstellungen nachsehen, wie der **Postausgangsserver (SMTP)** heißt. Bei World4You ist das
   normalerweise `smtp.world4you.com`, Port **587** mit STARTTLS (oder 465 mit SSL). Benutzername ist die volle Adresse.

> Die Domain zeigt mit dem A-Eintrag auf deinen Oracle-Server, die **MX-Einträge** (für E-Mail) müssen aber weiter auf
> World4You zeigen. Daran nichts ändern, wenn du die Domain auf den Server umgestellt hast.

## 2. Zugangsdaten auf den Server

Am Server in `~/SacreLernen/.env` eintragen (mit `nano .env`):

```
SMTP_HOST=smtp.world4you.com
SMTP_PORT=587
SMTP_SECURE=
SMTP_USER=noreply@prepped.at
SMTP_PASS=das-passwort-von-noreply
MAIL_ABSENDER="Prepped <noreply@prepped.at>"
MAIL_ANTWORT_AN=hallo@prepped.at
MAIL_ADMIN=admin@prepped.at
```

Danach `bash scripts/deploy.sh` (oder warten, bis das Auto-Update das nächste Mal läuft: Es übernimmt die .env nur bei einem neuen
Stand, also hier besser selbst `deploy.sh` ausführen).

Bei Port 465 stattdessen `SMTP_PORT=465` und `SMTP_SECURE=true`. Oracle Cloud sperrt nur Port 25 nach außen, 587 und 465 gehen.

## 3. Im Admin-Bereich

*Admin → Einstellungen → E-Mail*:

- **Schicken an**: `admin@prepped.at` (steht schon drin, wenn `MAIL_ADMIN` gesetzt ist)
- Häkchen setzen, wofür du eine Mail willst. Standard: neue Registrierung, Schul-Anfrage, Einladung angenommen.
- **Test-Mail schicken** drücken. Kommt nichts an: Spam-Ordner prüfen, dann die Fehlermeldung neben dem Knopf lesen
  (meist falsches Passwort oder falscher SMTP-Host).

Unter *Admin → Impressum & Datenschutz* bei „E-Mail für Anfragen“ `hallo@prepped.at` eintragen
(oder `datenschutz@prepped.at`, wenn du die Weiterleitung angelegt hast).

## 4. Damit die Mails nicht im Spam landen

Im DNS von prepped.at (World4You → Domain → DNS) prüfen bzw. ergänzen:

| Typ | Name | Wert | Wozu |
|---|---|---|---|
| TXT | `@` | `v=spf1 include:<der SPF-Eintrag von World4You> -all` | sagt: World4You darf für prepped.at Mails schicken. Meist schon automatisch da; World4You nennt den genauen Wert in der Hilfe. |
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:admin@prepped.at` | Grundschutz gegen gefälschte Absender. Später `p=quarantine`. |
| DKIM | (laut World4You) | im Kundenbereich unter E-Mail einschalten, falls angeboten | digitale Unterschrift jeder Mail |

Zum Prüfen: auf https://www.mail-tester.com eine Adresse holen, im Admin-Bereich kurz als Empfänger eintragen und
die Test-Mail dorthin schicken. 9/10 oder besser ist gut.

## Was Prepped wann verschickt

| Mail | An | Wann |
|---|---|---|
| Neue Registrierung | Admin | jemand registriert sich mit Klassen-Code |
| Einladung angenommen | Admin | jemand registriert sich über einen Einladungslink oder nimmt ihn an |
| Neue Schul-Anfrage | Admin (Antworten gehen direkt an die anfragende Person) | Formular auf der Startseite |
| Neuer Stoff-Wunsch / neue Mitschrift | Admin | nur wenn eingeschaltet |
| Einladung | die eingeladene Person | du erstellst unter *Admin → Einladungen* eine Einladung mit E-Mail-Adresse |
| Test-Mail | Admin | Knopf in den Einstellungen |

Schüler-Accounts haben keine E-Mail-Adresse (nur Benutzername), Prepped schreibt Schülern also nie.
