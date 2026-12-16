import type { Metadata } from "next";
import Link from "next/link";
import { oeffentlicheSeite } from "@/lib/suchmaschinen";
import { betreiberLesen, NUTZUNGSBEDINGUNGEN_STAND, PLATZHALTER } from "@/lib/rechtliches";
import { datumLang } from "@/lib/oeffentlich";
import RechtsRahmen, { inhaltAus, titelFuer } from "@/components/oeffentlich/RechtsRahmen";
import { spracheAktuell } from "@/lib/sprache-server";
import { IDS, TEXTE } from "./texte";
import Englisch from "./englisch";

export async function generateMetadata(): Promise<Metadata> {
  const sprache = await spracheAktuell();
  const t = TEXTE[sprache];
  return oeffentlicheSeite({ titel: t.meta.titel, beschreibung: t.meta.beschreibung, pfad: "/nutzungsbedingungen", sprache });
}

const Titel = titelFuer(IDS, TEXTE.de.inhalt);

/**
 * Nutzungsbedingungen. Enthalten auch die Angaben, die der Digital Services Act (Verordnung (EU) 2022/2065) von
 * Hosting-Diensten verlangt: Kontaktstelle (Art. 11, 12), Moderationsregeln in den AGB (Art. 14), Melde- und
 * Abhilfeverfahren (Art. 16) und Begründung von Entscheidungen (Art. 17). Haftungsregeln im Rahmen des KSchG.
 * Englisch (/en/terms): Übersetzung in englisch.tsx, nur zur Information – bei Änderungen dort mitziehen.
 */
export default async function NutzungsbedingungenSeite() {
  const [b, sprache] = await Promise.all([betreiberLesen(), spracheAktuell()]);
  const t = TEXTE[sprache];
  const platzhalter = t.platzhalter ?? PLATZHALTER;
  const mail = b.email ?? platzhalter;
  return (
    <RechtsRahmen
      sprache={sprache}
      aktiv="nutzungsbedingungen"
      titel={t.titel}
      lead={t.lead}
      stand={datumLang(NUTZUNGSBEDINGUNGEN_STAND, sprache)}
      kurz="kurz"
      inhalt={inhaltAus(IDS, t.inhalt)}
    >
      {sprache === "en" ? (
        <Englisch name={b.name ?? platzhalter} adresse={b.adresse ?? platzhalter} mail={mail} />
      ) : (
        <>
          <section className="o-kurz-box" id="kurz">
            <h2>Kurz gesagt</h2>
            <ul>
              <li>Prepped ist eine Lernhilfe. Sie ersetzt nicht den Unterricht, und für deine Noten bist du selbst verantwortlich.</li>
              <li>Die KI kann sich irren. Prüf wichtige Antworten nach.</li>
              <li>
                Lernseiten, die du oder andere Schüler:innen hochladen und die die KI daraus baut, prüft niemand vorher. Du nutzt sie auf eigene
                Verantwortung.
              </li>
              <li>Lade nur hoch, was du teilen darfst – keine Fotos von anderen Personen, nichts Beleidigendes, nichts Verbotenes.</li>
              <li>
                Siehst du etwas Falsches oder Unpassendes, schreib an <span className="mono">{mail}</span>, nutze auf Lernseiten „Fehler melden“ oder
                bei Personen, Nachrichten und Gruppen „Melden“. Wer dich stört, kannst du blockieren.
              </li>
              <li>Du kannst dein Konto jederzeit löschen.</li>
            </ul>
          </section>

          <section className="stapel" id="geltung">
            <Titel id="geltung" />
            <p>
              Diese Bedingungen gelten für die Nutzung von Prepped (prepped.at und die Prepped-App) zwischen dir und dem Betreiber{" "}
              <b>{b.name ?? PLATZHALTER}</b>, {b.adresse ?? PLATZHALTER} (siehe <Link href="/impressum">Impressum</Link>). Wie wir mit deinen Daten
              umgehen, steht in der <Link href="/datenschutz">Datenschutzerklärung</Link>.
            </p>
            <p>
              Nutzt du Prepped über deine Schule, kann die Schule zusätzliche Regeln haben (z. B. die Hausordnung). Für Schulen, mit denen wir eine
              eigene Vereinbarung haben, geht diese Vereinbarung vor.
            </p>
          </section>

          <section className="stapel" id="konto">
            <Titel id="konto" />
            <ul>
              <li>Gib bei der Registrierung richtige Angaben an. Ein Konto ist für genau eine Person.</li>
              <li>
                Halte dein Passwort, deine Anmelde-Codes und Ersatzcodes geheim. Merkst du, dass jemand anderer dein Konto nutzt, ändere dein Passwort,
                melde unter „Mein Konto → Sicherheit“ alle anderen Geräte ab und schreib uns.
              </li>
              <li>
                Bist du <b>unter 14</b>, kannst du Prepped nutzen, für die KI-Funktionen brauchst du aber die Zustimmung deiner Eltern (Details in der{" "}
                <Link href="/datenschutz#kinder">Datenschutzerklärung</Link>). Ein Häkchen von dir selbst reicht dafür nicht: Wir schicken deinen Eltern
                eine E-Mail, und erst ihre Zustimmung schaltet die KI frei. Auch von „unter 14“ auf „mindestens 14“ wechseln kannst du nur mit der
                Bestätigung deiner Eltern. Deine Eltern können ihre Zustimmung jederzeit über den Link in dieser Mail widerrufen. Bist du minderjährig,
                sprich am besten mit deinen Eltern über Prepped.
              </li>
              <li>Dein Benutzername darf niemanden beleidigen, keine fremde Person oder Marke nachahmen und keine Werbung sein.</li>
            </ul>
          </section>

          <section className="stapel" id="leistung">
            <Titel id="leistung" />
            <p>
              Prepped bietet Lernseiten, Übungen, Lernkarten, KI-Funktionen und Werkzeuge für Klassen und Lerngruppen. Die Inhalte erstellen Lehrkräfte,
              Schüler:innen und wir – zum Teil mit Hilfe von KI. Wir geben uns Mühe, dass alles stimmt, können das aber nicht garantieren. Maßgeblich
              ist, was im Unterricht und in den Unterlagen deiner Lehrkraft steht. Einen bestimmten Lernerfolg oder bestimmte Noten versprechen wir
              nicht.
            </p>
            <p>
              Wir entwickeln Prepped laufend weiter. Funktionen können sich ändern, dazukommen oder wegfallen; manche gibt es zuerst nur für einen Teil
              der Nutzer:innen zum Ausprobieren. Wir bemühen uns, dass Prepped immer erreichbar ist, können das aber nicht zusichern – zum Beispiel bei
              Wartungen oder Störungen. Sichere Inhalte, die dir wichtig sind, auch selbst (z. B. mit „Meine Daten herunterladen“).
            </p>
          </section>

          <section className="stapel" id="ki">
            <Titel id="ki" />
            <ul>
              <li>
                Der Tutor, die Bewertung von Antworten, Probeschularbeiten, Podcasts und der Bau von Lernseiten nutzen <b>künstliche Intelligenz</b>.
                Wenn du mit dem Tutor schreibst, schreibst du mit einer KI („Mia · KI-Tutor“), nicht mit einem Menschen. In einer Notlage weist der
                Tutor auf Rat auf Draht (147) und die Telefonseelsorge (142) hin – er ersetzt keine Hilfe durch Menschen. Von der KI erzeugte Übungen, Probeschularbeiten und Podcasts sind als solche gekennzeichnet.
              </li>
              <li>
                KI-Antworten können <b>falsch oder unvollständig</b> sein. Sie sind eine Lernhilfe, keine Bewertung – Noten vergeben nur Lehrkräfte.
              </li>
              <li>
                Nutze die KI zum Lernen, nicht zum Schummeln: Bei Schularbeiten, Tests und Hausübungen gelten die Regeln deiner Schule und Lehrkraft.
              </li>
              <li>
                Für die KI-Funktionen gibt es Tages- und Monatsgrenzen. Wir dürfen sie anpassen oder eine KI-Funktion vorübergehend abschalten, etwa wenn
                die Kosten zu hoch werden oder ein Missbrauch droht.
              </li>
              <li>
                <b>Selbst gebaute Lernseiten:</b> Lädst du deinen Stoff über „+ Hochladen“ hoch, baut die KI daraus sofort Lernseiten – ohne dass eine
                Lehrkraft oder wir sie vorher prüfen. Das gilt auch für Lernseiten, die andere Schüler:innen so gebaut haben. Sie können Fehler enthalten;
                du nutzt sie <b>auf eigene Verantwortung</b>. Findest du einen Fehler, nutze „Fehler melden“.
              </li>
              <li>
                <b>Mit der Klasse teilen:</b> Ab 14 kannst du selbst gebaute Lernseiten mit einem Knopf mit deiner Klasse teilen – ohne Prüfung
                durch eine Lehrkraft oder uns. Du bist dafür verantwortlich, was du teilst: keine Fotos von Personen, keine privaten Daten, nichts
                Beleidigendes, nichts, woran andere die Rechte haben. Du kannst das Teilen jederzeit beenden. Wird eine geteilte Seite als unpassend
                oder wegen Urheberrecht gemeldet, ist sie sofort wieder nur für dich sichtbar, bis wir sie uns angesehen haben; wir können geteilte
                Seiten auch selbst zurückziehen oder löschen.
              </li>
              <li>Versuche nicht, die KI dazu zu bringen, verbotene, gefährliche oder unpassende Inhalte zu erzeugen.</li>
            </ul>
          </section>

          <section className="stapel" id="inhalte">
            <Titel id="inhalte" />
            <p>
              „Deine Inhalte“ sind alles, was du in Prepped hochlädst oder schreibst: Mitschriften, Fotos, Dateien, Lernseiten aus dem Baukasten,
              Fragen, Kommentare, Vokabellisten und Ähnliches.
            </p>
            <ul>
              <li>
                <b>Sie bleiben deine.</b> Du gibst uns nur das Recht, sie so weit zu speichern, zu verarbeiten (auch mit KI) und anzuzeigen, wie es für
                die Funktion nötig ist, die du nutzt – zum Beispiel, damit deine Gruppe oder deine Lehrkraft sie sieht oder die KI daraus eine Lernseite
                baut. Dieses Recht ist kostenlos und nicht exklusiv.
              </li>
              <li>
                Teilst du etwas in einer <b>Gruppe</b> oder Klasse, dürfen die Mitglieder es dort nutzen, und es bleibt dort auch, wenn du später
                austrittst oder dein Konto löschst (dann ohne deinen Namen). Gruppen-Admins können es bearbeiten oder löschen. Wird eine Gruppe an den
                nächsten Jahrgang weitergegeben, gehen die Lernseiten mit.
              </li>
              <li>
                Geteilt werden dabei nur die <b>Lernseiten</b>, die die KI aus deinem Stoff baut – deine <b>Originaldateien</b> (Fotos, PDFs, Scans)
                sehen die anderen Mitglieder nicht. Ausnahme: Material, das eine Lehrkraft für ihre eigene Klasse hochlädt.
              </li>
              <li>
                Baust du über „+ Hochladen“ Lernseiten <b>nur für dich</b> (ein Fach gewählt, keine Gruppe), sehen sie zuerst nur du, die Lehrkräfte
                deiner Kurse in diesem Fach und wir. Für deine Klasse oder für alle freigeben dürfen wir sie <b>nur, wenn du dem vorher ausdrücklich
                zustimmst</b> (wir fragen dich dafür); dann bleiben sie auch, wenn du später dein Konto löschst – ohne deinen Namen. Löschen dürfen wir
                sie jederzeit. Trägst du dabei eine Prüfung ein und die Seiten werden mit deiner Zustimmung für deine Klasse freigegeben, gilt auch der
                Prüfungstermin für die ganze Klasse. Was nicht freigegeben ist, wird mit deinem Konto gelöscht.
              </li>
              <li>
                Lade nur hoch, was du <b>teilen darfst</b>: eigene Mitschriften, eigene Fotos von Tafel und Heft, Arbeitsblätter deiner Lehrkraft für
                deine Gruppe. Seiten aus Schulbüchern oder fremdes Material nur, soweit das Urheberrecht es für den Unterricht erlaubt, und nur in
                kleinen Teilen. Keine Fotos, auf denen andere Personen zu erkennen sind, und keine fremden Namen oder Daten.
              </li>
              <li>
                Lernseiten, Übungen und Materialien von Lehrkräften und von uns sind urheberrechtlich geschützt. Du darfst sie zum Lernen nutzen, aber
                nicht veröffentlichen, verkaufen oder außerhalb von Prepped weitergeben, außer es ist ausdrücklich erlaubt.
              </li>
            </ul>
          </section>

          <section className="stapel" id="regeln">
            <Titel id="regeln" />
            <p>Nicht erlaubt ist in Prepped insbesondere:</p>
            <ul>
              <li>Rechtswidrige Inhalte, z. B. Hetze, Drohungen, Darstellungen von Gewalt oder sexuellen Handlungen, Verletzungen von Urheberrechten.</li>
              <li>Andere beleidigen, bloßstellen, belästigen oder mobben – auch in Benutzernamen, Gruppennamen und Challenges.</li>
              <li>Fotos oder Daten anderer Personen ohne deren Erlaubnis hochladen.</li>
              <li>Werbung, Spam, Kettenbriefe, Links zu schädlichen Seiten.</li>
              <li>
                Prepped stören oder angreifen: Sicherheitslücken ausnutzen, fremde Konten nutzen, automatisiert Inhalte abgreifen, die KI-Grenzen
                umgehen.
              </li>
              <li>Das Einladungsprogramm austricksen, etwa mit erfundenen Konten oder Wegwerf-Adressen.</li>
            </ul>
            <p>
              Findest du eine Sicherheitslücke, schreib uns bitte an <span className="mono">{mail}</span>, statt sie auszunutzen – danke!
            </p>
          </section>

          <section className="stapel" id="melden">
            <Titel id="melden" />
            <p>
              <b>So meldest du etwas:</b> Schreib uns jederzeit an{" "}
              <span className="mono">{mail}</span> – das geht auch ohne Konto. Wo freigeschaltet, gibt es auf Lernseiten außerdem den Knopf „Fehler
              melden“ und bei Personen, Nachrichten und Gruppen den Knopf „Melden“. Personen kannst du außerdem blockieren. Nenne uns bitte, wo genau der Inhalt steht (Link), warum er
              aus deiner Sicht rechtswidrig oder unpassend ist, und – außer bei Hinweisen auf Darstellungen sexuellen Kindesmissbrauchs – deinen Namen
              und deine E-Mail-Adresse.
            </p>
            <p>
              <b>Was wir tun:</b> Wir prüfen jede Meldung zügig, sorgfältig und unvoreingenommen durch einen Menschen. Bei Uploads in Gruppen hilft
              vorher eine automatische Vorprüfung (siehe <Link href="/datenschutz#automatisch">Datenschutzerklärung</Link>): Klar unpassende Uploads
              werden gar nicht erst zu Lernseiten, unsichere schaut sich ein Mensch an. Ist ein Inhalt rechtswidrig oder verstößt er gegen diese
              Regeln, können wir ihn entfernen oder ausblenden, eine Funktion für dich einschränken oder – bei schweren oder wiederholten Verstößen –
              dein Konto vorübergehend oder dauerhaft sperren. Dabei berücksichtigen wir, wie schwer der Verstoß ist, ob er absichtlich war und wie alt
              du bist; in leichten Fällen gibt es zuerst einen Hinweis.
            </p>
            <p>
              <b>Begründung:</b> Wer gemeldet hat, erfährt unsere Entscheidung – in Prepped im Postfach, mit Begründung auch per E-Mail, sonst per Antwort auf die E-Mail. Entfernen oder sperren wir etwas von dir,
              sagen wir dir, was wir gemacht haben, warum, auf welche Regel wir uns stützen und ob dabei eine automatische Prüfung beteiligt war
              (Art. 17 Digital Services Act).
            </p>
            <p>
              <b>Nicht einverstanden?</b> Schreib uns innerhalb von 6 Monaten an <span className="mono">{mail}</span>. Eine andere Person als die, die
              zuerst entschieden hat, sieht sich die Sache erneut an, wenn möglich. Unabhängig davon kannst du dich an die Gerichte wenden.
            </p>
          </section>

          <section className="stapel" id="kontakt">
            <Titel id="kontakt" />
            <p>
              Zentrale Kontaktstelle für Nutzer:innen sowie für Behörden der EU-Mitgliedstaaten, die EU-Kommission und das Europäische Gremium für
              digitale Dienste (Art. 11 und 12 Digital Services Act): <span className="mono">{mail}</span>. Du kannst uns auf <b>Deutsch</b> oder{" "}
              <b>Englisch</b> schreiben. Du erreichst dort Menschen, keinen Chatbot.
            </p>
          </section>

          <section className="stapel" id="plan">
            <Titel id="plan" />
            <p>
              Prepped ist in der Grundversion kostenlos. Zusätzliche Funktionen („Plus“) gibt es derzeit nur über Codes, über deine Schule oder als
              Belohnung fürs Einladen – bezahlen kann man in Prepped noch nicht. Ein Plus-Zugang gilt für die angegebene Zeit und läuft danach von
              selbst aus; es entstehen dir keine Kosten und kein Abo. Codes sind persönlich, nicht übertragbar und nicht in Geld einlösbar. Welche
              Funktionen zu welchem Plan gehören, steht unter <Link href="/preise">Preise</Link>. Führen wir einmal bezahlte Pläne ein, gelten dafür
              eigene Bedingungen, denen du vor dem Kauf zustimmst.
            </p>
          </section>

          <section className="stapel" id="haftung">
            <Titel id="haftung" />
            <ul>
              <li>
                Für Schäden, die wir <b>vorsätzlich oder grob fahrlässig</b> verursachen, haften wir unbeschränkt.
              </li>
              <li>
                Für <b>Personenschäden</b> (Verletzung von Leben, Körper oder Gesundheit) haften wir unbeschränkt – auch bei leichter Fahrlässigkeit.
                Ebenso unberührt bleibt die Haftung nach dem Produkthaftungsgesetz.
              </li>
              <li>
                Für <b>andere Schäden</b>, die wir nur <b>leicht fahrlässig</b> verursachen (z. B. verlorene Lernstände), haften wir nicht. Bist du
                Verbraucher:in, ist das nach § 6 Abs. 1 Z 9 Konsumentenschutzgesetz zulässig, weil Personenschäden ausgenommen sind; weitere zwingende
                Rechte als Verbraucher:in (etwa Gewährleistung bei einem bezahlten Plan) schränken wir damit nicht ein.
              </li>
              <li>
                <b>KI-Inhalte</b> (Antworten des Tutors, KI-gebaute Lernseiten, Übungen, Bewertungen und Podcasts) entstehen automatisch und können
                Fehler enthalten. Prüf wichtige Angaben nach; maßgeblich ist, was im Unterricht gilt.
              </li>
              <li>
                Für Inhalte, die andere Nutzer:innen hochladen, und für verlinkte fremde Seiten sind wir erst verantwortlich, wenn wir von einem
                Rechtsverstoß wissen – dann entfernen wir ihn unverzüglich.
              </li>
            </ul>
          </section>

          <section className="stapel" id="ende">
            <Titel id="ende" />
            <p>
              Du kannst dein Konto jederzeit unter <Link href="/konto/daten">Mein Konto → Daten &amp; Privatsphäre</Link> löschen. Wir können die
              Nutzung mit einer Frist von 4 Wochen beenden (z. B. wenn wir Prepped einstellen) und sagen dir das per E-Mail, damit du deine Daten
              vorher herunterladen kannst. Bei schweren oder wiederholten Verstößen gegen diese Regeln können wir ein Konto sofort sperren (siehe
              „Inhalte melden und was wir tun“). Konten von Schulen und Lehrkräften verwalten auch Schul-Admins.
            </p>
          </section>

          <section className="stapel" id="aenderungen">
            <Titel id="aenderungen" />
            <p>
              Wenn sich Prepped ändert, passen wir diese Bedingungen an. Wesentliche Änderungen kündigen wir mindestens 4 Wochen vorher per E-Mail
              oder in Prepped an. Bist du nicht einverstanden, kannst du dein Konto bis dahin löschen. Änderungen, die dich schlechter stellen, gelten
              nur, wenn du ihnen zustimmst.
            </p>
          </section>

          <section className="stapel" id="recht">
            <Titel id="recht" />
            <p>
              Es gilt österreichisches Recht ohne die Verweisungsnormen des internationalen Privatrechts und ohne das UN-Kaufrecht. Bist du
              Verbraucher:in, behältst du den Schutz der zwingenden Bestimmungen des Staates, in dem du lebst, und kannst an deinem Wohnsitz klagen
              und geklagt werden (§ 14 KSchG). Sollte eine Bestimmung unwirksam sein, bleiben die übrigen gültig.
            </p>
            <p className="leise klein">
              Siehe auch: <Link href="/datenschutz">Datenschutzerklärung</Link> · <Link href="/impressum">Impressum</Link>
            </p>
          </section>
        </>
      )}
    </RechtsRahmen>
  );
}
