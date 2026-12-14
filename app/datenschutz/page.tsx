import { tutorSpracheBereit } from "@/lib/tutor-sprache";
import type { Metadata } from "next";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import { mailBereit, mailKonfigLesen } from "@/lib/mail";
import Link from "next/link";
import { chatAufbewahrungLesen } from "@/lib/einstellungen";
import { transkriptBereit } from "@/lib/transkript";
import { betreiberArt, betreiberLesen, DATENSCHUTZ_STAND, kiAnbieterLesen, PLATZHALTER } from "@/lib/rechtliches";
import { podcastsBereit } from "@/lib/stimme";
import { stripeKonfig } from "@/lib/zahlung-stripe-rein";
import { datumLang } from "@/lib/oeffentlich";
import RechtsRahmen, { inhaltAus, titelFuer } from "@/components/oeffentlich/RechtsRahmen";
import { spracheAktuell } from "@/lib/sprache-server";
import { IDS, TEXTE } from "./texte";
import { gruppeFuer } from "./gruppe";
import Englisch from "./englisch";

export async function generateMetadata(): Promise<Metadata> {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  return oeffentlicheSeite({ titel: t.meta.titel, beschreibung: t.meta.beschreibung, pfad: "/datenschutz", sprache });
}

const Gruppe = gruppeFuer(TEXTE.de.spalten);
/** Überschrift eines Abschnitts mit laufender Nummer („01“ …) aus IDS (texte.ts) */
const Titel = titelFuer(IDS, TEXTE.de.inhalt);

/**
 * Datenschutzerklärung (Art. 13 DSGVO, DSG, § 165 TKG 2021). Öffentlich, also auch ohne Login lesbar.
 * Werte wie Löschfristen, KI-Anbieter und Dienste kommen direkt aus der Konfiguration, damit Text und Wirklichkeit gleich bleiben.
 * Neue Funktionen hinter Schaltern (lib/schalter.ts) stehen hier schon drin, auch wenn sie erst für Tester:innen an sind.
 * Löschfristen ohne Konfiguration stehen in lib/aufraeumen.ts – bei Änderungen dort auch hier anpassen.
 * Englisch (/en/privacy): Übersetzung in englisch.tsx, nur zur Information – bei jeder Änderung hier dort mitziehen.
 */
export default async function DatenschutzSeite() {
  const [b, ki, mailAn, mk, chatTage, podcastsAn, transkriptAn, spracheAn, sprache] = await Promise.all([
    betreiberLesen(),
    kiAnbieterLesen(),
    mailBereit(),
    mailKonfigLesen(),
    chatAufbewahrungLesen(),
    podcastsBereit(),
    transkriptBereit(),
    tutorSpracheBereit(),
    spracheAktuell(),
  ]);
  const t = TEXTE[sprache];
  const schule = betreiberArt(b) === "schule";
  // Bezahlen für Plus: verkauft Stripe selbst (Managed Payments, „Merchant of Record“)? Steht in der .env (docs/bezahlen.md)
  const stripeVerkaeufer = stripeKonfig().managedPayments;
  // Schul-Installation (Betreiber ist die Schule): deren Rechtsgrundlage (öffentliches Interesse / Schulrecht).
  // Sonst: Nutzungsvertrag; beim Einsatz im Unterricht verarbeiten wir im Auftrag der Schule (Abschnitt „schule“) –
  // die Rechtsgrundlage ist dann die der Schule, „lit. e i. V. m. Schulrecht“ steht nur dort.
  const nutzung = schule ? "Art. 6 Abs. 1 lit. e DSGVO i. V. m. dem Schulrecht (Rechtsgrundlage der Schule)" : "Art. 6 Abs. 1 lit. b DSGVO (Nutzung von Prepped)";
  const unterricht = schule
    ? nutzung
    : "Art. 6 Abs. 1 lit. b DSGVO; nutzt deine Schule Prepped im Unterricht, verarbeiten wir im Auftrag der Schule (siehe „Wenn du Prepped über deine Schule nutzt“)";
  const interesse = "Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse: Sicherheit, Betrieb)";
  const einwilligung = "Art. 6 Abs. 1 lit. a DSGVO (Einwilligung)";

  return (
    <RechtsRahmen
      sprache={sprache}
      aktiv="datenschutz"
      titel={t.titel}
      lead={t.lead}
      stand={datumLang(DATENSCHUTZ_STAND, sprache)}
      kurz="kurz"
      inhalt={inhaltAus(IDS, t.inhalt)}
    >
      {sprache === "en" ? (
        <Englisch
          b={b}
          kiUsa={ki.usa}
          mailHost={mailAn ? mk.host : null}
          chatTage={chatTage}
          podcastsAn={podcastsAn}
          transkriptAn={transkriptAn}
          spracheAn={spracheAn}
          schule={schule}
          stripeVerkaeufer={stripeVerkaeufer}
        />
      ) : (
        <>
          <section className="o-kurz-box" id="kurz">
            <h2>Kurz gesagt</h2>
            <ul>
              <li>Wir speichern nur, was Prepped zum Lernen braucht. Keine Werbung, kein Verkauf von Daten.</li>
              <li>
                Nur wenn du im Cookie-Banner <b>„Statistik“</b> erlaubst, messen wir, wie Prepped genutzt wird (mit PostHog, Server in der EU, ohne
                deine IP-Adresse, ohne Namen). Bist du unter 14 oder hat dein Konto einen Schulbezug (Lehrkraft, Mitglied einer Schule, in einer Klasse oder einem
                Kurs), ist das in deinem Konto immer aus. Widerrufen kannst du jederzeit über „Cookies“ unten auf jeder Seite.
              </li>
              <li>
                Deine Übungen, Ergebnisse, dein Fehlerheft, deine Noten im Notenrechner und deine Tutor-Gespräche siehst <b>nur du</b> – auch
                Lehrkräfte nicht. In Gruppen sehen die anderen Mitglieder, was du dort teilst, und – nur wenn du es einschaltest – woran du gerade lernst.
              </li>
              <li>
                Lernseiten, die du über „+ Hochladen“ nur für dich baust, sehen du, die Lehrkräfte deiner Kurse in diesem Fach und der Admin. Niemand
                prüft sie vorher – Nutzung auf eigene Verantwortung.
              </li>
              <li>
                Fragst du den <b>KI-Tutor</b> oder nutzt du eine andere KI-Funktion, gehen deine Eingaben an {ki.name}
                {ki.usa ? " – dafür fragen wir dich vorher um deine Einwilligung" : ""}. Dein Name wird nie mitgeschickt; schreib bitte auch selbst keine
                persönlichen Daten hinein.
              </li>
              <li>
                Bist du unter 14, brauchen die KI-Funktionen die Zustimmung deiner Eltern. Alles andere kannst du sofort nutzen. Der KI-Tutor heißt
                „Mia“ und ist immer als KI gekennzeichnet.
              </li>
              <li>
                Nutzt deine Schule Prepped im Unterricht, ist die Schule für diese Daten verantwortlich und wir arbeiten in ihrem Auftrag (siehe „Wenn
                du Prepped über deine Schule nutzt“).
              </li>
              <li>Tutor-Gespräche werden nach {chatTage} Tagen ohne neue Nachricht automatisch gelöscht. Du kannst sie jederzeit selbst löschen.</li>
              <li>
                Meldest du dich 24 Monate lang nicht an, schicken wir dir eine Mail; meldest du dich danach 30 Tage lang nicht an, löschen wir dein
                Konto (siehe „Konto und Anmeldung“).
              </li>
              <li>
                Unter <Link href="/konto/daten">Mein Konto → Daten &amp; Privatsphäre</Link> kannst du alle deine Daten herunterladen und dein Konto löschen.
              </li>
            </ul>
          </section>

          <section className="stapel" id="verantwortlich">
            <Titel id="verantwortlich" />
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

          <section className="stapel" id="schule">
            <Titel id="schule" />
            <p>
              <b>Im Unterricht:</b> Setzt eine Schule Prepped im Unterricht ein – zum Beispiel mit Klassen und Kursen, Aufgabenblättern und Abgaben,
              Mitteilungen der Lehrkraft oder Konten, die eine Lehrkraft für ihre Klasse anlegt –, ist für diese Daten <b>die Schule</b> bzw. ihr
              Schulerhalter Verantwortliche. Rechtsgrundlage der Schule ist Art. 6 Abs. 1 lit. e DSGVO i. V. m. dem Schulrecht (Erfüllung ihrer
              gesetzlichen Aufgaben). Wir verarbeiten diese Daten dann nur <b>im Auftrag und nach Weisung der Schule</b> (Art. 28 DSGVO). Dafür
              schließen wir mit der Schule einen <b>Auftragsverarbeitungsvertrag</b>; Schulen bekommen ihn auf Anfrage an{" "}
              <span className="mono">{b.email ?? PLATZHALTER}</span>. Die Dienste unter „Empfänger und Auftragsverarbeiter“ sind dann
              Unterauftragsverarbeiter.
            </p>
            <p>
              Für deine Rechte (Auskunft, Löschung …) zu diesen Daten ist zuerst die Schule zuständig. Du kannst dich aber auch an uns wenden – wir
              leiten deine Anfrage an die Schule weiter und helfen ihr bei der Antwort.
            </p>
            <p>
              <b>Privat:</b> Nutzt du Prepped für dich selbst – eigenes Konto, eigene Lerngruppen, Tutor, Übungen –, sind wir (siehe oben)
              verantwortlich. Rechtsgrundlage ist dann der Nutzungsvertrag (Art. 6 Abs. 1 lit. b DSGVO), für KI-Funktionen und Statistik deine
              Einwilligung (lit. a), für Sicherheit und Betrieb unser berechtigtes Interesse (lit. f).
            </p>
          </section>

          <section className="stapel" id="daten">
            <Titel id="daten" />
            <p>
              Je nachdem, was du in Prepped machst, verarbeiten wir folgende Daten. Manche Funktionen schalten wir schrittweise frei; die Angaben
              gelten, sobald eine Funktion für dich sichtbar ist.
            </p>

            <Gruppe
              id="daten-konto"
              titel="Konto und Anmeldung"
              zeilen={[
                {
                  daten:
                    "Benutzername, Vor- und Nachname (falls angegeben), E-Mail-Adresse und ob sie bestätigt ist, Passwort (nur als Argon2-Hash), Rolle, feste Nutzer-Nummer und kurze Kennung (z. B. P-4K7Q2M), Zeitpunkt der Registrierung und des letzten Logins; welche Einführungen, Seiten-Hinweise und Neuigkeiten du schon gesehen hast; deine Einstellungen (z. B. Farbe des Profilbilds, Baukasten einfach/Profi)",
                  zweck: "Anmelden, Prepped nutzen, Lehrkräfte deiner Schule und deine Gruppen finden dich",
                  grundlage: nutzung,
                  dauer: (
                    <>
                      bis du das Konto löschst oder es gelöscht wird. <b>Inaktive Konten:</b> Hast du dich 24 Monate lang nicht angemeldet, bekommst du
                      eine Mail; meldest du dich danach nicht an, löschen wir dein Konto frühestens 30 Tage nach dieser Mail mit allen Daten (wie beim
                      Selbst-Löschen). Einmal anmelden genügt, um es zu behalten. Ausgenommen sind Konten mit laufendem bezahltem Abo, gesperrte Konten
                      und Konten <b>ohne E-Mail-Adresse</b> (z. B. von einer Lehrkraft ohne Mail angelegt) – ohne Adresse können wir nicht vorwarnen,
                      darum löschen wir sie nicht automatisch; das kannst du selbst, deine Lehrkraft, deine Schule oder der Admin
                    </>
                  ),
                },
                {
                  daten: "Vorwarnung bei Inaktivität: wann die Mail eingereiht und verschickt wurde",
                  zweck: "nur löschen, wenn die Vorwarnung wirklich verschickt wurde, und nicht mehrmals mailen",
                  grundlage: interesse,
                  dauer: "bis du dich wieder anmeldest oder das Konto gelöscht wird",
                },
                {
                  daten: "Frühere Benutzernamen, wenn du deinen änderst",
                  zweck: "alte Links zu dir weiterleiten, damit niemand sofort deinen alten Namen übernimmt",
                  grundlage: interesse,
                  dauer: "90 Tage nach der Änderung",
                },
                {
                  daten: "Login-Sitzung: Sitzungs-Cookie, IP-Adresse und Browser-Kennung der Sitzung (auch für die Liste „Deine Geräte“)",
                  zweck: "eingeloggt bleiben, Missbrauch erkennen, andere Geräte abmelden können",
                  grundlage: interesse,
                  dauer: "bis zum Abmelden; nach 14 Tagen ohne Besuch abgelaufen, spätestens 60 Tage nach dem Anmelden (Admin: 7 Tage)",
                },
                {
                  daten: "Anmelde-Codes und Links per E-Mail (Code nur als Hash), Gültigkeit",
                  zweck: "Anmelden ohne Passwort, E-Mail bestätigen, Passwort zurücksetzen",
                  grundlage: nutzung,
                  dauer: "Anmelde-Code 10 Minuten, Passwort-Link 1 Stunde, Bestätigungslink 24 Stunden, Zugangslink 7 Tage – danach gelöscht",
                },
                {
                  daten:
                    "Wenn du sie einschaltest: Zwei-Faktor-Schlüssel und Ersatzcodes (verschlüsselt), Passkeys (öffentlicher Schlüssel, Name, Gerätetyp, Hersteller-Kennung des Authentifikators – dein Fingerabdruck oder Gesicht verlässt dein Gerät nie)",
                  zweck: "sicherer anmelden",
                  grundlage: nutzung,
                  dauer: "bis du sie ausschaltest bzw. entfernst oder dein Konto löschst",
                },
                {
                  daten: "Fehlgeschlagene Anmeldeversuche (Benutzername, Zeitpunkt) und ein Zähler je IP-Adresse",
                  zweck: "Schutz gegen Passwort-Raten",
                  grundlage: interesse,
                  dauer: "bis zur nächsten erfolgreichen Anmeldung, höchstens 24 Stunden",
                },
                {
                  daten:
                    "Protokoll wichtiger Vorgänge (z. B. Anmeldung, Passwort- oder Rollenänderung, Einladungen, Änderungen durch Schul-Admins) mit Zeitpunkt, Benutzername und gekürzter IP-Adresse",
                  zweck: "Sicherheit, Fehlersuche, nachvollziehen, wer was geändert hat",
                  grundlage: interesse,
                  dauer: "1 Jahr",
                },
                {
                  daten:
                    "E-Mails, die Prepped an dich schickt (Empfänger, Betreff, Inhalt, Zeitpunkt, ob zugestellt) und welche Erinnerungen und Hinweise du abbestellt hast",
                  zweck: "Bestätigung, Anmelde-Codes, Einladungen, Erinnerungen an Prüfungen und Abgaben, Hinweise zu deinem Plan (abbestellbar unter „Mein Konto“)",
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
              id="daten-schulen"
              titel="Schulen, Klassen und Gruppen"
              zeilen={[
                {
                  daten:
                    "Deine Schule (falls du eine wählst), Rolle dort (Schüler:in, Lehrkraft, Schul-Admin), wie die Zugehörigkeit bestätigt wurde (E-Mail-Adresse der Schule, Code, Lehrkraft oder Admin) und seit wann",
                  zweck: "die richtige Schule zeigen, Schul-Admins können ihre Mitglieder verwalten",
                  grundlage: unterricht,
                  dauer: "bis du die Schule verlässt, sie gelöscht wird oder du dein Konto löschst",
                },
                {
                  daten:
                    "Klassen, Kurse und Lerngruppen: wo du Mitglied bist, wer die Gruppe verwaltet, Anfragen „Willst du in meine Gruppe?“ (per Benutzername) und Anfragen einer Lehrkraft, dich in ihre Klasse aufzunehmen. Lehrkräfte finden nur Schüler:innen ihrer eigenen Schule und nehmen ein bestehendes Konto nur auf, wenn du zustimmst",
                  zweck: "den richtigen Stoff, Aufgaben, Prüfungen und Gruppen-Inhalte zeigen",
                  grundlage: unterricht,
                  dauer: "bis du aus der Gruppe gehst, sie gelöscht wird oder du dein Konto löschst; beantwortete Anfragen 30 Tage",
                },
                {
                  daten: "Weitergabe einer Gruppe an den nächsten Jahrgang: Link (nur als Hash), wer ihn erstellt und wer ihn eingelöst hat",
                  zweck: "Themen einer Gruppe kopieren (ohne Mitglieder und Dateien)",
                  grundlage: nutzung,
                  dauer: "60 Tage gültig, danach noch 30 Tage, dann gelöscht",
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
                  daten:
                    "Eigene Übungssets, Ergebnisse im Prüfungsmodus, in Probeschularbeiten und in der Probe-Matura (Matura-Fach, Aufgaben, deine Antworten, Punkte, Note, Dauer, Zwischenstand bis zur Abgabe), Fehlerheft (falsch beantwortete Aufgaben mit deiner Antwort, Art des Fehlers, wie viele Tipps du gebraucht hast) und beim Fehler-Training, wann ein Fehler wieder dran ist (Stufe, nächster Termin, wie oft hintereinander richtig, wann zuletzt geübt)",
                  zweck: "Üben, Fehler gezielt und im richtigen Abstand wiederholen, „Deine typischen Fehler“",
                  grundlage: nutzung,
                  dauer: "bis du sie oder dein Konto löschst",
                },
                {
                  daten:
                    "„Erklär's mir zurück“: Thema und Fach, deine Erklärung in eigenen Worten (und deine Antwort auf die Nachfrage), die Rückmeldung der KI (was sitzt, Lücken, Fehler) und wie viel vom Stoff du abgedeckt hast (0–100 %)",
                  zweck: "Rückmeldung zu deiner Erklärung, deine früheren Versuche zeigen, Stand in der Wissenslandkarte",
                  grundlage: nutzung + "; KI nur mit Einwilligung (lit. a)",
                  dauer:
                    "deine Erklärung und die Rückmeldung 6 Monate, danach werden sie gelöscht. Nur der Prozentwert und das Datum bleiben, bis du dein Konto löschst",
                },
                {
                  daten: "„Schritt für Schritt lösen“: die Aufgabe und deine Rechenschritte",
                  zweck: "die KI prüft jeden Schritt oder gibt dir einen Tipp",
                  grundlage: einwilligung,
                  dauer: "wird nicht gespeichert: Aufgabe und Rechenweg bleiben nur auf der offenen Seite in deinem Browser. Gezählt wird nur die Frage fürs Tageslimit (siehe „KI-Funktionen“)",
                },
                {
                  daten:
                    "Wissenslandkarte: dein Stand je Thema (neu, angeschaut, geübt, sitzt) und welche Themen als Nächstes dran sind",
                  zweck: "zeigen, was du schon kannst und was dir für ein Thema noch fehlt",
                  grundlage: nutzung,
                  dauer: "wird nur aus Seitenaufrufen, Übungen, Fehlerheft und „Erklär's mir zurück“ berechnet, nicht extra gespeichert",
                },
                {
                  daten: "Vokabel- und Verblisten, dein Lernstand je Wort (wie oft richtig/falsch, wann wieder fällig)",
                  zweck: "Vokabeltrainer mit Wiederholung im richtigen Abstand",
                  grundlage: nutzung,
                  dauer: "bis du die Liste oder dein Konto löschst",
                },
                {
                  daten: "Notenrechner: deine Noten je Fach, Gewichtung, Wunschnote, Notenschlüssel",
                  zweck: "ausrechnen, wo du stehst und was du noch brauchst",
                  grundlage: nutzung,
                  dauer: "bis du die Einträge oder dein Konto löschst",
                },
                {
                  daten: "Lerntage: pro Tag gelöste Aufgaben, Lernzeit und ob das Tagesziel erreicht wurde; dein Tagesziel und Lernpläne",
                  zweck: "Tagesziel, Serie, Lernplan bis zur Prüfung",
                  grundlage: nutzung,
                  dauer: "Lerntage 14 Monate, Ziel und Pläne bis du sie oder dein Konto löschst",
                },
                {
                  daten: "Texte aus Schreibaufgaben mit der Korrektur der KI (Punkte, Fehler, verbesserte Fassung)",
                  zweck: "Rückmeldung zu deinem Text; deine Lehrkraft sieht Texte zu ihren Lernseiten",
                  grundlage: nutzung,
                  dauer: "12 Monate, oder bis du dein Konto löschst",
                },
                {
                  daten: "Welche Ansicht einer Lernseite du gewählt hast (z. B. Spickzettel oder Kapitel)",
                  zweck: "die Seite beim nächsten Mal gleich zeigen",
                  grundlage: nutzung,
                  dauer: "bis du dein Konto löschst",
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
              id="daten-gemeinsam"
              titel="Gemeinsam lernen und Einladungen"
              zeilen={[
                {
                  daten: "Profilbild aus fertigen Bausteinen (kein Foto) und Mini-Profil: Name, Klassen, Schule, gemeinsame Gruppen; Lerntage der letzten 30 Tage und Serie nur, wenn du „In meinen Gruppen zeigen, was ich lerne“ einschaltest",
                  zweck: "dass ihr euch in Gruppen erkennt",
                  grundlage: nutzung,
                  dauer: "bis du es änderst oder dein Konto löschst",
                },
                {
                  daten: "„Wer lernt was“: an welchem Thema du in den letzten 7 Tagen gelernt hast (höchstens 3 Themen) – nur wenn du es einschaltest",
                  zweck: "in der Gruppe zeigen, woran du gerade bist",
                  grundlage: nutzung + " – ein- und ausschaltbar unter Mein Konto → Daten & Privatsphäre, anfangs aus",
                  dauer: "wird nur aus Seitenaufrufen und Übungen der letzten 7 Tage berechnet, nicht extra gespeichert",
                },
                {
                  daten: "Challenges: deine Punkte, Versuche und wann du fertig warst",
                  zweck: "Rangliste in der Gruppe",
                  grundlage: nutzung,
                  dauer: "bis die Challenge, die Gruppe oder dein Konto gelöscht wird",
                },
                {
                  daten:
                    "Freunde einladen: dein persönlicher Einladungslink, wer dich eingeladen hat, ob eine Einladung zählt, Prüfung auf Missbrauch (gleiches Gerät, Wegwerf-Adresse, dieselbe Adresse in anderer Schreibweise), deine Belohnungen",
                  zweck: "Einladungen zählen und belohnen, Missbrauch verhindern",
                  grundlage: nutzung + "; Missbrauchsprüfung lit. f",
                  dauer: "bis du dein Konto löschst",
                },
                {
                  daten:
                    "Lernräume („Gemeinsam lernen“): Code des Raums, Thema, Modus, wer ihn gestartet hat, wer angeklopft hat und drin ist (die anderen sehen nur deinen Vornamen), deine Antworten, Markierungen, Vorschläge und Korrekturen im Raum, Punkte und Niveau",
                  zweck: "zu zweit bis zu viert zum selben Thema lernen; Einladen nur per Code, Link oder QR-Code",
                  grundlage: nutzung + "; KI nur mit Einwilligung (lit. a)",
                  dauer:
                    "ein Raum gilt 24 Stunden; Raum und alle Antworten werden 24 Stunden danach gelöscht. Dein Ergebnis bei „Kopf an Kopf“ (Thema, Niveau, richtig, Punkte) bleibt höchstens 30 Tage – für den Vorschlag deines Start-Niveaus",
                },
              ]}
            />

            <Gruppe
              id="daten-unterricht"
              titel="Unterricht"
              zeilen={[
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
                {
                  daten: "Lehrkräfte: Voraussetzungen zwischen Themen in der Wissenslandkarte (welches Thema welches braucht, von Hand oder aus einem KI-Vorschlag, wer sie angelegt hat)",
                  zweck: "die Wissenslandkarte für alle zeichnen",
                  grundlage: unterricht,
                  dauer: "bis sie gelöscht werden; löschst du dein Konto, bleiben sie ohne deinen Namen",
                },
              ]}
            />

            <Gruppe
              id="daten-hochladen"
              titel="Hochladen, Melden und Rückmeldungen"
              zeilen={[
                {
                  daten:
                    "Stoff, den du in eine Gruppe hochlädst (Fotos, PDFs, Word-, PowerPoint- und GoodNotes-Dateien), das Gespräch mit der KI dazu, das Ergebnis der Vorprüfung und die daraus gebauten Lernseiten",
                  zweck:
                    "aus deinem Stoff Lernseiten für deine Gruppe bauen. Geteilt wird nur die gebaute Lernseite – deine Originaldateien (Fotos, PDFs …) sehen die anderen Mitglieder nicht. Ausnahme: Material, das eine Lehrkraft für ihre eigene Klasse hochlädt",
                  grundlage: nutzung + "; KI nur mit Einwilligung (lit. a)",
                  dauer:
                    "Lernseiten und hochgeladene Dateien bis die Gruppe sie löscht (gehst du oder löschst du dein Konto, bleiben sie ohne deinen Namen in der Gruppe); Gespräch mit der KI und Vorprüfung 30 Tage nach dem Bau",
                },
                {
                  daten:
                    "Stoff, den du über „+ Hochladen“ nur für dich hochlädst (gewähltes Fach, freiwillig „Wofür?“ und eine eigene Prüfung mit Datum), das Gespräch mit der KI dazu und die daraus gebauten Lernseiten. Wer sie sieht: du, die Lehrkräfte deiner Kurse in diesem Fach (sie bekommen einen Hinweis im Postfach, mit deinem Namen) und der Admin. Die Seiten werden von niemandem vorher geprüft",
                  zweck:
                    "aus deinem Stoff sofort Lernseiten für dich bauen; nur mit deiner ausdrücklichen Zustimmung kann der Admin sie für deine Klasse oder für alle freigeben (dann gilt auch deine eingetragene Prüfung für die Klasse); löschen kann er sie jederzeit",
                  grundlage: nutzung + "; KI nur mit Einwilligung (lit. a)",
                  dauer:
                    "bis du oder der Admin sie löschst, spätestens mit deinem Konto; für die Klasse oder alle freigegebene Seiten bleiben (ohne deinen Namen, wenn du dein Konto löschst); Gespräch mit der KI 30 Tage nach dem Bau",
                },
                {
                  daten:
                    "Freie Bilder aus dem Internet (im Baukasten über „Bild suchen“ oder beim Bau einer Lernseite durch die KI): der Suchbegriff, eine Kopie des Bildes auf unserem Server und dazu Quelle, Titel, Urheber:in und Lizenz, wie sie bei der Quelle stehen. Vor dem Einbauen prüft ein KI-Modell das Bild auf unpassende Inhalte",
                  zweck: "Bilder auf Lernseiten einbauen und Urheber:in und Lizenz beim Bild richtig nennen",
                  grundlage: nutzung + "; Angaben zu Urheber:innen: Art. 6 Abs. 1 lit. f DSGVO (Lizenzbedingungen einhalten)",
                  dauer: "bis das Bild bzw. die Lernseite gelöscht wird",
                },
                {
                  daten:
                    "Meldungen über „Fehler melden“, „Melden“ bei Personen, Nachrichten und Gruppen oder per E-Mail: was gemeldet wurde (Seite, Person, Nachricht oder Gruppe), Grund, deine Beschreibung, Entscheidung und Begründung. Meldungen prüft der Admin",
                  zweck: "Fehler beheben, rechtswidrige oder unpassende Inhalte entfernen, Mobbing und Belästigung stoppen (Melde- und Abhilfeverfahren nach Art. 16 und 17 Digital Services Act)",
                  grundlage: "Art. 6 Abs. 1 lit. c DSGVO i. V. m. Art. 16 und 17 DSA, sonst lit. f",
                  dauer: "12 Monate nach der Entscheidung; löschst du dein Konto, bleibt die Meldung ohne Namen",
                },
                {
                  daten: "Wen du blockiert hast",
                  zweck: "dich vor dieser Person schützen",
                  grundlage: nutzung,
                  dauer: "bis du die Blockierung aufhebst oder eines der beiden Konten gelöscht wird",
                },
                {
                  daten: "Feedback über den Feedback-Knopf: Text, Seite, Gerät und Browser, Bildschirmbreite, auf Wunsch ein Bildschirmfoto",
                  zweck: "Fehler finden, Prepped verbessern, dir antworten",
                  grundlage: interesse,
                  dauer: "12 Monate, oder bis du dein Konto löschst",
                },
                {
                  daten:
                    "Kurze, freiwillige Fragen (z. B. „Wie war diese Übung?“, 👍/👎 unter Tutor-Antworten, einmal „Würdest du Prepped weiterempfehlen?“): deine Antwort, angetippte Gründe, auf Wunsch ein kurzer Text (erst ab 14 Jahren – jüngere sehen kein Textfeld), wo gefragt wurde (Stelle, Seite, z. B. welche Übung), Fach, Rolle, Schule und Zeitpunkt; dazu, wann wir dich wo zuletzt gefragt haben, damit wir nicht zu oft fragen. Vom Tutor-Gespräch selbst sieht dabei niemand etwas. Einen Text bekommt zusätzlich das Feedback-Postfach, damit wir dir antworten können. Abschalten unter Mein Konto → Benachrichtigungen, keine Weitergabe an Dritte",
                  zweck: "Prepped verbessern (welche Übungen, Erklärungen und Abläufe nicht gut funktionieren)",
                  grundlage: interesse,
                  dauer:
                    "Antworten 24 Monate, der Text 12 Monate; „wann zuletzt gefragt“ 13 Monate. Löschst du dein Konto, wird der Text gelöscht und die Antwort bleibt nur ohne Bezug zu dir für die Statistik",
                },
                {
                  daten: "Kontaktformular: Name, E-Mail-Adresse, Nachricht",
                  zweck: "deine Nachricht beantworten",
                  grundlage: "Art. 6 Abs. 1 lit. b bzw. f DSGVO",
                  dauer: "12 Monate",
                },
                {
                  daten: "Anfragen über das Formular „Für Schulen“: Schule, Ort, Name, Rolle, E-Mail, Nachricht",
                  zweck: "Anfrage beantworten",
                  grundlage: "Art. 6 Abs. 1 lit. b DSGVO (vorvertragliche Anfrage) bzw. lit. f",
                  dauer: "bis die Anfrage erledigt ist, höchstens 12 Monate",
                },
              ]}
            />

            <Gruppe
              id="daten-ki"
              titel="KI-Funktionen"
              zeilen={[
                {
                  daten:
                    "Nachrichten an den KI-Tutor und die Antworten (auch „Mündlich prüfen“ und „Erklär's mir“), Titel des Gesprächs, Vermerk „mit Foto“ – Fotos selbst werden nicht gespeichert",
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
              id="daten-plan"
              titel="Plan und Plus"
              zeilen={[
                {
                  daten: "Dein Plan (z. B. Gratis oder Plus), seit wann und bis wann, woher (Code, Schule, Einladung), eingelöste Codes, Plus-Guthaben",
                  zweck: "die Funktionen deines Plans freischalten",
                  grundlage: nutzung,
                  dauer: "bis du dein Konto löschst",
                },
                {
                  daten:
                    "Plus kaufen (nur wenn Bezahlen für dich freigeschaltet ist): Stand deines Abos (aktiv, gekündigt, Zahlung offen, beendet), bis wann bezahlt ist, ob es zum Laufzeitende endet, wer zahlt (du oder deine Eltern) und die E-Mail-Adresse der zahlenden Person, die Nummern von Kunde, Abo und Kasse bei Stripe, wann du zugestimmt hast, dass Plus sofort beginnt und dein Rücktrittsrecht damit erlischt, wann bestätigt wurde, dass die zahlende Person volljährig ist, und wann die Bestätigung verschickt wurde. Kartendaten, Rechnungsadresse und Bankdaten bekommen wir nicht (siehe „Empfänger“)",
                  zweck: "Plus freischalten und verlängern, das Abo verwalten und kündigen, deine Zustimmungen nach dem Fern- und Auswärtsgeschäfte-Gesetz (FAGG) nachweisen",
                  grundlage: "Art. 6 Abs. 1 lit. b DSGVO (Kaufvertrag); Nachweis der Zustimmungen lit. f",
                  dauer:
                    "beendetes Abo: 3 Jahre nach dem Ende (Nachweis bei Rückfragen und Reklamationen), dann gelöscht; löschst du dein Konto, löschen wir alles sofort und beenden ein laufendes Abo; eine nie abgeschlossene Kasse 2 Tage, ist die Zahlung noch unterwegs (z. B. Lastschrift) bis zu 30 Tage",
                },
                {
                  daten:
                    "„Eltern zahlen“: E-Mail-Adresse deiner Eltern, Stand der Anfrage, der Link zum Bezahlen (nur als Hash, 14 Tage gültig) und nach dem Kauf der Link zum Verwalten des Abos (nur als Hash)",
                  zweck: "deine Eltern bitten, Plus für dich zu kaufen; ihnen das Verwalten und Kündigen ermöglichen",
                  grundlage: "Art. 6 Abs. 1 lit. b DSGVO",
                  dauer: "30 Tage nach Ablauf des Links bzw. nach der Bezahlung",
                },
                {
                  daten: "Meldungen von Stripe über Zahlungen (Nummer und Art der Meldung, Nummer des Abos, ob verarbeitet)",
                  zweck: "Zahlungen und Kündigungen zuverlässig verbuchen, doppelte Meldungen erkennen",
                  grundlage: "Art. 6 Abs. 1 lit. b DSGVO",
                  dauer: "90 Tage",
                },
              ]}
            />

            <Gruppe
              id="daten-betrieb"
              titel="Website und Betrieb"
              zeilen={[
                {
                  daten: "Besucherstatistik: Seite, Tag, Gerätetyp, vorherige Website, Zufallskennung – keine IP-Adresse, kein Name",
                  zweck: "sehen, welche Seiten genutzt werden",
                  grundlage: einwilligung + " – nur wenn du im Cookie-Banner zustimmst",
                  dauer: "14 Monate",
                },
                {
                  daten: (
                    <>
                      <b>Nutzungsanalyse (PostHog)</b>, falls eingerichtet: welche Seiten du aufrufst, worauf du klickst (welcher Knopf oder Link, ohne den Text
                      darauf – nie, was du eintippst), von welcher Website du kommst, Gerätetyp, Browser und Bildschirmgröße, bei der Registrierung, ob du den zweiten
                      Schritt erreicht und abgeschickt hast, welche Funktionen du nutzt (z. B. Tutor, Übungen, Karteikarten), ob du eine Lernseite oder Übung
                      abschließt oder mittendrin verlässt, ob eine Suche Treffer hatte (nur die Anzahl der Wörter, nie der Suchbegriff), ob du deinen
                      Einladungslink teilst, was deine KI-Anfragen ungefähr gekostet haben, ob ein Link aus einer unserer Mails oder Posts kam
                      (Kennzeichen „utm_…“ in der Adresse), und eine Zufallskennung deines Browsers. Dazu Sitzungsaufzeichnungen: wie die Seite aufgebaut
                      war und wohin geklickt und gescrollt wurde – alle Texte und Eingaben unkenntlich, Bilder ausgeblendet, keine Inhalte von Anfragen.
                      Bist du angemeldet, kommt eine verschlüsselte Kennung deines Kontos dazu, aus der sich weder Name, E-Mail-Adresse noch Konto-Nummer
                      ablesen lassen, und deine Rolle (Schüler:in, Lehrkraft, Admin). Alles läuft über unseren eigenen Server, der deine IP-Adresse und
                      Cookies entfernt – PostHog erfährt deine IP-Adresse nicht. Nur das <b>Land</b>, aus dem du kommst, ermittelt unser Server selbst aus der
                      IP-Adresse (mit einer Länder-Liste auf unserem Server, ohne Anfrage an andere Dienste) und gibt es weiter – keine Stadt, keine Region;
                      die IP-Adresse wird dafür weder gespeichert noch weitergegeben. Nie bei Schüler:innen, die nicht bestätigt haben,
                      dass sie mindestens 14 sind (siehe „Kinder und Jugendliche“), nie in Demo-Konten und <b>nie in Schulkonten</b>: Konten von
                      Lehrkräften und Schul-Admins, von Mitgliedern einer Schule und von Schüler:innen in einer Klasse oder einem Kurs (auch selbst
                      beigetreten oder von der Lehrkraft angelegt) – auch wenn im Cookie-Banner „Statistik“ erlaubt ist
                    </>
                  ),
                  zweck: "verstehen, wie Prepped genutzt wird, wo es hakt und wo Neue hängen bleiben – um es zu verbessern; keine Werbung, kein Verkauf",
                  grundlage: einwilligung + " und § 165 Abs. 3 TKG 2021 – nur wenn du im Cookie-Banner „Statistik“ erlaubst; widerrufbar jederzeit über „Cookies“ unten auf jeder Seite",
                  dauer:
                    "bei PostHog 12 Monate, dann gelöscht; löschst du dein Konto, löschen wir dort auch deine Daten samt Ereignissen und Aufzeichnungen. Die Kennung in deinem Browser, bis du die Einwilligung widerrufst",
                },
                {
                  daten:
                    "Fehlerberichte: Art und Text des Fehlers, Programmstelle, Seite als allgemeines Muster (z. B. „/profil/[name]“, ohne Namen, Codes oder Teile nach „?“), Browser und Gerätetyp, Programmversion, deine Rolle und eine verschlüsselte Kennung deines Kontos, aus der sich weder Name noch E-Mail-Adresse ablesen lassen – keine IP-Adresse, keine Eingaben, keine Sitzungsdaten. Dazu Warnungen und Fehlermeldungen aus dem Protokoll unseres Servers, mit derselben Säuberung (ohne E-Mail-Adressen und Teile nach „?“)",
                  zweck: "Fehler schnell finden und beheben",
                  grundlage: interesse,
                  dauer: "beim Fehler-Dienst höchstens 90 Tage (siehe Empfänger)",
                },
                {
                  daten:
                    "Leistungsdaten unseres Servers beim Fehler-Dienst, nur für einen zufälligen Teil der Anfragen: Dauer der Server-Antwort und der Datenbank-Abfragen, Seite als allgemeines Muster – ohne IP-Adresse und ohne Eingaben",
                  zweck: "langsame Server-Anfragen finden",
                  grundlage: interesse,
                  dauer: "beim Fehler-Dienst höchstens 90 Tage",
                },
                {
                  daten:
                    "Aus deinem Browser beim Fehler-Dienst: Sitzungen (ob ein Besuch ohne Fehler lief, Programmversion, Browser) und, für einen zufälligen Teil der Seitenaufrufe, Ladezeiten der Seite und ihrer Teile, Reaktionszeit auf Klicks und Verschieben des Layouts – mit denselben Angaben wie bei den Fehlerberichten, ohne IP-Adresse und ohne Eingaben. Ohne diese Einwilligung schickt dein Browser nur Fehlerberichte",
                  zweck: "sehen, wie stabil und schnell Prepped bei euch läuft",
                  grundlage: einwilligung + " und § 165 Abs. 3 TKG 2021 – nur wenn du im Cookie-Banner „Statistik“ erlaubst",
                  dauer: "beim Fehler-Dienst höchstens 90 Tage",
                },
                {
                  daten:
                    "Sitzungsaufzeichnung, nur für einen kleinen, zufälligen Teil der Besuche (meist nur die Zeit kurz vor einem Fehler): wie die Seite aufgebaut war, wohin geklickt und gescrollt wurde. Alle Texte und Eingaben sind dabei unkenntlich gemacht, Bilder, Videos und eingebettete Inhalte fehlen ganz, Inhalte von Anfragen werden nicht aufgezeichnet. Nie bei Schüler:innen, die nicht bestätigt haben, dass sie mindestens 14 sind",
                  zweck: "sehen, wo Fehler entstehen und wo Neue hängen bleiben",
                  grundlage: einwilligung + " – nur wenn du im Cookie-Banner „Statistik“ erlaubst",
                  dauer: "beim Fehler-Dienst höchstens 90 Tage",
                },
                {
                  daten: "Messwerte zur Geschwindigkeit (Seitengruppe, Ladezeit) – ohne Personenbezug",
                  zweck: "Prepped schnell halten",
                  grundlage: interesse,
                  dauer: "Minutenwerte 2 Tage, Stundenwerte 60 Tage",
                },
                {
                  daten: "Sicherungskopien (Backups) aller oben genannten Daten",
                  zweck: "Wiederherstellung nach einem Fehler oder Ausfall",
                  grundlage: interesse,
                  dauer:
                    "auf dem Server 14 Tage; verschlüsselte Kopien auf einem zweiten Server bis zu 8 Wochen; eine Kopie an einem weiteren, nicht öffentlich erreichbaren Ort bis zu 60 Tage. Gelöschte Daten verschwinden also spätestens nach 60 Tagen auch aus allen Backups",
                },
                {
                  daten: "Protokolle der Server-Programme (Start, Warnungen, Fehlermeldungen; ohne Passwörter und ohne Inhalte deiner Lernsachen)",
                  zweck: "Betrieb und Fehlersuche",
                  grundlage: interesse,
                  dauer: "je Dienst höchstens 50 MB, danach werden die ältesten Einträge überschrieben (meist nach wenigen Tagen bis Wochen)",
                },
              ]}
            />
          </section>

          <section className="stapel" id="sichtbar">
            <Titel id="sichtbar" />
            <ul>
              <li>
                <b>Nur du:</b> deine Tutor-Gespräche, Übungssets, Ergebnisse, Probeschularbeiten und Probe-Maturas, dein Fehlerheft, deine Erklärungen
                bei „Erklär&apos;s mir zurück“, dein Stand auf der Wissenslandkarte, Vokabel-Lernstand, Notenrechner, Tagesziel und Lernpläne – auch der
                Admin nicht.
              </li>
              <li>
                <b>Deine Gruppen</b> sehen deinen Namen, dein Profilbild, was du dort hochlädst oder teilst, deine Ergebnisse in Challenges und – nur
                wenn du es einschaltest – „Wer lernt was“. Mitglieder einer gemeinsamen Gruppe oder Klasse können dein Mini-Profil öffnen. Wer dich per
                Benutzername in eine Gruppe einlädt, sieht vorher nur Profilbild, Vorname und den ersten Buchstaben deines Nachnamens.
              </li>
              <li>
                <b>Wer dich eingeladen hat</b>, sieht deinen Vornamen, ob deine Anmeldung fertig ist und an wie vielen Tagen du gelernt hast. Auf der
                Einladungsseite sehen Eingeladene Profilbild und Vorname der einladenden Person – bei Kindern unter 14 nicht einmal den Namen.
              </li>
              <li>
                <b>Deine Lehrkraft</b> sieht in ihren Klassen und Kursen deinen Namen, den letzten Login, deine Abgaben, Fragen und Kommentare zu ihren
                Aufgabenblättern sowie Mitschriften, die du an ihren Kurs schickst. Lehrkräfte finden nur Schüler:innen ihrer eigenen Schule; in eine
                Klasse kommst du nur mit deiner Zustimmung (oder wenn die Lehrkraft dein Konto für die Klasse angelegt hat).
              </li>
              <li>
                <b>Schul-Admins</b> deiner Schule sehen Name, Benutzername, Nutzer-Nummer, E-Mail-Adresse, Rolle und wie deine Zugehörigkeit bestätigt
                wurde.
              </li>
              <li>
                <b>Der Admin</b> sieht Benutzernamen, Login-Zeitpunkte, die Zahl der Seitenaufrufe und KI-Fragen, Wünsche, Fragen an die Lehrkraft,
                Mitschriften, Meldungen (auch zu Personen, Nachrichten und Gruppen), Feedback, Plan und Einladungen, bei gekauftem Plus den Stand des Abos (wer zahlt, bis wann, ohne Zahlungsdaten) sowie ob die Eltern-Zustimmung
                vorliegt. Zur Hilfe bei Problemen kann er Prepped
                kurz „so sehen wie du“ (nur ansehen, höchstens 30 Minuten, wird protokolliert) – private Daten wie Tutor-Gespräche und Übungen sieht er
                auch dann nicht.
              </li>
              <li>
                <b>Öffentlich ohne Login</b> sind nur Schulseiten (ohne Personen) und die Einladungsseite wie oben beschrieben.
              </li>
            </ul>
          </section>

          <section className="stapel" id="ki">
            <Titel id="ki">KI-Funktionen{ki.usa ? " und Übermittlung in die USA" : ""}</Titel>
            <p>
              Der Tutor und alle anderen KI-Funktionen sind eine künstliche Intelligenz, kein Mensch. Der Tutor heißt „Mia“ und ist im Chat immer
              als <b>„Mia · KI-Tutor“</b> gekennzeichnet. Schreibst du ihm etwas, das nach einer Notlage klingt (z. B. Gedanken, dir etwas anzutun,
              Gewalt oder Missbrauch), antwortet er nicht mit Lernstoff, sondern weist dich auf Hilfe hin: <b>Rat auf Draht 147</b> (rund um die Uhr,
              kostenlos und anonym) und <b>Telefonseelsorge 142</b>. Ein Mensch liest dabei nicht mit. Wenn du dem Tutor schreibst, gehen deine
              Nachricht, der bisherige Verlauf des Gesprächs, ein mitgeschicktes Foto und der passende Lernstoff an <b>{ki.name}</b>. Dein Benutzername
              und dein Name werden nicht mitgeschickt.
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
                Unser Vertragspartner ist Anthropic Ireland, Limited (Dublin, Irland); verarbeitet werden die Anfragen bei Anthropic PBC in den{" "}
                <b>USA</b>. Die Übermittlung dorthin ist durch EU-Standardvertragsklauseln (Art. 46 Abs. 2 lit. c DSGVO) im Auftragsverarbeitungsvertrag
                von Anthropic abgesichert; auf das EU-US Data Privacy Framework stützen wir sie nicht. Trotzdem können US-Behörden unter Umständen auf Daten zugreifen, und du hast dort
                nicht dieselben Rechtsschutzmöglichkeiten wie in der EU. Deshalb nutzen wir die KI-Funktionen nur mit deiner <b>Einwilligung</b>, die du
                vor der ersten Nutzung gibst und jederzeit unter „Mein Konto“ widerrufen kannst. Ohne Einwilligung funktioniert alles andere ganz normal.
              </p>
            ) : (
              <p>Die Verarbeitung findet in Rechenzentren in der EU statt.</p>
            )}
            <p>
              Laut Anthropic werden Anfragen über die Programmierschnittstelle <b>nicht zum Trainieren</b> der KI verwendet und nach spätestens 30
              Tagen gelöscht; nur bei Verstößen gegen die Nutzungsregeln können sie länger aufbewahrt werden. Antworten der KI können falsch sein.
            </p>
            <p>
              Für Schüler:innen gilt die Einwilligung für alle folgenden Funktionen; ohne sie sind sie gesperrt (auch das Hochladen von Stoff in
              Gruppen, weil die KI die Dateien gleich danach liest), und jede zählt wie eine Tutor-Frage zum Tageslimit. Ausnahmen für Lehrkräfte
              stehen beim jeweiligen Punkt:
            </p>
            <ul>
              <li>
                <b>Websuche im Tutor:</b> bei aktuellen Themen, bei Fakten, die die KI nicht sicher weiß, oder wenn du Quellen brauchst, sucht der Tutor{" "}
                <b>selbst im Internet</b>. Dann sucht die KI (Anthropic, mit einem Suchanbieter) mit einem kurzen Suchbegriff, den sie aus deiner Frage
                bildet – ohne deinen Namen. Die Suche selbst führt ein Suchanbieter im Auftrag von Anthropic aus (laut Anthropics Liste der
                Unterauftragsverarbeiter derzeit Brave Search, Brave Software, Inc., USA); er bekommt nur den Suchbegriff, nicht deine Frage und
                nichts über dich. Die Quellen stehen unter der Antwort. Pro Person und Tag gibt es ein Limit an Suchen. Der Admin kann die
                Websuche ausschalten oder auf bestimmte Seiten beschränken.
              </li>
              <li>
                <b>„Erklär&apos;s mir“ und „Mündlich prüfen“</b> sind Gespräche mit dem Tutor wie alle anderen – was du erklärst, geht an die KI.
              </li>
              <li>
                <b>„Erklär&apos;s mir zurück“:</b> deine Erklärung (und deine Antwort auf die Nachfrage) geht mit dem Lernstoff des Themas an die
                KI, damit sie vergleicht, was sitzt und was fehlt. Erklärung und Rückmeldung werden 6 Monate gespeichert, danach bleibt nur der
                Prozentwert.
              </li>
              <li>
                <b>„Gemeinsam lernen“:</b> die Aufgaben eines Lernraums erstellt die KI einmal aus dem Lernstoff des Themas – auf Kosten der Person,
                die den Raum startet, und nur, wenn sie KI nutzen darf. Freie Antworten bei „Kopf an Kopf“ und die Antworten im Probetest (zur
                Gegenprüfung der Korrektur) gehen ohne Namen an die KI, aber nur von Personen, die KI nutzen dürfen; die anderen werden ohne KI
                bewertet. Bei „Jetzt du“ geht der Text der gewählten Lernseite an die KI.
              </li>
              <li>
                <b>„Schritt für Schritt lösen“:</b> die Aufgabe, deine bisherigen Schritte und der neue Schritt gehen an die KI, ohne Namen. Bei
                Aufgaben aus einer Lernseite oder einem Übungsset geht auch die Musterlösung mit, die du nicht siehst. Die KI prüft den Schritt oder gibt einen Tipp.
                Prepped speichert davon nichts.
              </li>
              {spracheAn && (
                <li id="spracheingabe">
                  <b>Spracheingabe im Tutor (🎙, „Mündlich prüfen“ mit Stimme):</b> Nur wenn du auf das Mikrofon tippst, nimmt dein Browser auf (höchstens
                  90 Sekunden). Die Aufnahme – also deine <b>Stimme</b> – geht zum Abschreiben an <b>ElevenLabs</b> (ElevenLabs Inc., USA, Speech-to-Text),
                  ohne Namen oder Benutzernamen. Zurück kommt nur der Text. <b>Prepped speichert die Aufnahme nicht</b> (sie liegt nur während des Abschreibens im
                  Arbeitsspeicher); gespeichert wird nur der abgeschriebene Text, wenn du ihn abschickst – wie eine getippte Frage im Gespräch. ElevenLabs
                  verarbeitet die Aufnahme laut eigenen Angaben nur, um den Text zu liefern. Die Fragen liest dir die Sprachausgabe deines Geräts vor (dafür geht
                  nichts an einen fremden Dienst). Die Übermittlung in die USA erfolgt auf Grundlage der EU-Standardvertragsklauseln bzw. des EU-US Data
                  Privacy Framework. Du kannst jederzeit stattdessen tippen.
                </li>
              )}
              <li>
                <b>Übungen „In eigenen Worten“ und offene Aufgaben in Probeschularbeiten und in der Probe-Matura:</b> deine Antwort geht mit Frage und
                Musterlösung an die KI, damit sie sie bewertet.
              </li>
              <li>
                <b>Eigene Übungssets, Probeschularbeiten, Probe-Matura und Vokabeln:</b> an die KI geht der Lernstoff des Themas und – falls du einen
                eingibst – dein Wunsch dazu (z. B. „mehr Textaufgaben“), sonst keine Daten von dir. Bei „Gezielt üben“, der „Probe-Schularbeit aus
                deinen Fehlern“ und beim Fehler-Training („Ähnliche Aufgaben üben“) gehen zusätzlich die betroffenen Aufgaben aus deinem Fehlerheft mit
                (Aufgabe, deine Antwort, richtige Lösung) – ohne Namen. Das Wiederholen im Fehler-Training selbst läuft ohne KI.
              </li>
              <li>
                <b>Foto der Rechnung:</b> das Foto geht mit der Aufgabe an die KI, damit sie den Fehler findet. Es wird <b>nicht gespeichert</b> – weder bei
                Prepped noch dauerhaft bei der KI. Fotografier nur dein Heft, keine Personen.
              </li>
              <li>
                <b>Schreibaufgaben:</b> dein Text geht mit Arbeitsauftrag und Kriterien an die KI. Text und Korrektur werden gespeichert, damit deine Lehrkraft sie
                sieht (12 Monate).
              </li>
              <li>
                <b>Stoff hochladen und Lernseiten bauen</b> (in Gruppen und im Baukasten, „Mach daraus eine Lernseite“): deine Dateien, ihr Titel und
                Dateiname und das Gespräch mit der KI gehen an die KI, damit sie daraus Lernseiten baut – ohne Benutzernamen. Bevor sie baut, schaut bei
                Uploads in Gruppen ein kleineres KI-Modell darüber (<b>Vorprüfung</b>, siehe „Automatisierte Entscheidungen“). Bitte lade keine Fotos von
                Personen und keine fremden Namen hoch.
              </li>
              <li>
                <b>Wissenslandkarte:</b> Lehrkräfte können sich Voraussetzungen zwischen Themen von der KI vorschlagen lassen. Dafür gehen nur Titel und
                Beschreibungen der Themen an die KI, keine Daten von Schüler:innen. Deinen Stand auf der Karte rechnet Prepped selbst, ohne KI.
              </li>
              <li>
                <b>Freie Bilder:</b> Sucht die KI beim Seitenbau ein Bild, schlägt sie nur den Suchbegriff vor. Bevor ein Bild eingebaut wird, sieht ein
                kleineres KI-Modell es sich an und prüft es auf unpassende Inhalte. Urheber:in und Lizenz liest Prepped selbst bei der Quelle, nicht die KI.
              </li>
              <li>
                <b>Seitenbau für Lehrkräfte:</b> Lehrkräfte schicken ihr Material an die KI, damit sie daraus Lernseiten baut – ohne Benutzernamen.
                Markiert eine Lehrkraft eine Datei als „Mitschrift aus dem Unterricht“, schreibt die KI sie einmal ab (auch Handschrift), damit der Tutor
                sie kennt. Für Lehrkräfte ist das Teil des Unterrichts ({unterricht}).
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
            <Titel id="teams" />
            <p>
              Lehrkräfte können ein Aufgabenblatt aus Prepped als Link in eine <b>Teams-Aufgabe</b> einbinden. Dabei gibt Prepped keine Daten an
              Microsoft weiter: In Teams steht nur der Link mit der Nummer des Blatts, Titel und Anleitung, die die Lehrkraft selbst abschickt. Wer den
              Link öffnet, kommt zu Prepped und meldet sich hier an – abgehakt und hochgeladen wird in Prepped, nicht in Teams. Für die Nutzung von
              Teams selbst gilt die Datenschutzerklärung der Schule bzw. von Microsoft.
            </p>
          </section>

          <section className="stapel" id="google-apple">
            <Titel id="google-apple" />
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
              jederzeit trennen; dann löschen wir die Verbindung (dein Prepped-Konto bleibt). Zugangsschlüssel (Tokens) für dein Google- oder
              Apple-Konto speichern wir nicht. Wir bekommen <b>kein</b> Passwort, keine Kontakte und
              keine anderen Daten aus deinem Google- oder Apple-Konto und schreiben nichts dorthin. Rechtsgrundlage ist die Erfüllung des
              Nutzungsvertrags (Art. 6 Abs. 1 lit. b DSGVO) auf deinen Wunsch hin. Weil Google bzw. Apple die Anmeldung selbst absichert (zum Beispiel
              mit eigener Bestätigung in zwei Schritten), fragt Prepped dabei keinen zusätzlichen Code ab.
            </p>
            <p>
              Google (Google Ireland Ltd., Gordon House, Barrow Street, Dublin 4, Irland) und Apple (Apple Distribution International Ltd., Hollyhill
              Industrial Estate, Cork, Irland) sind für ihre Anmeldeseite selbst verantwortlich. Sie sehen dabei, dass du dich bei Prepped anmeldest,
              und können Daten auch in die USA übermitteln; beide sind nach dem EU-US Data Privacy Framework zertifiziert. Es gelten die
              Datenschutzerklärungen von{" "}
              <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">
                Google
              </a>{" "}
              bzw.{" "}
              <a href="https://www.apple.com/legal/privacy/" target="_blank" rel="noopener noreferrer">
                Apple
              </a>
              .
            </p>
          </section>

          <section className="stapel" id="cookies">
            <Titel id="cookies" />
            <p>
              <b>Immer</b> (technisch nötig, ohne Einwilligung nach § 165 Abs. 3 TKG 2021):
            </p>
            <ul>
              <li>
                <span className="mono">prepped.session_token</span> – hält dich eingeloggt (für JavaScript nicht lesbar, nur über HTTPS); läuft nach
                14 Tagen ohne Besuch ab, spätestens 60 Tage nach dem Anmelden.
              </li>
              <li>
                Während der Anmeldung kurzlebige Cookies für den zweiten Schritt (Zwei-Faktor), Passkeys und die Anmeldung mit Google oder Apple
                (Schutz gegen gefälschte Anmeldungen) – sie verfallen nach wenigen Minuten. Setzt du bei der Zwei-Faktor-Abfrage den Haken „Diesem Gerät
                vertrauen“, merkt sich ein Cookie das 30 Tage lang.
              </li>
              <li>
                <span className="mono">prepped_einlader</span> – nur wenn du selbst einen Einladungslink öffnest, ohne angemeldet zu sein: merkt sich
                den Code der einladenden Person, damit deine Registrierung über diese Einladung klappt. Wird beim Registrieren gelöscht, sonst nach
                1 Tag.
              </li>
              <li>
                <span className="mono">farbmodus</span> – hell oder dunkel, falls du es umstellst.
              </li>
              <li>
                <span className="mono">prepped_cookies</span> – deine Auswahl im Cookie-Banner, 12 Monate.
              </li>
              <li>
                <span className="mono">prepped_sprache</span> – deine Sprache (Deutsch oder Englisch), nur wenn du sie im Sprach-Hinweis oder unten
                auf der Seite auswählst; damit öffnen sich die öffentlichen Seiten in dieser Sprache. 1 Jahr, kein Tracking.
              </li>
              <li>
                Nur beim Admin während „Als Nutzer ansehen“ (höchstens 30 Minuten): <span className="mono">prepped.admin_session</span> und{" "}
                <span className="mono">prepped_ansicht</span>.
              </li>
            </ul>
            <p>
              <b>Nur wenn du es beim Anmelden ankreuzt</b> („Auf diesem Gerät merken“):{" "}
              <span className="mono">prepped_geraet</span> – „Willkommen zurück“: merkt sich auf diesem Gerät deinen Benutzernamen, Vornamen und dein
              Profilbild, damit die Anmeldeseite dich erkennt (180 Tage). Es meldet niemanden an. Löschen kannst du es mit „Nicht du?“ auf der
              Anmeldeseite, mit „Auf diesem Gerät vergessen“ beim Abmelden oder unter Mein Konto → Sicherheit → Geräte. Ist es gesetzt, nutzen wir es
              auch, um Missbrauch beim Freunde-Einladen zu erkennen (dasselbe Gerät).
            </p>
            <p>
              <b>Nur mit deiner Einwilligung</b> (Cookie-Banner; ändern jederzeit über „Cookies“ unten auf jeder Seite):
            </p>
            <ul>
              <li>
                <b>Statistik:</b> <span className="mono">prepped_besucher</span> (eine Zufallszahl, 12 Monate) – siehe „Website und Betrieb“ oben. Die
                Besucherstatistik bleibt auf unserem Server. Zusätzlich schickt dein Browser dann Sitzungen und Ladezeiten an den Fehler-Dienst, und
                bei einem kleinen Teil der Besuche darf eine Sitzungsaufzeichnung mit unkenntlich gemachten Texten und Eingaben dorthin gehen (siehe
                „Website und Betrieb“); ob eine Sitzung aufgezeichnet wird, merkt sich dein Browser nur für die laufende Sitzung (sessionStorage,
                <span className="mono">prepped_replay</span>). Für die Nutzungsanalyse (PostHog)
                speichert dein Browser Einträge im localStorage, die mit <span className="mono">ph_</span> beginnen (eine Zufallskennung deines
                Browsers und die laufende Sitzung) – PostHog setzt keine Cookies. Ziehst du die Einwilligung zurück oder gibst du bei der Registrierung
                an, unter 14 zu sein, werden diese Einträge gelöscht.
              </li>
              <li>
                <b>Schneller laden:</b> Ein Service Worker speichert Schriften, Formel-Dateien und Programmteile auf deinem Gerät. Es werden keine Daten
                an uns geschickt. Ziehst du die Einwilligung zurück, wird der Speicher gelöscht.
              </li>
            </ul>
            <p>
              Außerdem im Speicher deines Browsers (localStorage/sessionStorage), nur bei dir und ohne dass es an uns geht: Fortschritt der Checklisten
              zu Prüfungen und Lernseiten, Merkzettel, Größe des Tutor-Fensters, das gerade offene Tutor-Gespräch, eine Frage von der Startseite, bis der
              Tutor sie abschickt, und ob du den Hinweis „Prepped als App“ weggeklickt hast. <b>Simulationen</b> (Regler und Graphen zum
              Ausprobieren) rechnen nur in deinem Browser; was du dort einstellst, geht nicht an uns und wird nicht gespeichert.
            </p>
            <p>
              <b>Prepped als App:</b> Wo es für dich freigeschaltet ist, speichert ein Service Worker die Seite „Du bist offline“ und die Lernseiten,
              die du zuletzt geöffnet hast (höchstens 30), samt ihren Inhalten und den nötigen Programmteilen auf deinem Gerät – so, wie du sie gesehen
              hast, also auch mit deinem Namen in der Kopfzeile. Damit kannst du sie ohne Netz lesen. Es wird nichts an uns geschickt. Beim Abmelden
              wird dieser Speicher gelöscht; nutzt du ein fremdes Gerät, melde dich deshalb immer ab.
            </p>
            <p>
              <b>Schutz vor Bots:</b> Beim Anmelden, Registrieren und in offenen Formularen löst dein Browser kurz eine Rechenaufgabe, die unser eigener
              Server stellt und prüft – ohne Cookie, ohne Dritte.
            </p>
            <p>
              <b>Videos von YouTube oder Vimeo</b> werden erst geladen, wenn du auf „Abspielen“ klickst. Erst dann gehen deine IP-Adresse und
              Browserdaten an diesen Anbieter (USA). <b>Links zu anderen Seiten</b> öffnen sich in einem neuen Fenster; dort gilt deren
              Datenschutzerklärung. Teilst du deinen Einladungslink über WhatsApp, öffnet sich WhatsApp mit dem Link – geschickt wird nur, was du dort
              selbst abschickst. <b>Vorlesen</b> nutzt die Sprachausgabe deines Geräts (manche Browser verwenden dafür Online-Stimmen ihres Herstellers).
              Schriften und Formel-Darstellung kommen von unserem eigenen Server, nicht von fremden Diensten.
            </p>
            <p>
              <b>Demo:</b> Wer unter „Demo“ startet, bekommt ein Beispielkonto mit erfundenen Namen. Nach 2 Stunden – oder beim Klick auf „Demo
              beenden“ – wird alles gelöscht.
            </p>
          </section>

          <section className="stapel" id="empfaenger">
            <Titel id="empfaenger" />
            <p>In unserem Auftrag und nach unseren Weisungen (Art. 28 DSGVO, mit Vertrag zur Auftragsverarbeitung):</p>
            <ul>
              <li>
                <b>Server (Hosting):</b> {b.hosting ?? PLATZHALTER}
                {/oracle/i.test(b.hosting ?? "") &&
                  ". Die Daten liegen in diesem Rechenzentrum in der EU. Oracle ist ein Konzern mit Sitz in den USA; ein Zugriff aus den USA (z. B. durch US-Behörden oder im Support-Fall) lässt sich deshalb nicht ganz ausschließen. Dafür gelten die EU-Standardvertragsklauseln im Auftragsverarbeitungsvertrag von Oracle."}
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
              {!schule && (
                <li>
                  <b>E-Mail (Postfach {b.email ?? PLATZHALTER} und Versand):</b> World4You Internet Services GmbH, Linz, Österreich – bekommt die Mails,
                  die du uns schreibst
                  {mailAn && /world4you/i.test(mk.host) ? (
                    <>
                      , und die Mails, die Prepped verschickt (Mailserver <span className="mono">{mk.host}</span>)
                    </>
                  ) : null}
                </li>
              )}
              {mailAn && (schule || !/world4you/i.test(mk.host)) && (
                <li>
                  <b>E-Mail-Versand:</b> über den Mailserver <span className="mono">{mk.host}</span> unseres E-Mail-Anbieters
                </li>
              )}
              <li>
                <b>Fehlerberichte, Leistungsdaten und Sitzungsaufzeichnung</b>: Sentry (Functional Software, Inc., USA) mit Speicherort in der EU
                (Frankfurt), als Auftragsverarbeiter. Sitzungen, Ladezeiten aus dem Browser und Aufzeichnungen nur mit deiner Einwilligung
                „Statistik“. Die Daten gehen zuerst an unseren eigenen Server und erst von dort weiter, Sentry erfährt
                deine IP-Adresse also nicht. Sentry bekommt nur die Angaben aus „Website und Betrieb“, keinen Namen, keine E-Mail-Adresse und keine
                Eingaben. Für einen Zugriff aus den USA gelten die EU-Standardvertragsklauseln bzw. das EU-US Data Privacy Framework.
              </li>
              <li>
                <b>Nutzungsanalyse</b> (nur mit deiner Einwilligung „Statistik“, nie unter 14, nie in Schulkonten): PostHog Inc., USA, als Auftragsverarbeiter. Die
                Daten werden in der EU gespeichert (Frankfurt). Sie gehen zuerst an unseren eigenen Server und erst von dort ohne IP-Adresse und ohne
                Cookies weiter (nur das Land, siehe „Website und Betrieb“; Länder-Daten: <a href="https://db-ip.com">IP Geolocation by DB-IP</a>, CC BY 4.0). PostHog bekommt nur die Angaben aus „Website und Betrieb“, keinen Namen, keine E-Mail-Adresse und keine Eingaben. Ein
                Zugriff aus den USA (etwa durch den Support von PostHog) ist möglich; dafür gelten das EU-US Data Privacy Framework bzw. die
                EU-Standardvertragsklauseln (Art. 45 bzw. Art. 46 Abs. 2 lit. c DSGVO).
              </li>
              <li>
                <b>Verfügbarkeits-Überwachung:</b> Sentry (wie oben) prüft alle paar Minuten, ob Prepped erreichbar ist, und unser Server meldet
                „läuft“ – ohne Daten von dir.
              </li>
            </ul>
            {/* Bezahlen für Plus (Schalter „bezahlen“, docs/bezahlen.md) */}
            <p id="stripe">
              <b>Zahlungen (Stripe), nur wenn Bezahlen für Plus eingeschaltet ist:</b> Kaufst du (oder kaufen deine Eltern) Plus, läuft die Zahlung
              über Stripe Payments Europe, Ltd., 1 Grand Canal Street Lower, Dublin 2, Irland („Stripe“). Name, E-Mail-Adresse, Rechnungsadresse
              und Zahlungsdaten (z. B. Kartendaten) gibst du auf der Bezahlseite <b>direkt bei Stripe</b> ein; Prepped bekommt die Zahlungsdaten
              nicht. Wir schicken Stripe nur eine interne Kennung deines Kontos (keinen Namen), den Plan, ob du oder deine Eltern zahlen, und die
              E-Mail-Adresse der zahlenden Person. Von Stripe bekommen wir die Nummern von Kunde und Abo, den Stand des Abos und das Ende der bezahlten
              Laufzeit. Kündigen, Zahlungsmittel ändern und Rechnungen ansehen geht im Kundenportal von Stripe. Für die Zahlungsabwicklung selbst
              (z. B. Prüfung auf Betrug, Pflichten als Zahlungsdienstleister) ist Stripe eigenständig verantwortlich; Stripe verarbeitet Daten auch
              in den USA (Stripe, Inc.), abgesichert durch das EU-US Data Privacy Framework bzw. EU-Standardvertragsklauseln. Es gilt die{" "}
              <a href="https://stripe.com/at/privacy" target="_blank" rel="noopener noreferrer">
                Datenschutzerklärung von Stripe
              </a>
              .{" "}
              {stripeVerkaeufer ? (
                <>
                  Verkäufer von Plus ist dabei <b>Stripe</b> (bzw. das Unternehmen, das Stripe dafür benennt) als „Merchant of Record“: Stripe stellt
                  die Rechnung aus, kümmert sich um die Umsatzsteuer und ist für diese Daten und ihre Aufbewahrung selbst verantwortlich.
                </>
              ) : (
                <>
                  Rechnungen und Zahlungsbelege liegen in unserem Konto bei Stripe. Als Buchhaltungsunterlagen müssen wir sie <b>7 Jahre</b>{" "}
                  aufbewahren (Art. 6 Abs. 1 lit. c DSGVO i. V. m. § 132 BAO), auch wenn du dein Konto löschst. In der Datenbank von Prepped selbst
                  liegen keine Rechnungen.
                </>
              )}{" "}
              Rechtsgrundlage für die Zahlung ist der Kaufvertrag (Art. 6 Abs. 1 lit. b DSGVO).
            </p>
            <p>
              <b>Freie Bilder:</b> Sucht jemand im Baukasten oder die KI beim Seitenbau ein Bild, fragt <b>unser Server</b> bei Wikimedia Commons
              (Wikimedia Foundation, USA), der Bildersammlung der NASA (USA) und bei Openverse (WordPress.org) an. Diese Dienste bekommen nur den
              Suchbegriff, nicht deine IP-Adresse und nichts über dich. Ein ausgewähltes Bild kopieren wir auf unseren Server; wer die Lernseite
              ansieht, lädt es von dort, nicht von der Quelle. Erst wenn du auf den Link zur Quelle oder zur Lizenz tippst, öffnest du deren Seite.
            </p>
            <p>
              <b>Sacré Coeur:</b> Wir betreiben auch die Lernplattform der Schule Sacré Coeur (sacrecoeur.prepped.at) mit eigener Datenbank. Damit
              Nutzer:innen von dort sich auch auf prepped.at anmelden können, fragt unser Server beim Anmelden dort nach, ob es ein Konto mit dem
              eingegebenen Benutzernamen bzw. der E-Mail-Adresse gibt (mitgeschickt werden nur dieser Name und deine IP-Adresse für den Schutz gegen
              Passwort-Raten, nie dein Passwort), und leitet dich gegebenenfalls dorthin weiter. Rechtsgrundlage: {interesse}.
            </p>
            <p>
              Eigenständig verantwortlich und nur, wenn du sie selbst aufrufst: YouTube bzw. Vimeo (beim Abspielen eines Videos), verlinkte Websites,
              Microsoft (wenn du Teams nutzt), Google bzw. Apple (wenn du dich damit anmeldest), WhatsApp (wenn du darüber teilst), Stripe (wenn
              du Plus kaufst, siehe oben). Nutzt du Prepped
              über deine Schule, bekommt die Schule die Daten, die sie als Verantwortliche braucht (siehe „Wenn du Prepped über deine Schule
              nutzt“). Andere Empfänger gibt es nicht; wir verkaufen keine Daten. Behörden bekommen Daten nur, wenn ein Gesetz uns dazu verpflichtet – etwa bei Hinweisen auf
              eine Straftat, die Leben oder Sicherheit von Personen bedroht (Art. 18 Digital Services Act).
            </p>
          </section>

          <section className="stapel" id="pflicht">
            <Titel id="pflicht" />
            <p>
              Für ein Konto brauchen wir einen Benutzernamen und eine E-Mail-Adresse – ohne sie geht kein Login. Alles andere ist freiwillig: Name,
              Schule, Profilbild, KI-Funktionen, Fotos, Uploads, Mitschriften, Statistik-Cookies, Anmeldung mit Google oder Apple, der Kauf von Plus.
              Wer sie nicht nutzt,
              kann Prepped trotzdem verwenden. Bist du unter 14 und möchtest die KI-Funktionen nutzen, brauchen wir die E-Mail-Adresse eines
              Elternteils.
            </p>
          </section>

          <section className="stapel" id="automatisch">
            <Titel id="automatisch" />
            <p>
              Es gibt keine Entscheidungen, die dich rechtlich oder ähnlich erheblich betreffen und allein von einem Computer getroffen werden (Art. 22
              DSGVO), und kein Profiling zu Werbezwecken. Wenn die KI eine Übung oder Probeschularbeit bewertet, ist das nur eine Übungshilfe für dich –
              Noten und alles, was im Unterricht zählt, entscheiden Lehrkräfte.
            </p>
            <p>Zwei automatische Prüfungen gibt es, jeweils mit Menschen dahinter:</p>
            <ul>
              <li>
                <b>Vorprüfung von Uploads in Gruppen:</b> Ein KI-Modell schaut, ob die Dateien Schulstoff sind, ob Personen darauf zu erkennen sind und
                ob etwas beleidigend oder unpassend ist. Ist etwas klar unpassend, baut Prepped daraus keine Lernseite und sagt dir, warum; ist die KI
                unsicher, geht es weiter und ein Mensch (der Admin) schaut es sich an. Du kannst jederzeit per E-Mail verlangen, dass ein Mensch die
                Entscheidung überprüft.
              </li>
              <li>
                <b>Missbrauchsprüfung beim Freunde-Einladen:</b> Kommt eine Einladung vom selben Gerät oder von einer Wegwerf-Adresse, zählt sie erst,
                wenn der Admin sie geprüft hat. Am Konto selbst ändert das nichts.
              </li>
            </ul>
          </section>

          <section className="stapel" id="sicherheit">
            <Titel id="sicherheit" />
            <p>
              Verbindung nur verschlüsselt (HTTPS), Passwörter nur als Argon2-Hash, auf Wunsch Zwei-Faktor-Anmeldung und Passkeys, Schutz gegen
              Passwort-Raten, strenge Sicherheits-Header, getrennte Zugriffsrechte in der Datenbank für private Daten (jede Person sieht nur ihre
              eigenen), Datenbank nicht aus dem Internet erreichbar, verschlüsselt gespeicherte Zugangsschlüssel und Mail-Inhalte, regelmäßige Backups
              und Updates. Bei besonders wichtigen Admin-Aktionen fragt Prepped den zweiten Faktor erneut ab; dass er bestätigt wurde, merkt sich
              die Sitzung danach 10 Minuten lang.
            </p>
          </section>

          <section className="stapel" id="rechte">
            <Titel id="rechte" />
            <ul>
              <li>
                <b>Auskunft</b> und Kopie deiner Daten (Art. 15 DSGVO) – am schnellsten unter <Link href="/konto/daten">Mein Konto</Link> → „Meine Daten
                herunterladen“.
              </li>
              <li>
                <b>Berichtigung</b> (Art. 16) – vieles kannst du unter „Mein Konto“ selbst ändern.
              </li>
              <li>
                <b>Löschung</b> (Art. 17) – <Link href="/konto/daten">Mein Konto</Link> → „Konto löschen“; Tutor-Gespräche, Übungen, Vokabellisten und
                Noten auch einzeln.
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
            <Titel id="kinder" />
            <p>
              In Österreich darf man ab 14 Jahren selbst in die Datenverarbeitung einwilligen (§ 4 Abs. 4 DSG). Deshalb fragen wir bei der Registrierung
              (oder spätestens, bevor du eine KI-Funktion zum ersten Mal nutzt, dazu gehört auch das Hochladen von Stoff), ob du mindestens 14 bist.
              Ein Geburtsdatum speichern wir nicht, nur Ja oder Nein. Wer jünger ist, kann KI-Funktionen nur mit Zustimmung der Eltern nutzen.
              Bei neueren KI-Funktionen („Erklär&apos;s mir zurück“, „Schritt für Schritt lösen“, Probe-Matura, „Ähnliche Aufgaben üben“ im
              Fehler-Training) gilt das auch, solange du die Frage
              noch nicht mit „mindestens 14“ beantwortet hast.
            </p>
            <p>
              Bist du jünger, schicken wir auf deinen Wunsch eine E-Mail an einen Elternteil. Erst wenn dort auf „Zustimmen“ getippt wird, kannst du die
              KI-Funktionen nutzen – ein Häkchen von dir selbst reicht dafür nicht. Lernseiten, Lernkarten, Gruppen und alles ohne KI gehen
              sofort. Hast du „unter 14“ angegeben, kannst du das nicht selbst auf „mindestens 14“ ändern; dafür braucht es die Bestätigung deiner
              Eltern. Wir speichern dafür die <b>E-Mail-Adresse der Eltern</b>, wann angefragt, zugestimmt oder widerrufen wurde (als Nachweis, bis
              dein Konto gelöscht wird) und die Links in der Mail (nur als Hash). Rechtsgrundlage: Art. 6 Abs. 1 lit. c i. V. m. Art. 8 DSGVO und
              § 4 Abs. 4 DSG. Eltern können die Zustimmung jederzeit über den <b>Widerrufslink in der Mail</b> (oder per Mail an die Adresse oben)
              widerrufen – dann sind die KI-Funktionen sofort wieder gesperrt. Ihre Rechte für ihr Kind machen sie über die Adresse oben geltend.
            </p>
            <p>
              <b>Statistik:</b> Die Nutzungsanalyse (PostHog) und die Sitzungsaufzeichnung beim Fehler-Dienst sind für unter 14-Jährige ausgeschaltet –
              auch wenn im Cookie-Banner „Statistik“ erlaubt ist und auch mit Zustimmung der Eltern. Das gilt in deinem Konto, solange du nicht mit
              „Ja, mindestens 14“ geantwortet hast (also auch, wenn du die Frage noch nicht beantwortet hast). Wählst du bei der Registrierung „unter
              14“, wird die Messung sofort beendet und die Kennung in deinem Browser gelöscht. Ohne Konto wissen wir dein Alter nicht: Bist du unter 14,
              wähle im Cookie-Banner bitte „Nur nötige“ – oder frag zuerst deine Eltern.
            </p>
            <p>
              <b>Schulkonten:</b> In Konten mit Schulbezug (Lehrkräfte, Schul-Admins, Mitglieder einer Schule, Schüler:innen in einer Klasse oder einem
              Kurs) sind die Nutzungsanalyse (PostHog) und die Sitzungsaufzeichnung beim Fehler-Dienst immer aus – unabhängig vom Alter und vom
              Cookie-Banner. Das Cookie-Banner sagt das dort bei „Statistik“ dazu.
            </p>
            <p>
              Zum Schutz von Kindern zeigen wir bei unter 14-Jährigen auf der öffentlichen Einladungsseite keinen Namen und zeigen niemandem außer dem
              Admin, ob jemand unter 14 ist. Personen, Nachrichten und Gruppen kann jede:r <b>melden</b>, Personen kann man <b>blockieren</b>;
              Meldungen prüft der Admin, und wer etwas entfernt bekommt, erfährt warum.
            </p>
          </section>

          <section className="stapel" id="aenderungen">
            <Titel id="aenderungen" />
            <p>
              Wenn sich etwas Wesentliches ändert, zum Beispiel ein Dienst dazukommt, passen wir diese Seite an. Betrifft die Änderung die
              KI-Funktionen, fragen wir dich vor der nächsten KI-Nutzung erneut um deine Einwilligung. Ändert sich, was unter „Statistik“ im
              Cookie-Banner passiert, fragen wir dich dort neu.
            </p>
            <p className="leise klein">
              Siehe auch: <Link href="/nutzungsbedingungen">Nutzungsbedingungen</Link> · <Link href="/impressum">Impressum</Link>
            </p>
          </section>
        </>
      )}
    </RechtsRahmen>
  );
}
