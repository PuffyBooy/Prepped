import { tutorSpracheBereit } from "@/lib/tutor-sprache";
import type { Metadata } from "next";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import { mailBereit, mailKonfigLesen } from "@/lib/mail";
import Link from "next/link";
import { chatAufbewahrungLesen } from "@/lib/einstellungen";
import { transkriptBereit } from "@/lib/transkript";
import { betreiberArt, betreiberLesen, DATENSCHUTZ_STAND, kiAnbieterLesen, PLATZHALTER } from "@/lib/rechtliches";
import { podcastsBereit } from "@/lib/stimme";
import { datumLang } from "@/lib/oeffentlich";
import RechtsRahmen from "@/components/oeffentlich/RechtsRahmen";

export const metadata: Metadata = oeffentlicheSeite({
  titel: "Datenschutz · Prepped",
  beschreibung: "Welche Daten Prepped verarbeitet, wofür und wie lange – mit Rechtsgrundlagen, Auftragsverarbeitern und euren Rechten nach der DSGVO.",
  pfad: "/datenschutz",
});

type Zeile = { daten: React.ReactNode; zweck: React.ReactNode; grundlage: React.ReactNode; dauer: React.ReactNode };

/** Eine Gruppe der Übersicht „Welche Daten, wofür, wie lange“ */
function Gruppe({ id, titel, zeilen }: { id: string; titel: string; zeilen: Zeile[] }) {
  return (
    <div className="stapel" style={{ gap: 8 }}>
      <h3 id={id}>{titel}</h3>
      <div className="o-tabelle">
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
            {zeilen.map((z, i) => (
              <tr key={i}>
                <td>{z.daten}</td>
                <td>{z.zweck}</td>
                <td>{z.grundlage}</td>
                <td>{z.dauer}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Die nummerierten Abschnitte (1. … 14.) – „Kurz gesagt“ steht davor ohne Nummer */
const INHALT = [
  ["verantwortlich", "Wer ist verantwortlich?"],
  ["daten", "Welche Daten, wofür und wie lange?"],
  ["sichtbar", "Wer sieht was?"],
  ["ki", "KI-Funktionen"],
  ["teams", "Microsoft Teams"],
  ["google-apple", "Anmelden mit Google oder Apple"],
  ["cookies", "Cookies und Speicher im Browser"],
  ["empfaenger", "Empfänger und Auftragsverarbeiter"],
  ["pflicht", "Musst du Daten angeben?"],
  ["automatisch", "Automatisierte Entscheidungen"],
  ["sicherheit", "Sicherheit"],
  ["rechte", "Deine Rechte"],
  ["kinder", "Kinder und Jugendliche"],
  ["aenderungen", "Änderungen"],
] as const;

/**
 * Datenschutzerklärung (Art. 13 DSGVO, DSG, § 165 TKG 2021). Öffentlich, also auch ohne Login lesbar.
 * Werte wie Löschfristen, KI-Anbieter und Dienste kommen direkt aus der Konfiguration, damit Text und Wirklichkeit gleich bleiben.
 */
export default async function DatenschutzSeite() {
  const [b, ki, mailAn, mk, chatTage, podcastsAn, transkriptAn, spracheAn] = await Promise.all([
    betreiberLesen(),
    kiAnbieterLesen(),
    mailBereit(),
    mailKonfigLesen(),
    chatAufbewahrungLesen(),
    podcastsBereit(),
    transkriptBereit(),
    tutorSpracheBereit(),
  ]);
  const schule = betreiberArt(b) === "schule";
  // An Schulen: öffentliches Interesse / Schulrecht; sonst Nutzungsvertrag
  const nutzung = schule ? "Art. 6 Abs. 1 lit. e DSGVO i. V. m. dem Schulrecht" : "Art. 6 Abs. 1 lit. b DSGVO (Nutzung von Prepped)";
  const unterricht = "Art. 6 Abs. 1 lit. b DSGVO, an Schulen lit. e i. V. m. dem Schulrecht";
  const interesse = "Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse: Sicherheit, Betrieb)";
  const einwilligung = "Art. 6 Abs. 1 lit. a DSGVO (Einwilligung)";

  return (
    <RechtsRahmen
      aktiv="datenschutz"
      titel="Datenschutzerklärung"
      lead="Was Prepped speichert, wofür, wie lange – und was du tun kannst."
      stand={datumLang(DATENSCHUTZ_STAND)}
      kurz="kurz"
      inhalt={INHALT}
    >
      <section className="o-kurz-box" id="kurz">
        <h2>Kurz gesagt</h2>
        <ul>
          <li>Wir speichern nur, was Prepped zum Lernen braucht. Keine Werbung, keine fremden Analyse-Dienste, kein Verkauf von Daten.</li>
          <li>
            Lernkarten und abgehakte Punkte bleiben <b>nur in deinem Browser</b>. Auf dem Server liegen deine eigenen Übungssets, Ergebnisse und dein
            Fehlerheft – die siehst nur du, auch Lehrkräfte nicht.
          </li>
          <li>
            Fragst du den <b>KI-Tutor</b>, geht deine Nachricht an {ki.name}
            {ki.usa ? " – dafür fragen wir dich vorher um deine Einwilligung" : ""}. Fragst du ihn nach deinen Abgaben oder Fehlern, schaut er
            dort nach und schickt auch diesen Stand mit. Dein Name wird nie mitgeschickt; schreib bitte auch selbst keine persönlichen Daten hinein.
          </li>
          <li>Tutor-Gespräche werden nach {chatTage} Tagen ohne neue Nachricht automatisch gelöscht. Du kannst sie jederzeit selbst löschen.</li>
          <li>
            Unter <Link href="/konto/daten">Mein Konto → Daten &amp; Privatsphäre</Link> kannst du alle deine Daten herunterladen und dein Konto löschen.
          </li>
        </ul>
      </section>

      <section className="stapel" id="verantwortlich">
        <h2>
          <span className="o-n">01</span>
          Wer ist verantwortlich?</h2>
        <p>
          <b>{b.name ?? PLATZHALTER}</b>
          {b.beschreibung ? ` (${b.beschreibung})` : ""}
          <br />
          {b.adresse ?? PLATZHALTER}
          <br />
          E-Mail: <span className="mono">{b.email ?? PLATZHALTER}</span>
          {b.telefon && (
            <>
              <br />
              Telefon: {b.telefon}
            </>
          )}
        </p>
        {b.dsb ? (
          <p>
            <b>Datenschutzbeauftragte:r:</b> {b.dsb}
          </p>
        ) : (
          <p className="leise klein">Ein:e Datenschutzbeauftragte:r ist nicht bestellt. Für alle Fragen zum Datenschutz schreib an die Adresse oben.</p>
        )}
      </section>

      <section className="stapel" id="daten">
        <h2>
          <span className="o-n">02</span>
          Welche Daten, wofür und wie lange?</h2>
        <p>Je nachdem, was du in Prepped machst, verarbeiten wir folgende Daten:</p>

        <Gruppe
          id="daten-konto"
          titel="Konto und Anmeldung"
          zeilen={[
            {
              daten: "Benutzername, Vor- und Nachname (falls angegeben), E-Mail-Adresse und ob sie bestätigt ist, Passwort (nur als Argon2-Hash), Rolle, feste Nutzer-Nummer, Zeitpunkt der Registrierung und des letzten Logins; welche Einführungen, Seiten-Hinweise und Neuigkeiten du schon gesehen hast",
              zweck: "Anmelden, Prepped nutzen, Lehrkräfte finden dich in ihren Klassen",
              grundlage: nutzung,
              dauer: "bis du das Konto löschst oder es gelöscht wird",
            },
            {
              daten: "Login-Sitzung: Sitzungs-Cookie, IP-Adresse und Browser-Kennung der Sitzung",
              zweck: "eingeloggt bleiben, Missbrauch erkennen",
              grundlage: interesse,
              dauer: "bis zum Abmelden; nach 14 Tagen ohne Besuch abgelaufen, spätestens 60 Tage nach dem Anmelden (Admin: 7 Tage)",
            },
            {
              daten: "Fehlgeschlagene Anmeldeversuche (Benutzername, Zeitpunkt) und ein Zähler je IP-Adresse",
              zweck: "Schutz gegen Passwort-Raten",
              grundlage: interesse,
              dauer: "bis zur nächsten erfolgreichen Anmeldung, höchstens 24 Stunden",
            },
            {
              daten: "Protokoll wichtiger Vorgänge (z. B. Anmeldung, Passwort- oder Rollenänderung, Einladungen) mit Zeitpunkt, Benutzername und gekürzter IP-Adresse",
              zweck: "Sicherheit, Fehlersuche, nachvollziehen, wer was geändert hat",
              grundlage: interesse,
              dauer: "1 Jahr",
            },
            {
              daten: "E-Mails, die Prepped an dich schickt (Empfänger, Betreff, Inhalt, Zeitpunkt, ob zugestellt) und welche Erinnerungen du abbestellt hast",
              zweck: "Bestätigung, Passwort vergessen, Einladungen, Erinnerungen an Prüfungen und Abgaben (abbestellbar unter „Mein Konto“)",
              grundlage: nutzung,
              dauer: "Mails 30 Tage, Erinnerungs-Versand 60 Tage, Abbestellung bis du sie änderst",
            },
            {
              daten: "Einladungen: E-Mail-Adresse der eingeladenen Person (falls per Mail verschickt), Rolle, Klasse, Gültigkeit",
              zweck: "Einladungslink zuschicken, sehen, ob er genutzt wurde",
              grundlage: nutzung,
              dauer: "bis 30 Tage nach Ablauf der Einladung",
            },
          ]}
        />

        <Gruppe
          id="daten-lernen"
          titel="Lernen und Üben"
          zeilen={[
            {
              daten: "Seitenaufrufe (welche Lernseite wann geöffnet wurde)",
              zweck: "„Weiterlernen“ auf der Startseite; sehen, welche Inhalte genutzt werden",
              grundlage: interesse,
              dauer: "mit Personenbezug 30 Tage, danach nur noch ohne",
            },
            {
              daten: "Eigene Übungssets (Thema, Übungsarten, Aufgaben), Ergebnisse im Prüfungsmodus (richtig, gesamt, Note, Dauer), Fehlerheft (falsch beantwortete Aufgaben mit deiner Antwort, Art des Fehlers, wie viele Tipps du gebraucht hast)",
              zweck: "Üben, Fehler gezielt wiederholen, „Deine typischen Fehler“. Nur du siehst diese Daten",
              grundlage: nutzung,
              dauer: "bis du sie oder dein Konto löschst",
            },
            {
              daten: "Texte aus Schreibaufgaben mit der Korrektur der KI (Punkte, Fehler, verbesserte Fassung)",
              zweck: "Rückmeldung zu deinem Text; deine Lehrkraft sieht Texte zu ihren Lernseiten",
              grundlage: nutzung,
              dauer: "12 Monate, oder bis du dein Konto löschst",
            },
            {
              daten: "Kalender-Abo: geheimer Link (falls du einen erstellst), letzter Abruf",
              zweck: "Prüfungen und Fristen in deinem Kalender",
              grundlage: nutzung,
              dauer: "bis du das Abo ausschaltest oder dein Konto löschst",
            },
          ]}
        />

        <Gruppe
          id="daten-unterricht"
          titel="Unterricht"
          zeilen={[
            {
              daten: "Klassen und Kurse: in welcher Klasse du bist (Schüler:in oder Lehrkraft)",
              zweck: "den richtigen Stoff, Aufgabenblätter und Prüfungen zeigen",
              grundlage: unterricht,
              dauer: "bis du aus der Klasse genommen wirst, sie gelöscht wird oder du dein Konto löschst",
            },
            {
              daten: "Abgaben: abgehakte Beispiele (mit Zeitpunkt, „verspätet“), Fragen und Kommentare dazu, hochgeladene Fotos/PDFs deiner Ausarbeitung",
              zweck: "Überblick für dich und deine Lehrkraft, wer welche Beispiele hat und wo es Fragen gibt",
              grundlage: unterricht,
              dauer: "bis das Blatt oder die Klasse gelöscht wird, du aus der Klasse genommen wirst oder dein Konto löschst",
            },
            {
              daten: "Was du selbst einträgst: Stoff-Wünsche, Fragen an die Lehrkraft, hochgeladene Mitschriften (mit Kurs, Status und Rückmeldung)",
              zweck: "Stoff wünschen, Fragen stellen, Mitschriften an die Lehrkraft schicken",
              grundlage: unterricht,
              dauer: "bis sie erledigt und gelöscht werden oder du dein Konto löschst",
            },
            {
              daten: "Mitteilungen der Lehrkräfte an ihre Kurse",
              zweck: "Hinweise an den Kurs (auf Wunsch auch per Mail)",
              grundlage: unterricht,
              dauer: "bis die Lehrkraft sie löscht oder der Kurs gelöscht wird",
            },
            {
              daten: "Lehrkräfte: Material (Dateien, Videos, Links), Lernseiten, KI-Aufträge zum Seitenbau und deren Kosten",
              zweck: "Lernstoff erstellen, Monatsbudget für die KI einhalten",
              grundlage: unterricht,
              dauer: "Material und Seiten bis zum Löschen; KI-Aufträge 30 Tage, Kosten 13 Monate",
            },
          ]}
        />

        <Gruppe
          id="daten-ki"
          titel="KI-Funktionen"
          zeilen={[
            {
              daten: "Nachrichten an den KI-Tutor und die Antworten (auch „Mündlich prüfen“ und „Erklär's mir“), Titel des Gesprächs, Vermerk „mit Foto“ – Fotos selbst werden nicht gespeichert",
              zweck: "Gespräche später weiterlesen und fortsetzen",
              grundlage: einwilligung,
              dauer: `${chatTage} Tage nach der letzten Nachricht, oder bis du sie löschst`,
            },
            {
              daten: "Einwilligung in die KI-Funktionen (Zeitpunkt, Fassung)",
              zweck: "nachweisen, dass du eingewilligt hast",
              grundlage: "Art. 6 Abs. 1 lit. c i. V. m. Art. 7 Abs. 1 DSGVO",
              dauer: "bis zum Widerruf bzw. zur Kontolöschung",
            },
            {
              daten: "Anzahl der KI-Fragen pro Tag mit Tokenverbrauch und Kosten (ohne Inhalt)",
              zweck: "Tageslimit und Monatsbudget, Kosten im Blick behalten",
              grundlage: interesse,
              dauer: "mit Personenbezug 30 Tage (Kosten 13 Monate), danach nur noch ohne",
            },
            ...(podcastsAn
              ? [
                  {
                    daten: "Podcasts zu Themen: Skript, Audiodatei, wer ihn erstellt hat",
                    zweck: "Lernstoff zum Anhören – für alle mit Zugang zum Thema",
                    grundlage: nutzung,
                    dauer: "bis eine Lehrkraft den Podcast löscht oder neu erzeugt",
                  },
                ]
              : []),
          ]}
        />

        <Gruppe
          id="daten-betrieb"
          titel="Website und Betrieb"
          zeilen={[
            {
              daten: "Anfragen über das Formular auf der Startseite: Schule, Ort, Name, Rolle, E-Mail, Nachricht",
              zweck: "Anfrage beantworten",
              grundlage: "Art. 6 Abs. 1 lit. b DSGVO (vorvertragliche Anfrage) bzw. lit. f",
              dauer: "bis die Anfrage erledigt ist, höchstens 12 Monate",
            },
            {
              daten: "Besucherstatistik: Seite, Tag, Gerätetyp, vorherige Website, Zufallskennung – keine IP-Adresse, kein Name",
              zweck: "sehen, welche Seiten genutzt werden",
              grundlage: einwilligung + " – nur wenn du im Cookie-Banner zustimmst",
              dauer: "14 Monate",
            },
            {
              daten: "Sicherungskopien (Backups) aller oben genannten Daten",
              zweck: "Wiederherstellung nach einem Fehler",
              grundlage: interesse,
              dauer: "14 Tage – gelöschte Daten verschwinden spätestens dann auch aus den Backups",
            },
          ]}
        />
      </section>

      <section className="stapel" id="sichtbar">
        <h2>
          <span className="o-n">03</span>
          Wer sieht was?</h2>
        <ul>
          <li>
            <b>Nur du:</b> deine Tutor-Gespräche, Übungssets, Ergebnisse und dein Fehlerheft – auch der Admin nicht.
          </li>
          <li>
            <b>Deine Lehrkraft</b> sieht in ihren Klassen und Kursen deinen Namen, den letzten Login, deine Abgaben, Fragen und Kommentare zu ihren
            Aufgabenblättern sowie Mitschriften, die du an ihren Kurs schickst.
          </li>
          <li>
            <b>Der Admin</b> sieht Benutzernamen, Login-Zeitpunkte, die Zahl der Seitenaufrufe und KI-Fragen, Wünsche, Fragen an die Lehrkraft und
            Mitschriften. Zur Hilfe bei Problemen kann er Prepped kurz „so sehen wie du“ (nur ansehen, höchstens 30 Minuten, wird protokolliert) –
            private Daten wie Tutor-Gespräche und Übungen sieht er auch dann nicht.
          </li>
        </ul>
      </section>

      <section className="stapel" id="ki">
        <h2>
          <span className="o-n">04</span>
          KI-Funktionen{ki.usa ? " und Übermittlung in die USA" : ""}</h2>
        <p>
          Der Tutor ist eine künstliche Intelligenz, kein Mensch. Wenn du ihm schreibst, gehen deine Nachricht, der bisherige Verlauf des Gesprächs,
          ein mitgeschicktes Foto und der passende Lernstoff an <b>{ki.name}</b>. Dein Benutzername und dein Name werden nicht mitgeschickt.
        </p>
        <p>
          Der Tutor kann außerdem <b>selbst nachschauen</b>, wenn deine Frage es braucht (z. B. „Wie viele Beispiele muss ich noch machen?“ oder
          „Was mach ich immer falsch?“). Dann gehen auch diese Daten an die KI – ohne Namen: dein <b>Stand bei den Abgaben</b> (Titel der
          Aufgabenblätter, Kurs, Frist, welche Beispiele du abgehakt hast, Bonus), Einträge aus deinem <b>Fehlerheft</b> (die häufigsten Fehlerarten
          und die neuesten offenen Aufgaben mit deiner Antwort und der richtigen Lösung) und auf Lernseiten deine <b>nächsten Prüfungstermine</b>. Was
          er nachgeschaut hat, siehst du im Chat als Zeile „✓ Hat … nachgeschaut“ mit einer Karte; die Karten werden mit dem Gespräch gespeichert.
          Abhaken kann der Tutor nicht selbst: Er kann es nur vorschlagen, abgehakt wird erst, wenn du auf „Ja, abhaken“ tippst. Titel der
          Aufgabenblätter und Kursnamen gehen so mit, wie die Lehrkraft sie geschrieben hat – steht darin ein Name (z. B. „HÜ Mag. Huber“), geht
          auch dieser mit.
        </p>
        {ki.usa ? (
          <p>
            Anthropic sitzt in den <b>USA</b>. Die Übermittlung ist durch EU-Standardvertragsklauseln (Art. 46 Abs. 2 lit. c DSGVO) im
            Auftragsverarbeitungsvertrag von Anthropic abgesichert. Trotzdem können US-Behörden unter Umständen auf Daten zugreifen, und du hast dort
            nicht dieselben Rechtsschutzmöglichkeiten wie in der EU. Deshalb nutzen wir die KI-Funktionen nur mit deiner <b>Einwilligung</b>, die du
            vor der ersten Frage gibst und jederzeit unter „Mein Konto“ widerrufen kannst. Ohne Einwilligung funktioniert alles andere ganz normal.
          </p>
        ) : (
          <p>Die Verarbeitung findet in Rechenzentren in der EU statt.</p>
        )}
        <p>
          Laut Anthropic werden Anfragen über die Programmierschnittstelle <b>nicht zum Trainieren</b> der KI verwendet und nach spätestens 30
          Tagen gelöscht; nur bei Verstößen gegen die Nutzungsregeln können sie länger aufbewahrt werden. Antworten der KI können falsch sein.
        </p>
        <ul>
          <li>
            <b>Websuche im Tutor:</b> steht etwas nicht im Lernstoff, kann der Tutor anbieten, im Internet nachzusehen. Gesucht wird{" "}
            <b>nur, wenn du auf „🔎 Im Internet suchen“ tippst</b>. Dann sucht die KI (Anthropic, mit einem Suchanbieter) mit einem kurzen Suchbegriff –
            ohne deinen Namen. Die Quellen stehen unter der Antwort. Der Admin kann die Websuche ausschalten oder auf bestimmte Seiten beschränken.
          </li>
          <li>
            <b>„Erklär&apos;s mir“ und „Mündlich prüfen“</b> sind Gespräche mit dem Tutor wie alle anderen – was du erklärst, geht an die KI und
            zählt zum Tageslimit.
          </li>
          {spracheAn && (
            <li id="spracheingabe">
              <b>Spracheingabe im Tutor (🎙, „Mündlich prüfen“ mit Stimme):</b> Nur wenn du auf das Mikrofon tippst, nimmt dein Browser auf (höchstens
              90 Sekunden). Die Aufnahme – also deine <b>Stimme</b> – geht zum Abschreiben an <b>ElevenLabs</b> (ElevenLabs Inc., USA, Speech-to-Text),
              ohne Namen oder Benutzernamen. Zurück kommt nur der Text. <b>Prepped speichert die Aufnahme nicht</b> (sie liegt nur während des Abschreibens im
              Arbeitsspeicher); gespeichert wird nur der abgeschriebene Text, wenn du ihn abschickst – wie eine getippte Frage im Gespräch. ElevenLabs
              verarbeitet die Aufnahme laut eigenen Angaben nur, um den Text zu liefern. Die Fragen liest dir die Sprachausgabe deines Geräts vor (dafür geht
              nichts an einen fremden Dienst). Grundlage ist deine Einwilligung zum KI-Tutor; die Übermittlung in die USA erfolgt auf Grundlage der
              EU-Standardvertragsklauseln bzw. des EU-US Data Privacy Framework. Du kannst jederzeit stattdessen tippen.
            </li>
          )}
          <li>
            <b>Übungen „In eigenen Worten“:</b> deine Antwort geht mit Frage und Musterlösung an die KI, damit sie sie bewertet. Das zählt wie eine
            Tutor-Frage und braucht dieselbe Einwilligung.
          </li>
          <li>
            <b>Eigene Übungssets:</b> an die KI geht nur der Lernstoff des Themas, keine Daten von dir. Bei „Gezielt üben“ und der
            „Probe-Schularbeit aus deinen Fehlern“ gehen zusätzlich die betroffenen Aufgaben aus deinem Fehlerheft mit (Aufgabe, deine Antwort, richtige Lösung) – ohne Namen.
          </li>
          <li>
            <b>Foto der Rechnung:</b> das Foto geht mit der Aufgabe an die KI, damit sie den Fehler findet. Es wird <b>nicht gespeichert</b> – weder bei
            Prepped noch dauerhaft bei der KI. Fotografier nur dein Heft, keine Personen. Zählt wie eine Tutor-Frage.
          </li>
          <li>
            <b>Schreibaufgaben:</b> dein Text geht mit Arbeitsauftrag und Kriterien an die KI. Text und Korrektur werden gespeichert, damit deine Lehrkraft sie
            sieht (12 Monate). Zählt wie eine Tutor-Frage.
          </li>
          <li>
            <b>Seitenbau für Lehrkräfte:</b> Lehrkräfte schicken ihr Material an die KI, damit sie daraus Lernseiten baut – ohne Benutzernamen.
            Bitte deshalb in Mitschriften keine Namen oder Fotos von Personen hochladen. Markiert eine Lehrkraft eine Datei als „Mitschrift aus dem
            Unterricht“, schreibt die KI sie einmal ab (auch Handschrift), damit der Tutor sie kennt.
          </li>
          {transkriptAn && (
            <li id="elevenlabs">
              <b>Videos transkribieren:</b> Lädt eine Lehrkraft ein Video hoch, wird die Tonspur (komprimiert, ohne Bild) an <b>ElevenLabs</b>{" "}
              (ElevenLabs Inc., USA, Speech-to-Text) geschickt und dort in Text mit Zeitmarken umgewandelt. Dabei wird die <b>Stimme</b> der Personen im
              Video übermittelt – meist der Lehrkraft. Name, Titel und andere Daten gehen nicht mit. Das Transkript wird in Prepped beim Video gespeichert
              (bis das Video gelöscht wird), die Lehrkraft kann es ansehen, korrigieren und löschen. Die KI verwendet es beim Seitenbau, und der Tutor kennt
              die Videos, die auf deinen Lernseiten vorkommen. Rechtsgrundlage: {unterricht}. Die Übermittlung in die USA erfolgt auf Grundlage der
              EU-Standardvertragsklauseln bzw. des EU-US Data Privacy Framework.
            </li>
          )}
          {podcastsAn && (
            <li>
              <b>Podcasts und Hörfassungen:</b> Die KI schreibt aus dem Lernstoff ein Gespräch bzw. aus einer Lernseite einen Vorlese-Text,
              gesprochen wird er mit künstlichen Stimmen von <b>ElevenLabs</b> (ElevenLabs Inc., USA). An ElevenLabs geht <b>nur dieser Skript-Text</b>{" "}
              – kein Name, kein Benutzername, keine Antworten von dir.
            </li>
          )}
        </ul>
      </section>

      <section className="stapel" id="teams">
        <h2>
          <span className="o-n">05</span>
          Microsoft Teams</h2>
        <p>
          Lehrkräfte können ein Aufgabenblatt aus Prepped als Link in eine <b>Teams-Aufgabe</b> einbinden. Dabei gibt Prepped keine Daten an
          Microsoft weiter: In Teams steht nur der Link mit der Nummer des Blatts, Titel und Anleitung, die die Lehrkraft selbst abschickt. Wer den
          Link öffnet, kommt zu Prepped und meldet sich hier an – abgehakt und hochgeladen wird in Prepped, nicht in Teams. Für die Nutzung von
          Teams selbst gilt die Datenschutzerklärung der Schule bzw. von Microsoft.
        </p>
      </section>

      <section className="stapel" id="google-apple">
        <h2>
          <span className="o-n">06</span>
          Anmelden mit Google oder Apple</h2>
        <p>
          Wo wir es anbieten, kannst du dich statt mit Passwort oder Code auch mit deinem <b>Google-</b> oder <b>Apple-Konto</b> anmelden oder
          registrieren. Das ist freiwillig; Prepped funktioniert genauso ohne. Tippst du auf „Mit Google weiter“ bzw. „Mit Apple weiter“, meldest du
          dich auf der Seite von Google bzw. Apple an. Danach schickt uns der Anbieter:
        </p>
        <ul>
          <li>eine Kennnummer deines Kontos bei Google bzw. Apple (damit wir dich beim nächsten Mal wiedererkennen),</li>
          <li>deine E-Mail-Adresse (bei Apple auf Wunsch eine Weiterleitungs-Adresse von Apple),</li>
          <li>deinen Vor- und Nachnamen, soweit du ihn freigibst.</li>
        </ul>
        <p>
          Wir speichern diese Angaben bei deinem Prepped-Konto, solange du die Verbindung nutzt. Im Konto unter „Sicherheit“ kannst du sie
          jederzeit trennen; dann löschen wir die Verbindung (dein Prepped-Konto bleibt). Wir bekommen <b>kein</b> Passwort, keine Kontakte und
          keine anderen Daten aus deinem Google- oder Apple-Konto und schreiben nichts dorthin. Rechtsgrundlage ist die Erfüllung des
          Nutzungsvertrags (Art. 6 Abs. 1 lit. b DSGVO) auf deinen Wunsch hin. Weil Google bzw. Apple die Anmeldung selbst absichert (zum Beispiel
          mit eigener Bestätigung in zwei Schritten), fragt Prepped dabei keinen zusätzlichen Code ab.
        </p>
        <p>
          Google (Google Ireland Ltd., Gordon House, Barrow Street, Dublin 4, Irland) und Apple (Apple Distribution International Ltd., Hollyhill
          Industrial Estate, Cork, Irland) sind für ihre Anmeldeseite selbst verantwortlich. Sie sehen dabei, dass du dich bei Prepped anmeldest,
          und können Daten auch in die USA übermitteln; beide sind nach dem EU-US Data Privacy Framework zertifiziert. Es gelten die
          Datenschutzerklärungen von{" "}
          <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google</a> bzw.{" "}
          <a href="https://www.apple.com/legal/privacy/" target="_blank" rel="noopener noreferrer">Apple</a>.
        </p>
      </section>

      <section className="stapel" id="cookies">
        <h2>
          <span className="o-n">07</span>
          Cookies und Speicher im Browser</h2>
        <p>
          <b>Immer</b> (technisch nötig, ohne Einwilligung nach § 165 Abs. 3 TKG 2021):
        </p>
        <ul>
          <li>
            <span className="mono">prepped.session_token</span> – hält dich eingeloggt (für JavaScript nicht lesbar, nur über HTTPS); läuft nach
            14 Tagen ohne Besuch ab, spätestens 60 Tage nach dem Anmelden.
          </li>
          <li>
            <span className="mono">farbmodus</span> – hell oder dunkel, falls du es umstellst.
          </li>
          <li>
            <span className="mono">prepped_cookies</span> – deine Auswahl im Cookie-Banner, 12 Monate.
          </li>
          <li>
            Nur beim Admin während „Als Nutzer ansehen“ (höchstens 30 Minuten): <span className="mono">prepped.admin_session</span> und{" "}
            <span className="mono">prepped_ansicht</span>.
          </li>
        </ul>
        <p>
          <b>Nur mit deiner Einwilligung</b> (Cookie-Banner; ändern jederzeit über „Cookies“ unten auf jeder Seite):
        </p>
        <ul>
          <li>
            <b>Statistik:</b> <span className="mono">prepped_besucher</span> (eine Zufallszahl, 12 Monate) – siehe „Website und Betrieb“ oben. Alles
            bleibt auf unserem Server.
          </li>
          <li>
            <b>Schneller laden:</b> Ein Service Worker speichert Schriften, Formel-Dateien und Programmteile auf deinem Gerät. Es werden keine Daten
            an uns geschickt. Ziehst du die Einwilligung zurück, wird der Speicher gelöscht.
          </li>
        </ul>
        <p>
          Außerdem im Speicher deines Browsers (localStorage/sessionStorage), nur bei dir: Fortschritt der Checkliste, Merkzettel, Größe des
          Tutor-Fensters, Einstellungen der Lernseiten und eine Frage von der Startseite, bis der Tutor sie abschickt.
        </p>
        <p>
          <b>Prepped als App:</b> Wo es für dich freigeschaltet ist, speichert ein Service Worker die Seite „Du bist offline“ und die Lernseiten,
          die du zuletzt geöffnet hast (höchstens 30), samt den nötigen Programmteilen auf deinem Gerät – damit du sie ohne Netz lesen kannst.
          Es wird nichts an uns geschickt. Beim Abmelden wird dieser Speicher gelöscht.
        </p>
        <p>
          <b>Schutz vor Bots:</b> Beim Anmelden, Registrieren und in offenen Formularen löst dein Browser kurz eine Rechenaufgabe, die unser eigener
          Server stellt und prüft – ohne Cookie, ohne Dritte.
        </p>
        <p>
          <b>Videos von YouTube oder Vimeo</b> werden erst geladen, wenn du auf „Abspielen“ klickst. Erst dann gehen deine IP-Adresse und
          Browserdaten an diesen Anbieter (USA). <b>Links zu anderen Seiten</b> öffnen sich in einem neuen Fenster; dort gilt deren
          Datenschutzerklärung. <b>Vorlesen</b> nutzt die Sprachausgabe deines Geräts (manche Browser verwenden dafür Online-Stimmen ihres
          Herstellers).
        </p>
        <p>
          <b>Demo:</b> Wer unter „Demo“ startet, bekommt ein Beispielkonto mit erfundenen Namen. Nach 2 Stunden – oder beim Klick auf „Demo
          beenden“ – wird alles gelöscht.
        </p>
      </section>

      <section className="stapel" id="empfaenger">
        <h2>
          <span className="o-n">08</span>
          Empfänger und Auftragsverarbeiter</h2>
        <p>In unserem Auftrag und nach unseren Weisungen (Art. 28 DSGVO, mit Vertrag zur Auftragsverarbeitung):</p>
        <ul>
          <li>
            <b>Server (Hosting):</b> {b.hosting ?? PLATZHALTER}
          </li>
          <li>
            <b>KI-Funktionen:</b> {ki.name}
          </li>
          {podcastsAn && (
            <li>
              <b>Stimmen für Podcasts und Hörfassungen:</b> ElevenLabs Inc., USA – bekommt nur den Skript-Text aus dem Lernstoff
            </li>
          )}
          {spracheAn && (
            <li>
              <b>Spracheingabe im Tutor:</b> ElevenLabs Inc., USA – bekommt nur die Aufnahme, wenn du aufs Mikrofon tippst; Prepped speichert sie nicht
            </li>
          )}
          {transkriptAn && (
            <li>
              <b>Transkription von Videos:</b> ElevenLabs Inc., USA – bekommt die Tonspur hochgeladener Unterrichtsvideos (Stimme), sonst nichts
            </li>
          )}
          {mailAn && (
            <li>
              <b>E-Mail-Versand:</b> über den Mailserver <span className="mono">{mk.host}</span> unseres E-Mail-Anbieters
            </li>
          )}
        </ul>
        <p>
          Eigenständig verantwortlich und nur, wenn du sie selbst aufrufst: YouTube bzw. Vimeo (beim Abspielen eines Videos), verlinkte Websites,
          Microsoft (wenn du Teams nutzt), Google bzw. Apple (wenn du dich damit anmeldest). Andere Empfänger gibt es nicht; wir verkaufen keine Daten. Behörden bekommen Daten nur, wenn ein Gesetz
          uns dazu verpflichtet.
        </p>
      </section>

      <section className="stapel" id="pflicht">
        <h2>
          <span className="o-n">09</span>
          Musst du Daten angeben?</h2>
        <p>
          Für ein Konto brauchen wir einen Benutzernamen, eine E-Mail-Adresse und ein Passwort – ohne sie geht kein Login. Alles andere ist
          freiwillig: KI-Funktionen, Fotos, Mitschriften, Statistik-Cookies. Wer sie nicht nutzt, kann Prepped trotzdem verwenden.
        </p>
      </section>

      <section className="stapel" id="automatisch">
        <h2>
          <span className="o-n">10</span>
          Automatisierte Entscheidungen</h2>
        <p>
          Es gibt keine automatisierten Entscheidungen und kein Profiling im Sinn von Art. 22 DSGVO. Wenn die KI eine Übung bewertet, ist das nur
          eine Übungshilfe für dich – Noten und alles, was im Unterricht zählt, entscheiden Lehrkräfte.
        </p>
      </section>

      <section className="stapel" id="sicherheit">
        <h2>
          <span className="o-n">11</span>
          Sicherheit</h2>
        <p>
          Verbindung nur verschlüsselt (HTTPS), Passwörter nur als Argon2-Hash, Schutz gegen Passwort-Raten, strenge Sicherheits-Header, getrennte
          Zugriffsrechte in der Datenbank (jede Person sieht nur ihre eigenen privaten Daten), Datenbank nicht aus dem Internet erreichbar,
          verschlüsselt gespeicherte Zugangsschlüssel, regelmäßige Backups und Updates.
        </p>
      </section>

      <section className="stapel" id="rechte">
        <h2>
          <span className="o-n">12</span>
          Deine Rechte</h2>
        <ul>
          <li>
            <b>Auskunft</b> und Kopie deiner Daten (Art. 15 DSGVO) – am schnellsten unter <Link href="/konto/daten">Mein Konto</Link> → „Meine Daten
            herunterladen“.
          </li>
          <li>
            <b>Berichtigung</b> (Art. 16) – vieles kannst du unter „Mein Konto“ selbst ändern.
          </li>
          <li>
            <b>Löschung</b> (Art. 17) – <Link href="/konto/daten">Mein Konto</Link> → „Konto löschen“; Tutor-Gespräche und Übungen auch einzeln.
          </li>
          <li>
            <b>Einschränkung</b> der Verarbeitung (Art. 18) und <b>Datenübertragbarkeit</b> (Art. 20) – der Download ist eine maschinenlesbare
            JSON-Datei.
          </li>
          <li>
            <b>Widerspruch</b> (Art. 21) gegen Verarbeitungen aus berechtigtem Interesse.
          </li>
          <li>
            <b>Widerruf</b> deiner Einwilligung (Art. 7 Abs. 3) – KI unter <Link href="/konto/daten">Mein Konto</Link>, Cookies über „Cookies“ unten auf
            jeder Seite. Was bis dahin passiert ist, bleibt rechtmäßig.
          </li>
        </ul>
        <p>
          Für alles andere schreib an <span className="mono">{b.email ?? PLATZHALTER}</span>. Wir antworten innerhalb eines Monats (Art. 12 Abs. 3
          DSGVO). Wenn du meinst, dass wir deine Daten nicht richtig verarbeiten, kannst du dich bei der <b>Österreichischen Datenschutzbehörde</b>{" "}
          beschweren: Barichgasse 40–42, 1030 Wien, <span className="mono">dsb@dsb.gv.at</span>, www.dsb.gv.at.
        </p>
      </section>

      <section className="stapel" id="kinder">
        <h2>
          <span className="o-n">13</span>
          Kinder und Jugendliche</h2>
        <p>
          In Österreich darf man ab 14 Jahren selbst in die Datenverarbeitung einwilligen (§ 4 Abs. 4 DSG). Bist du jünger, brauchen wir für die
          KI-Funktionen und die Statistik-Cookies die Einwilligung deiner Eltern – bitte nutze sie dann erst, wenn sie zugestimmt haben. Eltern
          können ihre Rechte für ihr Kind über die Adresse oben geltend machen.
        </p>
      </section>

      <section className="stapel" id="aenderungen">
        <h2>
          <span className="o-n">14</span>
          Änderungen</h2>
        <p>
          Wenn sich etwas Wesentliches ändert, zum Beispiel ein Dienst dazukommt, passen wir diese Seite an. Betrifft die Änderung die
          KI-Funktionen, fragen wir dich vor der nächsten KI-Frage erneut um deine Einwilligung.
        </p>
        <p className="leise klein">
          Siehe auch: <Link href="/impressum">Impressum</Link>
        </p>
      </section>
    </RechtsRahmen>
  );
}
