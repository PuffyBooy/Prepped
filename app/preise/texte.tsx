/**
 * Sprachdatei (lib/sprache.ts) für die Preise-Seite (/preise, Englisch /en/pricing). Die Seite selbst ist
 * app/preise/page.tsx; hier stehen nur die Texte. Teile mit <b> sind Funktionen, die JSX liefern.
 */
import type { ReactNode } from "react";
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  meta: {
    titel: "Preise: Gratis und Plus · Prepped",
    beschreibungSp: (bis: string) => `Prepped ist bis ${bis} gratis, auch Plus. Danach bleibt der Gratis-Plan.`,
    beschreibung: "Prepped: Gratis-Plan, Plus und Gruppen-Pass.",
  },
  held: {
    titelSp: ["Alles gratis.", "Auch Plus."],
    titel: ["Gratis lernen.", "Plus für mehr."],
    unterSp: (bis: string): ReactNode => (
      <>
        Bis <b>{bis}</b> ist alles gratis.
      </>
    ),
    unter: "Gratis reicht für den Alltag. Plus ist für die Wochen vor Schularbeit und Matura.",
    start: "Kostenlos starten ",
    vergleichen: "Pläne vergleichen",
  },
  ticket: {
    label: "Startphase-Ticket",
    zeile1: "Alles drin.",
    zeile2: "0 €.",
    gueltigBis: "gültig bis",
    gruender: "Gründer-Vorteil",
    geschenkt: (monate: number) => `+${monate} Monate Plus geschenkt`,
    fuerAlle: (kurz: string) => `Wenn du dich bis ${kurz} registrierst. Danach endet es von selbst.`,
  },
  plaene: {
    titel: "Pläne",
    gratis: {
      fuer: "Für alle",
      name: "Gratis",
      preis: "0 €",
      unter: "Ohne KI-Übungen und Probetest",
      punkte: [
        "KI-Tutor: 10 Fragen pro Tag",
        "3-mal im Monat Stoff hochladen",
        "Lernseiten und Lernkarten aus deinem Stoff",
        "Checkliste vor jeder Schularbeit",
        "Gruppen, Challenges, Kalender",
      ],
      knopf: "Kostenlos starten",
    },
    plus: {
      stempel: "JETZT GRATIS",
      fuer: "Für die heiße Phase",
      name: "Plus",
      preis: "Preis folgt",
      unterSp: (kurz: string) => `bis ${kurz} gratis, den Preis danach nennen wir vorher`,
      punkte: [
        "KI-Tutor: 50 Fragen pro Tag",
        "Foto deiner Rechnung prüfen",
        "Mündlich abfragen lassen",
        "Eigene Übungen mit KI",
        "Probetest mit Note, Matura-Training",
        "Podcast, öfter Stoff hochladen",
      ],
      knopf: "Kostenlos starten",
    },
    schulen: "Für eine ganze Schule: Schul-Plan",
  },
  gruppenPass: {
    titel: "Gruppen-Pass: ",
    titelHl: "Plus für alle.",
    lead: "Hat eure Lerngruppe 10 Mitglieder mit bestätigter E-Mail, bekommen alle in der Gruppe Plus.",
    schritte: ["Lerngruppe anlegen", "Einladungslink teilen", "10 bestätigte Mitglieder"],
    beispielLabel: "Beispiel: Lerngruppe mit 8 von 10 bestätigten Mitgliedern, noch 2 bis zum Gruppen-Pass.",
    sticker: "8 von 10 bestätigt",
    gruppe: "6B · Mathe-Crew",
    gruppeUnter: "Lerngruppe · 8 Mitglieder",
    chip: "Gruppen-Pass",
    frei: "frei",
    bestaetigt: "Bestätigte Mitglieder",
    linkKopieren: "Link kopieren",
  },
  vergleich: {
    titel: "Alle Funktionen im Vergleich",
    funktion: "Funktion",
    spalten: {
      gratis: { name: "Gratis", preis: "0 €" },
      plus: { name: "Plus", preis: "Preis folgt" },
    },
    enthalten: "enthalten",
    nichtEnthalten: "nicht enthalten",
    mehr: "mehr",
    gruppen: {
      lernen: "Lernen",
      tutor: "KI-Tutor",
      ueben: "Üben und Prüfen",
      gemeinsam: "Gemeinsam",
    },
    zeilen: {
      hochladen: { name: "Stoff hochladen", klein: "Foto, PDF, Word, GoodNotes" },
      stapel: { name: "Stoff hochladen pro Monat" },
      lernseiten: { name: "Lernseiten und Lernkarten aus deinem Stoff" },
      uebungenBauen: { name: "Beim Hochladen auch Übungen und Probetests bauen" },
      neuBauen: { name: "Thema mit eigenem Hinweis neu bauen" },
      podcast: { name: "Podcast und Hörfassung" },
      fragen: { name: "Fragen pro Tag" },
      tipps: { name: "Kennt deinen Stoff, gibt Tipps statt Lösungen" },
      foto: { name: "Foto deiner Rechnung prüfen", klein: "Heft, Arbeitsblatt oder Tafel" },
      muendlich: { name: "Mündlich abfragen" },
      checkliste: { name: "Checkliste vor jeder Schularbeit" },
      uebungen: { name: "Eigene Übungen mit KI" },
      probetest: { name: "Probetest mit Note 1 bis 5" },
      matura: { name: "Matura-Training" },
      gruppen: { name: "Gruppen, Challenges, Prüfungskalender" },
      gruppenPass: { name: "Gruppen-Pass", klein: "Plus für alle ab 10 bestätigten Mitgliedern" },
    },
  },
  schluss: {
    start: "Kostenlos starten ",
    demo: "Demo ohne Anmeldung",
  },
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    meta: {
      titel: "Pricing: Free and Plus · Prepped",
      beschreibungSp: (bis) => `Prepped is free until ${bis}, including Plus. After that, the free plan stays.`,
      beschreibung: "Prepped: free plan, Plus and Group Pass.",
    },
    held: {
      titelSp: ["Everything free.", "Plus too."],
      titel: ["Learn for free.", "Plus for more."],
      unterSp: (bis) => (
        <>
          Until <b>{bis}</b>, everything is free.
        </>
      ),
      unter: "Free is enough for everyday learning. Plus is for the weeks before class tests (Schularbeit) and the Matura (the Austrian school-leaving exam).",
      start: "Start for free ",
      vergleichen: "Compare plans",
    },
    ticket: {
      label: "Launch phase ticket",
      zeile1: "All in.",
      zeile2: "€0.",
      gueltigBis: "valid until",
      gruender: "Founder bonus",
      geschenkt: (monate) => `+${monate} months of Plus for free`,
      fuerAlle: (kurz) => `If you sign up by ${kurz}. It ends on its own after that.`,
    },
    plaene: {
      titel: "Plans",
      gratis: {
        fuer: "For everyone",
        name: "Free",
        preis: "€0",
        unter: "No AI exercises or practice test",
        punkte: [
          "AI tutor: 10 questions a day",
          "Upload material 3 times a month",
          "Study pages and flashcards from your own material",
          "Checklist before every class test",
          "Groups, challenges, calendar",
        ],
        knopf: "Start for free",
      },
      plus: {
        stempel: "FREE NOW",
        fuer: "For the busy weeks",
        name: "Plus",
        preis: "Price to follow",
        unterSp: (kurz) => `free until ${kurz}, we will announce the price beforehand`,
        punkte: [
          "AI tutor: 50 questions a day",
          "Check a photo of your working",
          "Get quizzed out loud",
          "Your own exercises with AI",
          "Practice test with a grade, Matura training",
          "Podcast, upload more often",
        ],
        knopf: "Start for free",
      },
      schulen: "For a whole school: School plan",
    },
    gruppenPass: {
      titel: "Group Pass: ",
      titelHl: "Plus for everyone.",
      lead: "Once your study group has 10 members with a confirmed email address, everyone in the group gets Plus.",
      schritte: ["Create a study group", "Share the invite link", "10 confirmed members"],
      beispielLabel: "Example: study group with 8 of 10 confirmed members, 2 more to go until the Group Pass.",
      sticker: "8 of 10 confirmed",
      gruppe: "6B · Maths Crew",
      gruppeUnter: "Study group · 8 members",
      chip: "Group Pass",
      frei: "open",
      bestaetigt: "Confirmed members",
      linkKopieren: "Copy link",
    },
    vergleich: {
      titel: "All features compared",
      funktion: "Feature",
      spalten: {
        gratis: { name: "Free", preis: "€0" },
        plus: { name: "Plus", preis: "Price to follow" },
      },
      enthalten: "included",
      nichtEnthalten: "not included",
      mehr: "more",
      gruppen: {
        lernen: "Learning",
        tutor: "AI tutor",
        ueben: "Practice and tests",
        gemeinsam: "Together",
      },
      zeilen: {
        hochladen: { name: "Upload your material", klein: "Photo, PDF, Word, GoodNotes" },
        stapel: { name: "Uploads a month" },
        lernseiten: { name: "Study pages and flashcards from your own material" },
        uebungenBauen: { name: "Also build exercises and practice tests when uploading" },
        neuBauen: { name: "Rebuild a topic with your own instructions" },
        podcast: { name: "Podcast and audio version" },
        fragen: { name: "Questions a day" },
        tipps: { name: "Knows your material, gives hints instead of answers" },
        foto: { name: "Check a photo of your working", klein: "Exercise book, worksheet or board" },
        muendlich: { name: "Oral quizzing" },
        checkliste: { name: "Checklist before every class test (Schularbeit)" },
        uebungen: { name: "Your own exercises with AI" },
        probetest: { name: "Practice test with a grade from 1 to 5 (1 is best)" },
        matura: { name: "Matura training" },
        gruppen: { name: "Groups, challenges, exam calendar" },
        gruppenPass: { name: "Group Pass", klein: "Plus for everyone from 10 confirmed members" },
      },
    },
    schluss: {
      start: "Start for free ",
      demo: "Demo without signing up",
    },
  },
};
