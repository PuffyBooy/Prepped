/** Sprachdatei (lib/sprache.ts) für ein Aufgabenblatt aus Sicht der Lehrkraft und „In Teams-Aufgaben einbinden“ */
import type { Sprachdatei } from "@/lib/sprache";

const de = {
  blatt: {
    meta: "Aufgabenblatt",
    /** Anleitung für die Teams-Aufgabe (geht an die Schüler:innen, Lehrkraft kann sie in Teams ändern) */
    anleitungOeffnen: (titel: string) => `Öffne das Aufgabenblatt „${titel}“ in Prepped und hake jedes Beispiel ab, das du gerechnet hast.`,
    anleitungDatei: "Lade deine Ausarbeitung als Foto oder PDF hoch.",
    anleitungNoetig: (prozent: number) => `Nötig: ${prozent} % der Beispiele.`,
    anleitungFrist: (datum: string) => `Frist in Prepped: ${datum}.`,
    anleitungFragen: "Fragen zu einzelnen Beispielen kannst du direkt dort stellen.",
    kopf: (anzahl: number, schwelle: number) => `${anzahl} Beispiele · nötig ${schwelle} % ·`,
    frist: (datum: string, vorbei: boolean) => `Frist ${datum}${vorbei ? " (vorbei)" : ""}`,
    ohneFrist: "ohne Frist",
    danach: (gesperrt: boolean) => ` · danach ${gesperrt ? "gesperrt" : "verspätet möglich"}`,
    freiwilligFuer: (belohnung: string, liste: string) => `Freiwillig für ${belohnung}: ${liste}`,
    habenGenug: "haben genug",
    nochNichts: "noch nichts abgehakt",
    offeneFragen: "offene Fragen",
    habenDas: (belohnung: string) => `haben das ${belohnung}`,
    werHatWas: "Wer hat was?",
    csv: "Als CSV (Excel)",
    keineSchueler: "Die Klasse hat noch keine Schüler.",
    schueler: "Schüler",
    stand: "Stand",
    bonus: "Bonus",
    dateien: "Dateien",
    frage: (text: string) => `Frage: ${text}`,
    nichts: "nichts",
    fehlt: (n: number) => `fehlt ${n}`,
    verdient: (liste: string) => `Verdient: ${liste}`,
    keinBonus: "kein Bonus",
    soViele: "so viele haben es",
    legende: "✓ abgehakt · ✓ⱽ nach der Frist abgehakt · ? Frage zu diesem Beispiel",
    legendeBonus: " · Gold = freiwillig (Bonus), zählt nicht zum Stand; „Bonus“ zeigt, wer die Belohnung verdient hat",
    fragen: "Fragen",
    keineFragen: "Keine Fragen zu diesem Blatt.",
    ohneText: "(ohne Text)",
    kommentare: "Kommentare",
    bearbeiten: "Blatt bearbeiten",
  },
  teams: {
    titel: "In Teams-Aufgaben einbinden",
    text: "Die Schüler:innen öffnen das Blatt aus der Teams-Aufgabe, haken ab und laden Fotos hoch – alles landet hier. Wer noch nicht angemeldet ist, meldet sich einmal an und kommt direkt zum Blatt.",
    anlegen: "Als Teams-Aufgabe anlegen",
    kopiert: "Kopiert ✓",
    linkKopieren: "Link kopieren",
    linkLabel: "Link zum Aufgabenblatt",
    soGehts: "So geht's in Teams",
    schritt1: (
      <>
        <b>Als Teams-Aufgabe anlegen</b> klicken, mit dem Schulkonto anmelden, das Team wählen und <b>„Aufgabe erstellen“</b> auswählen. Titel, Anleitung
        und Link sind schon eingetragen – Frist und Punkte stellst du in Teams ein.
      </>
    ) as React.ReactNode,
    schritt2: (
      <>
        Oder in Teams selbst: <b>Aufgaben → Erstellen → Aufgabe → Anfügen → Link</b>, den Link oben einfügen.
      </>
    ) as React.ReactNode,
    schritt3: (frist: string | null) =>
      `${frist ? `Die Frist in Prepped (${frist}) gilt fürs Abhaken` : "In Prepped hat das Blatt keine Frist"} – stell in Teams am besten dieselbe ein. Bewerten und zurückgeben machst du wie gewohnt in Teams.`,
  },
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    blatt: {
      meta: "Worksheet",
      anleitungOeffnen: (titel) => `Open the worksheet “${titel}” in Prepped and tick off every exercise you've done.`,
      anleitungDatei: "Upload your work as a photo or PDF.",
      anleitungNoetig: (prozent) => `Required: ${prozent} % of the exercises.`,
      anleitungFrist: (datum) => `Deadline in Prepped: ${datum}.`,
      anleitungFragen: "You can ask questions about single exercises right there.",
      kopf: (anzahl, schwelle) => `${anzahl} ${anzahl === 1 ? "exercise" : "exercises"} · ${schwelle} % required ·`,
      frist: (datum, vorbei) => `Deadline ${datum}${vorbei ? " (passed)" : ""}`,
      ohneFrist: "no deadline",
      danach: (gesperrt) => ` · after that ${gesperrt ? "locked" : "late ticks allowed"}`,
      freiwilligFuer: (belohnung, liste) => `Optional for ${belohnung}: ${liste}`,
      habenGenug: "have enough",
      nochNichts: "nothing ticked yet",
      offeneFragen: "open questions",
      habenDas: (belohnung) => `earned the ${belohnung}`,
      werHatWas: "Who has done what?",
      csv: "As CSV (Excel)",
      keineSchueler: "The class has no students yet.",
      schueler: "Student",
      stand: "Progress",
      bonus: "Bonus",
      dateien: "Files",
      frage: (text) => `Question: ${text}`,
      nichts: "nothing",
      fehlt: (n) => `${n} missing`,
      verdient: (liste) => `Earned: ${liste}`,
      keinBonus: "no bonus",
      soViele: "how many have it",
      legende: "✓ ticked · ✓ⱽ ticked after the deadline · ? question about this exercise",
      legendeBonus: " · Gold = optional (bonus), doesn't count towards progress; “Bonus” shows who has earned the reward",
      fragen: "Questions",
      keineFragen: "No questions on this worksheet.",
      ohneText: "(no text)",
      kommentare: "Comments",
      bearbeiten: "Edit worksheet",
    },
    teams: {
      titel: "Add to Teams assignments",
      text: "Students open the worksheet from the Teams assignment, tick things off and upload photos, and it all lands here. Anyone not signed in yet signs in once and goes straight to the worksheet.",
      anlegen: "Create as Teams assignment",
      kopiert: "Copied ✓",
      linkKopieren: "Copy link",
      linkLabel: "Link to the worksheet",
      soGehts: "How it works in Teams",
      schritt1: (
        <>
          Click <b>Create as Teams assignment</b>, sign in with your school account, choose the team and select <b>“Create assignment”</b>. Title,
          instructions and link are already filled in; you set the deadline and points in Teams.
        </>
      ),
      schritt2: (
        <>
          Or in Teams itself: <b>Assignments → Create → Assignment → Attach → Link</b>, then paste the link above.
        </>
      ),
      schritt3: (frist) =>
        `${frist ? `The deadline in Prepped (${frist}) applies to ticking off` : "The worksheet has no deadline in Prepped"}, so it's best to set the same in Teams. You grade and return work in Teams as usual.`,
    },
  },
};
