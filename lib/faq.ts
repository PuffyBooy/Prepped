/**
 * Fragen und Antworten der öffentlichen Seiten (Etappe 6, Texte von Alex abgestimmt). Eine Quelle für die Seiten
 * (Startseite, /faq) und die strukturierten Daten für Suchmaschinen (FAQPage in app/StrukturDaten.tsx).
 * Antworten mit dem Startphase-Datum hängen an der Einstellung im Admin (lib/oeffentlich.ts), nie fest im Code.
 * Mehrsprachig (lib/sprache.ts): startFragen/faqGruppen nehmen die Sprache (Standard Deutsch); Links über link().
 * Das Datum in `lage.sp` kommt schon in der Sprache der Seite (startphaseOeffentlich).
 */
import type { OeffentlicheLage } from "@/lib/oeffentlich";
import { PLUS_PREIS } from "@/lib/plus-preise";
import { link, type Sprache } from "@/lib/sprache";

type Lage = Pick<OeffentlicheLage, "sp" | "kiUsa" | "unter14">;

/** Ein Stück Antwort: Text oder Link */
export type AntwortTeil = string | { text: string; href: string };
export type Frage = { f: string; a: AntwortTeil[] };
export type FragenGruppe = { id: string; kat: string; titel: string; fragen: Frage[] };

/** Antwort als reiner Text (für JSON-LD und die Suche) */
export const antwortText = (a: AntwortTeil[]) => a.map((t) => (typeof t === "string" ? t : t.text)).join("");

function gratisAntwort({ sp, unter14 }: Lage, lang: boolean, sprache: Sprache): AntwortTeil[] {
  if (sprache === "en") return gratisAntwortEn({ sp, unter14 }, lang);
  const u14 = unter14 ? " Unter 14 schalten wir die KI-Funktionen frei, sobald deine Eltern per Mail zugestimmt haben." : "";
  if (!sp) return [`Ja. Der Gratis-Plan bleibt gratis. Für mehr KI gibt es Plus.${u14}`];
  const gruender =
    sp.gruenderMonate > 0
      ? lang
        ? ` Wer sich bis dahin registriert, bekommt zusätzlich ${sp.gruenderMonate} Monate Plus geschenkt.`
        : ` Wer sich bis dahin registriert, bekommt danach noch ${sp.gruenderMonate} Monate Plus (Gründer-Vorteil).`
      : "";
  // Rechts-Check R5: klar sagen, dass danach kein Abo von selbst beginnt
  return lang
    ? [`Ja. In der Startphase bis ${sp.bis} ist alles gratis, auch Plus. Danach bleibt der Gratis-Plan.${gruender} Es startet kein Abo.${u14}`]
    : [`Ja. Bis ${sp.bis} ist alles gratis, auch Plus. Danach bleibt der Gratis-Plan.${gruender} Es startet kein Abo.${u14}`];
}

function gratisAntwortEn({ sp, unter14 }: Pick<Lage, "sp" | "unter14">, lang: boolean): AntwortTeil[] {
  const u14 = unter14 ? " If you are under 14, we unlock the AI features as soon as your parents have agreed by email." : "";
  if (!sp) return [`Yes. The free plan stays free. For more AI, there is Plus.${u14}`];
  const gruender =
    sp.gruenderMonate > 0
      ? lang
        ? ` Sign up by then and you also get ${sp.gruenderMonate} months of Plus as a gift.`
        : ` Sign up by then and you get ${sp.gruenderMonate} more months of Plus afterwards (founder bonus).`
      : "";
  return lang
    ? [`Yes. During the launch phase until ${sp.bis}, everything is free, including Plus. After that, the free plan stays.${gruender} No subscription starts.${u14}`]
    : [`Yes. Until ${sp.bis}, everything is free, including Plus. After that, the free plan stays.${gruender} No subscription starts.${u14}`];
}

/**
 * Rechts-Check R2: nicht pauschal „Server in der EU“ / „keine fremden Tracker“ – KI über Anthropic (Region aus
 * lib/rechtliches.ts), Sentry, PostHog (nur mit Einwilligung), Mail über World4You. Gleich wie die Datenschutzerklärung.
 */
function datenAntwort({ kiUsa }: Lage, mitLoeschen: boolean, sprache: Sprache): AntwortTeil[] {
  if (sprache === "en")
    return [
      `Server and database are in the EU (Oracle, Frankfurt). When you use the AI tutor, we send your question and the material it needs to our AI provider Anthropic${kiUsa ? " (USA, EU standard contractual clauses via Anthropic Ireland)" : ", processed in the EU"}. Your name is never sent along. Error reports go to Sentry (storage in the EU). Usage analytics with PostHog (EU) only if you allow “Statistics” in the cookie banner, never under 14 and never in school accounts. Emails go through World4You (Austria). No selling of data.${mitLoeschen ? " You can download your data and delete your account at any time." : ""} You can find the details in our `,
      { text: "privacy policy", href: link(sprache, "/datenschutz") },
      ".",
    ];
  return [
    `Server und Datenbank liegen in der EU (Oracle, Frankfurt). Wenn du den KI-Tutor nutzt, schicken wir deine Frage und den nötigen Stoff an unseren KI-Anbieter Anthropic${kiUsa ? " (USA, EU-Standardvertragsklauseln über Anthropic Ireland)" : ", verarbeitet in der EU"}. Dein Name wird dabei nie mitgeschickt. Fehlerberichte gehen an Sentry (Speicherort EU). Nutzungsanalyse mit PostHog (EU) nur, wenn du im Cookie-Banner „Statistik“ erlaubst, nie unter 14 und nie in Schulkonten. Mails laufen über World4You (Österreich). Kein Verkauf von Daten.${mitLoeschen ? " Du kannst deine Daten jederzeit herunterladen und dein Konto löschen." : ""} Details stehen in der `,
    { text: "Datenschutzerklärung", href: link(sprache, "/datenschutz") },
    ".",
  ];
}

/** Die sechs Fragen unten auf der Startseite */
export function startFragen(lage: Lage, sprache: Sprache = "de"): Frage[] {
  if (sprache === "en")
    return [
      { f: "Is Prepped really free?", a: gratisAntwort(lage, true, sprache) },
      { f: "Does the AI do my homework for me?", a: ["No. The AI tutor gives you hints and asks you questions instead of writing down finished answers. That way you really understand the material, and you will notice it in your class test (Schularbeit)."] },
      { f: "Which files can I upload?", a: ["Photos of your exercise book, the board or a worksheet, plus PDF, Word and GoodNotes. Prepped turns them into a study page, flashcards and exercises."] },
      { f: "Do I need an app from the app store?", a: ["No. Prepped runs in the browser on your phone, tablet and laptop. If you like, you can install it as an app on your home screen with one tap."] },
      { f: "What happens to my data?", a: datenAntwort(lage, false, sprache) },
      { f: "Does it work for the Matura too?", a: ["Yes. There is dedicated Matura training (the Matura is the Austrian school-leaving exam), and you can upload your Matura material just like the material for a class test."] },
    ];
  return [
    { f: "Ist Prepped wirklich gratis?", a: gratisAntwort(lage, true, sprache) },
    { f: "Macht die KI meine Hausübung für mich?", a: ["Nein. Der KI-Tutor gibt dir Tipps und stellt Fragen, statt fertige Lösungen hinzuschreiben. So verstehst du den Stoff wirklich, und das merkst du bei der Schularbeit."] },
    { f: "Welche Dateien kann ich hochladen?", a: ["Fotos von Heft, Tafel oder Arbeitsblatt, dazu PDF, Word und GoodNotes. Prepped macht daraus Lernseite, Lernkarten und Übungen."] },
    { f: "Brauche ich eine App aus dem Store?", a: ["Nein. Prepped läuft im Browser auf Handy, Tablet und Laptop. Wenn du willst, installierst du es mit einem Tipp als App auf deinem Startbildschirm."] },
    { f: "Was passiert mit meinen Daten?", a: datenAntwort(lage, false, sprache) },
    { f: "Funktioniert das auch für die Matura?", a: ["Ja. Es gibt ein eigenes Matura-Training, und du kannst deinen Maturastoff genauso hochladen wie den Stoff für eine Schularbeit."] },
  ];
}

/** Die Fragen der Seite /faq, in drei Gruppen */
export function faqGruppen(lage: Lage, sprache: Sprache = "de"): FragenGruppe[] {
  if (sprache === "en") return faqGruppenEn(lage);
  return [
    {
      id: "allgemein",
      kat: "allgemein",
      titel: "Allgemein",
      fragen: [
        {
          f: "Was ist Prepped?",
          a: ["Eine Lern-Web-App für Schüler:innen in Österreich, von der Unterstufe bis zur Matura. Du lädst deinen Stoff hoch, Prepped macht daraus Lernseite, Lernkarten und Übungen. Dazu kommen Checkliste, Probetest mit Note und ein KI-Tutor."],
        },
        { f: "Welche Dateien kann ich hochladen?", a: ["Fotos von Heft, Tafel oder Arbeitsblatt, dazu PDF, Word und GoodNotes."] },
        { f: "Macht die KI meine Hausübung für mich?", a: ["Nein. Der KI-Tutor gibt dir Tipps und stellt Fragen, statt fertige Lösungen hinzuschreiben. Er kennt den Stoff, den du hochgeladen hast."] },
        { f: "Brauche ich eine App aus dem Store?", a: ["Nein. Prepped läuft im Browser auf Handy, Tablet und Laptop. Du kannst es als App auf den Startbildschirm legen."] },
        { f: "Funktioniert das auch für die Matura?", a: ["Ja. Es gibt ein eigenes Matura-Training mit Aufgaben im Format der Matura."] },
      ],
    },
    {
      id: "preise",
      kat: "preise",
      titel: "Preise",
      fragen: [
        { f: "Ist Prepped wirklich gratis?", a: gratisAntwort(lage, false, sprache) },
        {
          f: "Was ist der Unterschied zwischen Gratis und Plus?",
          a: [`Gratis: KI-Tutor mit 10 Fragen pro Tag und 3 Lernstapel pro Monat. Plus: 50 Fragen pro Tag, Rechnung per Foto prüfen, mündlich abfragen, KI-Übungen, Probetest, Matura-Training, Podcast und mehr Lernstapel. Plus kostet ${PLUS_PREIS.de.monat} pro Monat oder ${PLUS_PREIS.de.jahr} fürs Schuljahr.`],
        },
        { f: "Was ist der Gruppen-Pass?", a: ["Hat eine Lerngruppe mindestens 10 Mitglieder mit bestätigter E-Mail, haben alle in der Gruppe Plus."] },
      ],
    },
    {
      id: "datenschutz-schulen",
      kat: "datenschutz",
      titel: "Datenschutz & Schulen",
      fragen: [
        { f: "Was passiert mit meinen Daten?", a: datenAntwort(lage, true, sprache) },
        {
          f: "Was bekommt eine Schule?",
          a: ["Mit dem Schul-Plan haben alle bestätigten Schulmitglieder Plus, die Schule bekommt ein eigenes KI-Budget und eine Schulseite. Einen Auftragsverarbeitungsvertrag (AVV) gibt es auf Anfrage. Für mehrere Schulen oder Träger gibt es „Für Schulen & Träger“, Preis auf Anfrage."],
        },
      ],
    },
  ];
}

/** Die Fragen der Seite /faq auf Englisch (dieselben Fakten wie Deutsch, ids und kat gleich für die Anker) */
function faqGruppenEn(lage: Lage): FragenGruppe[] {
  return [
    {
      id: "allgemein",
      kat: "allgemein",
      titel: "General",
      fragen: [
        {
          f: "What is Prepped?",
          a: ["A study web app for students in Austria, from lower secondary all the way to the Matura (the Austrian school-leaving exam). You upload your material, and Prepped turns it into a study page, flashcards and exercises. On top of that you get a checklist, a practice test with a grade and an AI tutor."],
        },
        { f: "Which files can I upload?", a: ["Photos of your exercise book, the board or a worksheet, plus PDF, Word and GoodNotes."] },
        { f: "Does the AI do my homework for me?", a: ["No. The AI tutor gives you hints and asks you questions instead of writing down finished answers. It knows the material you uploaded."] },
        { f: "Do I need an app from the app store?", a: ["No. Prepped runs in the browser on your phone, tablet and laptop. You can add it to your home screen as an app."] },
        { f: "Does it work for the Matura too?", a: ["Yes. There is dedicated Matura training with tasks in the Matura format."] },
      ],
    },
    {
      id: "preise",
      kat: "preise",
      titel: "Pricing",
      fragen: [
        { f: "Is Prepped really free?", a: gratisAntwort(lage, false, "en") },
        {
          f: "What is the difference between Free and Plus?",
          a: [`Free: AI tutor with 10 questions a day and 3 study stacks a month. Plus: 50 questions a day, checking your working from a photo, oral quizzing, AI exercises, practice test, Matura training, podcast and more study stacks. Plus costs ${PLUS_PREIS.en.monat} a month or ${PLUS_PREIS.en.jahr} for the school year.`],
        },
        { f: "What is the group pass?", a: ["If a study group has at least 10 members with a confirmed email address, everyone in the group gets Plus."] },
      ],
    },
    {
      id: "datenschutz-schulen",
      kat: "datenschutz",
      titel: "Privacy & schools",
      fragen: [
        { f: "What happens to my data?", a: datenAntwort(lage, true, "en") },
        {
          f: "What does a school get?",
          a: ["With the school plan, all confirmed school members get Plus, and the school gets its own AI budget and a school page. A data processing agreement (DPA) is available on request. For several schools or school operators there is “For schools & operators”, price on request."],
        },
      ],
    },
  ];
}
