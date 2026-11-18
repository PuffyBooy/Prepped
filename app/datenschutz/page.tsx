import type { Metadata } from "next";
import { mailBereit, mailKonfigLesen } from "@/lib/mail";
import Link from "next/link";
import { chatAufbewahrungLesen } from "@/lib/einstellungen";
import { betreiberLesen, DATENSCHUTZ_STAND, kiAnbieterLesen, PLATZHALTER } from "@/lib/rechtliches";
import { podcastsBereit } from "@/lib/stimme";
import { datumKurz } from "@/lib/zeit";

export const metadata: Metadata = { title: "Datenschutz" };

/**
 * Datenschutzerklärung (Art. 13 DSGVO). Öffentlich, also auch ohne Login lesbar.
 * Werte wie Löschfristen kommen direkt aus der Konfiguration, damit Text und Wirklichkeit gleich bleiben.
 */
export default async function DatenschutzSeite() {
  const [b, ki, mailAn, mk] = await Promise.all([betreiberLesen(), kiAnbieterLesen(), mailBereit(), mailKonfigLesen()]);
  const mailHost = mk.host;
  const [chatTage, podcastsAn] = await Promise.all([chatAufbewahrungLesen(), podcastsBereit()]);

  return (
    <main className="seite rechtstext">
      <header className="stapel" style={{ gap: 8 }}>
        <span className="tag">Datenschutz</span>
        <h1>Datenschutzerklärung</h1>
        <p className="lead">Was Prepped speichert, wofür und wie lange.</p>
        <p className="leise klein">Stand: {datumKurz(DATENSCHUTZ_STAND)}</p>
      </header>

      <section className="panel merke-kasten">
        <h2>Kurz gesagt</h2>
        <ul>
          <li>Wir speichern nur, was die Lernseite braucht. Keine Werbung, keine fremden Analyse-Dienste, keine Daten an Google. Besuche zählen wir nur, wenn du es erlaubst – und nur auf unserem Server.</li>
          <li>
            Lernkarten und abgehakte Punkte bleiben <b>nur in deinem Browser</b>. Auf dem Server liegen nur deine eigenen Übungssets, deine Ergebnisse
            dort und dein Fehlerheft – sehen kannst nur du sie, auch Lehrkräfte nicht.
          </li>
          <li>
            Wenn du den <b>KI-Tutor</b> fragst, geht deine Frage an {ki.name}.
            {ki.usa ? " Dafür fragen wir dich vorher um deine Einwilligung." : ""} Schreib dort keine Namen oder persönlichen Daten hinein.
          </li>
          <li>Tutor-Gespräche werden nach {chatTage} Tagen ohne neue Nachricht automatisch gelöscht. Du kannst sie jederzeit selbst löschen.</li>
          <li>Unter „Mein Konto“ kannst du alle deine Daten herunterladen und dein Konto löschen.</li>
        </ul>
      </section>

      <section className="stapel">
        <h2>1. Wer ist verantwortlich?</h2>
        <p>
          <b>{b.name ?? PLATZHALTER}</b>
          {b.beschreibung ? ` (${b.beschreibung})` : ""}
          <br />
          {b.adresse ?? PLATZHALTER}
          <br />
          E-Mail: <span className="mono">{b.email ?? PLATZHALTER}</span>
        </p>
        <p className="leise klein">
          Für alle Fragen zum Datenschutz und um deine Rechte geltend zu machen, schreib an diese Adresse. Ein Datenschutzbeauftragter ist nicht
          bestellt.
        </p>
      </section>

      <section className="stapel">
        <h2>2. Welche Daten, wofür und wie lange?</h2>
        <div className="tabelle-wrap">
          <table>
            <thead>
              <tr>
                <th>Daten</th>
                <th>Wofür</th>
                <th>Rechtsgrundlage</th>
                <th>Wie lange</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Konto: Benutzername, E-Mail-Adresse (und ob sie bestätigt ist), Passwort (nur als sicherer Hash), Rolle, Zeitpunkt der Registrierung und des letzten Logins</td>
                <td>Anmelden, Lernseite nutzen</td>
                <td>Art. 6 Abs. 1 lit. b DSGVO (Nutzung der Lernseite)</td>
                <td>bis du das Konto löschst oder es gelöscht wird</td>
              </tr>
              <tr>
                <td>Login-Sitzung: Sitzungs-Cookie, IP-Adresse und Browser-Kennung der Sitzung</td>
                <td>eingeloggt bleiben, Missbrauch erkennen</td>
                <td>Art. 6 Abs. 1 lit. b und f DSGVO (Sicherheit)</td>
                <td>bis zum Abmelden; nach 14 Tagen ohne Besuch abgelaufen, spätestens 60 Tage nach dem Anmelden (Admin: 7 Tage)</td>
              </tr>
              <tr>
                <td>Fehlgeschlagene Anmeldeversuche (Benutzername, IP-Adresse)</td>
                <td>Schutz gegen Passwort-Raten</td>
                <td>Art. 6 Abs. 1 lit. f DSGVO</td>
                <td>nur im Arbeitsspeicher, wenige Minuten</td>
              </tr>
              <tr>
                <td>Fragen an den KI-Tutor und die Antworten, Titel des Gesprächs, Vermerk „mit Foto“ (Fotos selbst werden nicht gespeichert)</td>
                <td>Gespräche später weiterlesen</td>
                <td>Art. 6 Abs. 1 lit. a DSGVO (Einwilligung)</td>
                <td>{chatTage} Tage nach der letzten Nachricht, oder bis du sie löschst</td>
              </tr>
              <tr>
                <td>Anzahl der Tutor-Fragen pro Tag (mit Tokenverbrauch)</td>
                <td>Tageslimit, Kosten im Blick behalten</td>
                <td>Art. 6 Abs. 1 lit. f DSGVO</td>
                <td>mit Personenbezug 30 Tage, danach nur noch ohne Personenbezug</td>
              </tr>
              <tr>
                <td>Seitenaufrufe (welcher Lernbereich wann geöffnet wurde)</td>
                <td>sehen, welche Inhalte genutzt werden</td>
                <td>Art. 6 Abs. 1 lit. f DSGVO</td>
                <td>mit Personenbezug 30 Tage, danach nur noch ohne Personenbezug</td>
              </tr>
              <tr>
                <td>Was du selbst einträgst: Wünsche, Fragen an die Lehrkraft, hochgeladene Mitschriften (Dateien, mit Kurs, Status und Rückmeldung der Lehrkraft)</td>
                <td>Stoff wünschen, Fragen stellen, Mitschriften an die Lehrkraft schicken</td>
                <td>Art. 6 Abs. 1 lit. b DSGVO</td>
                <td>bis sie erledigt und gelöscht werden oder du dein Konto löschst</td>
              </tr>
              <tr>
                <td>Klassen: in welcher Klasse du bist (Schüler oder Lehrkraft), ob die Lehrkraft deinen Account angelegt hat</td>
                <td>Aufgabenblätter der richtigen Klasse zeigen</td>
                <td>Art. 6 Abs. 1 lit. b DSGVO, an Schulen lit. e i. V. m. dem Schulrecht</td>
                <td>bis du aus der Klasse genommen wirst, die Klasse gelöscht wird oder du dein Konto löschst</td>
              </tr>
              <tr>
                <td>Abgaben: welche Beispiele eines Aufgabenblatts du abgehakt hast (mit Zeitpunkt, „verspätet“), deine Fragen und Kommentare dazu, und Fotos/PDFs deiner Ausarbeitung, falls du welche hochlädst</td>
                <td>Überblick für dich und deine Lehrkraft, wer welche Beispiele hat und wo es Fragen gibt</td>
                <td>Art. 6 Abs. 1 lit. b DSGVO, an Schulen lit. e i. V. m. dem Schulrecht</td>
                <td>bis das Blatt oder die Klasse gelöscht wird, du aus der Klasse genommen wirst oder dein Konto löschst</td>
              </tr>
              <tr>
                <td>Welche Erinnerungs-Mail an dich ging (Art, Prüfung bzw. Blatt, Zeitpunkt) und welche du abbestellt hast</td>
                <td>keine Erinnerung doppelt schicken, deine Wahl beachten</td>
                <td>Art. 6 Abs. 1 lit. b bzw. f DSGVO</td>
                <td>Versand 60 Tage, Abbestellung bis du sie änderst oder dein Konto löschst</td>
              </tr>
              <tr>
                <td>Einladungen: E-Mail-Adresse der eingeladenen Person (falls die Einladung per Mail verschickt wird), Rolle, Klasse, Gültigkeit</td>
                <td>Einladungslink zuschicken, sehen, ob er genutzt wurde</td>
                <td>Art. 6 Abs. 1 lit. b bzw. f DSGVO</td>
                <td>bis 30 Tage nach Ablauf der Einladung</td>
              </tr>
              <tr>
                <td>Lehrkräfte: Material (Dateien, Videos, Links), Lernseiten aus dem Baukasten, KI-Aufträge zum Seitenbau und deren Kosten</td>
                <td>Lernstoff erstellen, Monatsbudget für die KI einhalten</td>
                <td>Art. 6 Abs. 1 lit. b bzw. f DSGVO</td>
                <td>Material und Seiten bis zum Löschen; KI-Aufträge 30 Tage, Kosten 13 Monate</td>
              </tr>
              <tr>
                <td>Schüler:innen: eigene Übungssets (Thema, gewünschte Übungsarten, die Aufgaben), Ergebnisse im Prüfungsmodus (richtig, gesamt, Note, Dauer), Fehlerheft (falsch beantwortete Aufgaben mit deiner Antwort)</td>
                <td>Üben, Fehler gezielt wiederholen. Nur du siehst diese Daten, auch Lehrkräfte und der Admin in der Oberfläche nicht</td>
                <td>Art. 6 Abs. 1 lit. b DSGVO</td>
                <td>bis du sie löschst oder dein Konto löschst; Erledigtes im Fehlerheft bleibt, bis du es entfernst</td>
              </tr>
              <tr>
                <td>Podcasts zu Themen: Skript und Audiodatei, wer ihn erstellt hat; Kosten pro Anfrage</td>
                <td>Lernstoff zum Anhören, Monatsbudget für die KI einhalten</td>
                <td>Art. 6 Abs. 1 lit. b bzw. f DSGVO</td>
                <td>bis eine Lehrkraft den Podcast löscht oder neu erzeugt; Kosten 13 Monate</td>
              </tr>
              <tr>
                <td>Kalender-Abo: geheimer Link (falls du einen erstellst), wann er zuletzt abgerufen wurde</td>
                <td>Prüfungen und Abgabefristen in deinem Kalender</td>
                <td>Art. 6 Abs. 1 lit. b DSGVO</td>
                <td>bis du das Abo ausschaltest oder dein Konto löschst</td>
              </tr>
              <tr>
                <td>Mitteilungen der Lehrkräfte an ihre Kurse</td>
                <td>Hinweise an den Kurs (auf Wunsch auch per Mail)</td>
                <td>Art. 6 Abs. 1 lit. b bzw. e DSGVO</td>
                <td>bis die Lehrkraft sie löscht oder der Kurs gelöscht wird</td>
              </tr>
              <tr>
                <td>Einwilligung in den KI-Tutor (Zeitpunkt, Fassung)</td>
                <td>nachweisen, dass du eingewilligt hast</td>
                <td>Art. 6 Abs. 1 lit. c DSGVO i. V. m. Art. 7 Abs. 1 DSGVO</td>
                <td>bis zum Widerruf bzw. zur Kontolöschung</td>
              </tr>
              <tr>
                <td>Anfragen über das Formular auf der Startseite: Schule, Ort, Name, Rolle, E-Mail, Nachricht</td>
                <td>Anfrage beantworten, Kontakt mit der Schule</td>
                <td>Art. 6 Abs. 1 lit. b DSGVO (vorvertragliche Anfrage) bzw. lit. f</td>
                <td>bis die Anfrage erledigt ist, höchstens 12 Monate</td>
              </tr>
              <tr>
                <td>E-Mails, die Prepped an dich schickt (Empfänger, Betreff, Inhalt, Zeitpunkt, ob zugestellt)</td>
                <td>Willkommen, Bestätigung, Passwort vergessen, Hinweise zu deinem Account, Einladungen, Erinnerungen an Prüfungen und Abgaben (abbestellbar unter „Mein Konto“)</td>
                <td>Art. 6 Abs. 1 lit. b DSGVO</td>
                <td>30 Tage</td>
              </tr>
              <tr>
                <td>Protokoll: wichtige Vorgänge (z. B. Anmeldung, Passwort- oder Rollenänderung, Einladungen) mit Zeitpunkt, Benutzername und gekürzter IP-Adresse</td>
                <td>Sicherheit, Fehlersuche, nachvollziehen, wer was geändert hat</td>
                <td>Art. 6 Abs. 1 lit. f DSGVO</td>
                <td>1 Jahr</td>
              </tr>
              <tr>
                <td>Sicherungskopien (Backups) aller oben genannten Daten</td>
                <td>Wiederherstellung nach einem Fehler</td>
                <td>Art. 6 Abs. 1 lit. f DSGVO</td>
                <td>14 Tage</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="leise klein">
          Wer was sieht: Deine Tutor-Gespräche siehst nur du, auch der Admin nicht. Der Admin sieht Benutzernamen, Login-Zeitpunkte, die Zahl der
          Seitenaufrufe und Tutor-Fragen, Wünsche, Fragen an die Lehrkraft und hochgeladene Mitschriften. Deine Lehrkraft sieht in ihren
          Klassen deinen Benutzernamen, den letzten Login und deine Abgaben, Fragen und Kommentare zu ihren Aufgabenblättern sowie Mitschriften,
          die du an ihren Kurs schickst, aber nicht deine Tutor-Gespräche. Zur Hilfe bei Problemen kann der Admin Prepped kurz „so sehen wie du“
          (nur ansehen, nichts ändern, höchstens 30 Minuten); das wird protokolliert. Deine Tutor-Gespräche sieht er dabei nicht.
        </p>
      </section>

      <section className="stapel">
        <h2>3. KI-Tutor{ki.usa ? " und Übermittlung in die USA" : ""}</h2>
        <p>
          Der Tutor ist eine künstliche Intelligenz, kein Mensch. Wenn du ihm eine Frage stellst, werden deine Frage, der bisherige Verlauf des
          Gesprächs, ein mitgeschicktes Foto und der Text des Lernbereichs an <b>{ki.name}</b> geschickt. Dein Benutzername und dein Name werden
          nicht mitgeschickt.
        </p>
        {ki.usa ? (
          <p>
            Anthropic sitzt in den <b>USA</b>. Die Übermittlung ist durch die EU-Standardvertragsklauseln (Art. 46 Abs. 2 lit. c DSGVO) im
            Auftragsverarbeitungsvertrag von Anthropic abgesichert. Trotzdem können US-Behörden unter Umständen auf Daten zugreifen, und du hast dort
            nicht dieselben Rechtsschutzmöglichkeiten wie in der EU. Deshalb nutzen wir den Tutor nur mit deiner <b>Einwilligung</b>, die du vor
            der ersten Frage gibst und jederzeit unter „Mein Konto“ widerrufen kannst. Ohne Einwilligung funktioniert alles andere ganz normal.
          </p>
        ) : (
          <p>Die Verarbeitung findet in Rechenzentren in der EU statt.</p>
        )}
        <p>
          Laut Anthropic werden Anfragen über die Programmierschnittstelle <b>nicht zum Trainieren</b> der KI verwendet und nach spätestens 30
          Tagen gelöscht; nur bei Verstößen gegen die Nutzungsregeln (z. B. Missbrauch) können sie länger aufbewahrt werden. Antworten der KI
          können falsch sein. Sie bewertet dich nicht und vergibt keine Noten.
        </p>
        <p>
          <b>Seitenbau für Lehrkräfte:</b> Lehrkräfte können ihr Material (z. B. Arbeitsblätter, Mitschriften) an {ki.name} schicken, damit die KI
          daraus Lernseiten baut. Dabei werden keine Benutzernamen mitgeschickt. Bitte lade deshalb in Mitschriften keine Namen oder Fotos von
          Personen hoch.
        </p>
        <p>
          <b>Übungen:</b> Bei Aufgaben „In eigenen Worten“ geht deine Antwort zusammen mit der Frage und der Musterlösung an {ki.name}, damit die KI
          sie bewertet – das zählt wie eine Tutor-Frage und braucht dieselbe Einwilligung. Für eigene Übungssets geht nur der Lernstoff des Themas
          an {ki.name}, keine Daten von dir.
        </p>
        <p>
          <b>Podcasts:</b> Die KI schreibt aus dem Lernstoff ein Gespräch; gesprochen wird es mit künstlichen Stimmen von <b>ElevenLabs</b>
          (ElevenLabs Inc., USA). An ElevenLabs geht <b>nur dieser Skript-Text</b> – kein Name, kein Benutzername, keine Antworten von dir. Der
          fertige Podcast liegt auf unserem Server und gilt für alle, die das Thema sehen dürfen.
        </p>
      </section>

      <section className="stapel">
        <h2 id="cookies">4. Cookies und Speicher im Browser</h2>
        <p>
          <b>Immer</b> (technisch nötig, ohne Einwilligung nach § 165 Abs. 3 TKG 2021):
        </p>
        <ul>
          <li>
            <span className="mono">better-auth.session_token</span> – hält dich eingeloggt (für JavaScript nicht lesbar, nur über HTTPS); läuft nach 14 Tagen ohne Besuch ab, spätestens 60 Tage nach dem Anmelden.
          </li>
          <li>
            <span className="mono">farbmodus</span> – hell oder dunkel, falls du es umstellst.
          </li>
          <li>
            <span className="mono">prepped_cookies</span> – deine Auswahl im Cookie-Banner, 12 Monate.
          </li>
          <li>
            Nur beim Admin während „Als Nutzer ansehen“ (höchstens 30 Minuten): <span className="mono">better-auth.admin_session</span> und{" "}
            <span className="mono">prepped_ansicht</span>.
          </li>
        </ul>
        <p>
          <b>Nur mit deiner Einwilligung</b> (Cookie-Banner; ändern jederzeit über „Cookies“ unten auf jeder Seite):
        </p>
        <ul>
          <li>
            <b>Statistik:</b> Wir zählen, welche Seiten wie oft besucht werden und von welcher Website jemand kommt. Dafür setzen wir{" "}
            <span className="mono">prepped_besucher</span> (eine Zufallszahl, 12 Monate). Gespeichert werden Seite, Tag, Gerätetyp (Handy/Computer)
            und die vorherige Website – keine IP-Adresse, kein Name. Alles bleibt auf unserem Server und wird nach 14 Monaten gelöscht.
            Rechtsgrundlage: Einwilligung (Art. 6 Abs. 1 lit. a DSGVO).
          </li>
          <li>
            <b>Schneller laden:</b> Ein Service Worker speichert Schriften, Formel-Dateien und Programmteile auf deinem Gerät, damit Seiten schneller
            laden. Es werden keine Daten an uns geschickt. Ziehst du die Einwilligung zurück, wird der Speicher gelöscht.
          </li>
        </ul>
        <p>
          Außerdem im Speicher deines Browsers (localStorage), nur bei dir und nicht an uns geschickt: Fortschritt der Checkliste, Merkzettel, die Größe
          des Tutor-Fensters und Einstellungen der Lernseiten. Du löschst sie, indem du die Website-Daten im Browser löschst.
        </p>
        <p>
          <b>Schutz vor Bots:</b> Beim Anmelden, Registrieren und in anderen offenen Formularen löst dein Browser kurz eine
          Rechenaufgabe, die unser eigener Server stellt und prüft. Dafür wird kein Cookie gesetzt und nichts an Dritte geschickt.
        </p>
        <p>Es gibt keine Werbe-Cookies und keine eingebundenen Dienste von Dritten. Schriften und Formeln kommen von unserem eigenen Server.</p>
        <p>
          <b>Demo zum Ausprobieren:</b> Wer unter „Demo“ startet, bekommt ein Beispielkonto mit erfundenen Namen (Sitzungs-Cookie wie oben). Es
          werden keine Angaben über dich gespeichert, und nach 2 Stunden – oder beim Klick auf „Demo beenden“ – wird alles gelöscht.
        </p>
        <p>
          <b>Vorlesen:</b> Die Funktion „Vorlesen“ nutzt die Sprachausgabe deines Geräts bzw. Browsers. Der Text wird dabei nicht an uns oder an
          einen anderen Dienst geschickt (manche Browser verwenden dafür eigene Online-Stimmen ihres Herstellers).
        </p>
        <p>
          <b>Videos von YouTube oder Vimeo:</b> Manche Lernseiten enthalten solche Videos. Sie werden erst geladen, wenn du auf „Abspielen“
          klickst. Erst dann wird eine Verbindung zu YouTube (über youtube-nocookie.com) bzw. Vimeo aufgebaut, und deine IP-Adresse und
          Browserdaten gehen an diesen Anbieter (USA). Ohne Klick wird nichts übertragen.
        </p>
        <p>
          <b>Links zu anderen Seiten:</b> Lehrkräfte können Links einfügen (z. B. zu GoodNotes, GeoGebra oder Wikipedia). Sie öffnen sich in
          einem neuen Fenster; erst dann besuchst du die andere Seite, und dort gilt deren Datenschutzerklärung.
        </p>
      </section>

      <section className="stapel">
        <h2>5. Wer verarbeitet Daten in unserem Auftrag?</h2>
        <ul>
          <li>
            <b>Server (Hosting):</b> {b.hosting ?? PLATZHALTER}
          </li>
          <li>
            <b>KI-Tutor:</b> {ki.name}
          </li>
          {podcastsAn && (
            <li>
              <b>Stimmen für Podcasts:</b> ElevenLabs Inc., USA (bekommt nur den Skript-Text aus dem Lernstoff)
            </li>
          )}
          {mailAn && (
            <li>
              <b>E-Mail-Versand</b> (Benachrichtigungen an den Admin, Einladungen): über den Mailserver{" "}
              <span className="mono">{mailHost}</span> unseres E-Mail-Anbieters
            </li>
          )}
        </ul>
        <p>Mit allen bestehen Verträge zur Auftragsverarbeitung (Art. 28 DSGVO). Andere Empfänger gibt es nicht; wir verkaufen keine Daten.</p>
      </section>

      <section className="stapel">
        <h2>6. Sicherheit</h2>
        <p>
          Verbindung nur verschlüsselt (HTTPS), Passwörter nur als Argon2-Hash, Schutz gegen Passwort-Raten, Datenbank nicht aus dem Internet
          erreichbar, automatische Sicherheitsupdates, regelmäßige Backups.
        </p>
      </section>

      <section className="stapel">
        <h2>7. Deine Rechte</h2>
        <p>Du hast das Recht auf:</p>
        <ul>
          <li>
            <b>Auskunft</b> und eine <b>Kopie</b> deiner Daten. Am schnellsten über <Link href="/konto">Mein Konto</Link> → „Meine Daten
            herunterladen“.
          </li>
          <li>
            <b>Löschung</b>: <Link href="/konto">Mein Konto</Link> → „Konto löschen“. Tutor-Gespräche kannst du auch einzeln löschen.
          </li>
          <li>
            <b>Berichtigung</b>, <b>Einschränkung</b> der Verarbeitung, <b>Datenübertragbarkeit</b> und <b>Widerspruch</b> gegen Verarbeitungen
            nach Art. 6 Abs. 1 lit. f DSGVO.
          </li>
          <li>
            <b>Widerruf</b> deiner Einwilligung in den KI-Tutor, jederzeit unter <Link href="/konto">Mein Konto</Link>. Was bis dahin passiert ist,
            bleibt rechtmäßig.
          </li>
        </ul>
        <p>
          Wenn du meinst, dass wir deine Daten nicht richtig verarbeiten, kannst du dich bei der <b>Österreichischen Datenschutzbehörde</b>{" "}
          beschweren: Barichgasse 40–42, 1030 Wien, <span className="mono">dsb@dsb.gv.at</span>, www.dsb.gv.at.
        </p>
      </section>

      <section className="stapel">
        <h2>8. Kinder und Jugendliche</h2>
        <p>
          In Österreich darf man ab 14 Jahren selbst in die Datenverarbeitung einwilligen (§ 4 Abs. 4 DSG). Wenn du jünger bist, brauchen wir für
          den KI-Tutor die Einwilligung deiner Eltern. Bitte nutze den Tutor dann erst, wenn sie zugestimmt haben.
        </p>
      </section>

      <section className="stapel">
        <h2>9. Änderungen</h2>
        <p>
          Wenn sich etwas Wesentliches ändert, zum Beispiel der KI-Anbieter, passen wir diese Seite an. Betrifft die Änderung den KI-Tutor, fragen
          wir dich vor der nächsten Frage erneut um deine Einwilligung.
        </p>
        <p className="leise klein">
          Siehe auch: <Link href="/impressum">Impressum</Link>
        </p>
      </section>
    </main>
  );
}
