/**
 * Fragen und Antworten der öffentlichen Seiten (Etappe 6, Texte von Alex abgestimmt). Eine Quelle für die Seiten
 * (Startseite, /faq) und die strukturierten Daten für Suchmaschinen (FAQPage in app/StrukturDaten.tsx).
 * Antworten mit dem Startphase-Datum hängen an der Einstellung im Admin (lib/oeffentlich.ts), nie fest im Code.
 */
import type { OeffentlicheStartphase } from "@/lib/oeffentlich";

/** Ein Stück Antwort: Text oder Link */
export type AntwortTeil = string | { text: string; href: string };
export type Frage = { f: string; a: AntwortTeil[] };
export type FragenGruppe = { id: string; kat: string; titel: string; fragen: Frage[] };

/** Antwort als reiner Text (für JSON-LD und die Suche) */
export const antwortText = (a: AntwortTeil[]) => a.map((t) => (typeof t === "string" ? t : t.text)).join("");

function gratisAntwort(sp: OeffentlicheStartphase | null, lang: boolean): AntwortTeil[] {
  if (!sp) return ["Ja. Der Gratis-Plan bleibt gratis. Für mehr KI gibt es Plus."];
  const gruender =
    sp.gruenderMonate > 0
      ? lang
        ? ` Wer sich bis dahin registriert, bekommt zusätzlich ${sp.gruenderMonate} Monate Plus geschenkt.`
        : ` Wer sich bis dahin registriert, bekommt danach noch ${sp.gruenderMonate} Monate Plus (Gründer-Vorteil).`
      : "";
  return lang
    ? [`Ja. In der Startphase bis ${sp.bis} ist alles gratis, auch Plus. Danach bleibt der Gratis-Plan.${gruender}`]
    : [`Ja. Bis ${sp.bis} ist alles gratis, auch Plus. Danach bleibt der Gratis-Plan.${gruender}`];
}

/** Die sechs Fragen unten auf der Startseite */
export function startFragen(sp: OeffentlicheStartphase | null): Frage[] {
  return [
    { f: "Ist Prepped wirklich gratis?", a: gratisAntwort(sp, true) },
    { f: "Macht die KI meine Hausübung für mich?", a: ["Nein. Der KI-Tutor gibt dir Tipps und stellt Fragen, statt fertige Lösungen hinzuschreiben. So verstehst du den Stoff wirklich, und das merkst du bei der Schularbeit."] },
    { f: "Welche Dateien kann ich hochladen?", a: ["Fotos von Heft, Tafel oder Arbeitsblatt, dazu PDF, Word und GoodNotes. Prepped macht daraus Lernseite, Lernkarten und Übungen."] },
    { f: "Brauche ich eine App aus dem Store?", a: ["Nein. Prepped läuft im Browser auf Handy, Tablet und Laptop. Wenn du willst, installierst du es mit einem Tipp als App auf deinem Startbildschirm."] },
    {
      f: "Was passiert mit meinen Daten?",
      a: ["Die Server stehen in der EU. Es gibt keine Werbung und keine fremden Tracker. Deine Daten werden nicht verkauft. Details stehen im ", { text: "Datenschutz", href: "/datenschutz" }, "."],
    },
    { f: "Funktioniert das auch für die Matura?", a: ["Ja. Es gibt ein eigenes Matura-Training, und du kannst deinen Maturastoff genauso hochladen wie den Stoff für eine Schularbeit."] },
  ];
}

/** Die Fragen der Seite /faq, in drei Gruppen */
export function faqGruppen(sp: OeffentlicheStartphase | null): FragenGruppe[] {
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
        { f: "Ist Prepped wirklich gratis?", a: gratisAntwort(sp, false) },
        {
          f: "Was ist der Unterschied zwischen Gratis und Plus?",
          a: ["Gratis: KI-Tutor mit 10 Fragen pro Tag und 3 Lernstapel pro Monat. Plus: 50 Fragen pro Tag, Rechnung per Foto prüfen, mündlich abfragen, KI-Übungen, Probetest, Matura-Training, Podcast und mehr Lernstapel. Der Preis für Plus folgt."],
        },
        { f: "Was ist der Gruppen-Pass?", a: ["Hat eine Lerngruppe mindestens 10 Mitglieder mit bestätigter E-Mail, haben alle in der Gruppe Plus."] },
      ],
    },
    {
      id: "datenschutz-schulen",
      kat: "datenschutz",
      titel: "Datenschutz & Schulen",
      fragen: [
        {
          f: "Was passiert mit meinen Daten?",
          a: ["Sie liegen auf Servern in der EU. Keine Werbung, keine fremden Tracker, kein Verkauf von Daten. Du kannst deine Daten jederzeit herunterladen und dein Konto löschen."],
        },
        {
          f: "Was bekommt eine Schule?",
          a: ["Mit dem Schul-Plan haben alle bestätigten Schulmitglieder Plus, die Schule bekommt ein eigenes KI-Budget und eine Schulseite. Es gibt einen AVV. Für mehrere Schulen oder Träger gibt es „Für Schulen & Träger“, Preis auf Anfrage."],
        },
      ],
    },
  ];
}
