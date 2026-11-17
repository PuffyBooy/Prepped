# E-Mail einrichten

Alles im Browser: **Admin → Einstellungen → E-Mail**. Nichts in der `.env`, kein Zugriff auf den Server nötig.

Prepped verschickt über ein ganz normales Postfach, z. B. deine eigene Adresse bei World4You.

## So geht's

1. In den E-Mail-Einstellungen deines Anbieters nachsehen, wie der **Postausgangsserver (SMTP)** heißt.
   Bei World4You normalerweise `smtp.world4you.com`, Port **587** mit STARTTLS (oder 465 mit SSL/TLS).
2. *Admin → Einstellungen → E-Mail → Zugang zum Postfach* ausfüllen:
   - **E-Mail-Versand eingeschaltet** anhaken
   - Postausgangsserver, Verschlüsselung, Port
   - Benutzername (meist die volle Adresse) und Passwort des Postfachs
   - Absender-Adresse (dieselbe Adresse) und Absender-Name (z. B. „Prepped“)
   - optional: wohin Antworten gehen sollen
   - Adresse der Seite, z. B. `https://prepped.at` (für die Links in den Mails)
3. **Zugang speichern**, dann unten **Test-Mail schicken**. Kommt nichts an: Spam-Ordner prüfen und die Fehlermeldung
   neben dem Knopf lesen (meist falsches Passwort oder falscher Server).

Das Passwort wird **verschlüsselt** in der Datenbank gespeichert (Schlüssel aus `BETTER_AUTH_SECRET`) und nie wieder angezeigt.
Leeres Passwortfeld beim Speichern = das gespeicherte bleibt.

## Was Prepped verschickt

| Mail | An | Wann |
|---|---|---|
| Willkommen + E-Mail bestätigen | neue Person | nach dem Registrieren (auch über Einladung) |
| E-Mail bestätigen | Person | nach dem Ändern der Adresse im Konto, oder „nochmal schicken“ |
| Passwort vergessen | Person | „Passwort vergessen?“ beim Login, Link 1 Stunde gültig |
| Dein Zugang | Schüler | eine Lehrkraft legt den Account an, Link zum Passwort-Festlegen (7 Tage) |
| Passwort geändert | Person | nach jeder Passwort-Änderung |
| E-Mail-Adresse geändert | bisherige Adresse | nach dem Ändern der Adresse |
| Einladung | eingeladene Person | Einladung mit E-Mail-Adresse erstellt |
| Benachrichtigungen | dich | neue Registrierung, Schul-Anfrage, Einladung angenommen (einstellbar: Wünsche, Mitschriften) |

Mails gehen über eine **Warteschlange**: gleich nach der Aktion verschickt; klappt es nicht, wird es nach 5, 10, 20 und
40 Minuten nochmal versucht. Fehlgeschlagene Mails stehen unter *Admin → Einstellungen → E-Mail → Zuletzt verschickt*
(mit „Nochmal“) und im *Protokoll*.

## Damit die Mails nicht im Spam landen

Im DNS deiner Domain (World4You → Domain → DNS) prüfen bzw. ergänzen:

| Typ | Name | Wert | Wozu |
|---|---|---|---|
| TXT | `@` | SPF-Eintrag deines Mail-Anbieters (meist schon da) | erlaubt dem Anbieter, für deine Domain zu senden |
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:<deine Adresse>` | Grundschutz gegen gefälschte Absender |
| DKIM | laut Anbieter | im Kundenbereich einschalten, falls angeboten | digitale Unterschrift jeder Mail |

Prüfen: auf https://www.mail-tester.com eine Adresse holen und die Test-Mail dorthin schicken. 9/10 oder besser ist gut.
Oracle Cloud sperrt nur Port 25 nach außen; 587 und 465 gehen.
