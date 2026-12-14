/**
 * Sprachdatei (lib/sprache.ts) für die Gruppen (app/gruppen, components/GruppenKalender.tsx). Läuft am Server und im Browser.
 * Auch was nur Lehrkräfte sehen (z. B. „Klasse verwalten (Unterricht)“).
 */
import type { ReactNode } from "react";
import type { IkonName } from "@/components/Ikon";
import { SPRACHEN, type Sprachdatei, type Sprache } from "@/lib/sprache";
import { stufeName } from "@/lib/stufen";
import { datumKurz, heuteInWien, ZEITZONE } from "@/lib/zeit";

/** Datum kurz: Deutsch genau wie datumKurz (lib/zeit.ts), sonst im Format der Sprache */
export function datumText(wert: Date | string | null | undefined, sprache: Sprache): string {
  if (sprache === "de" || !wert) return datumKurz(wert);
  const d = typeof wert === "string" ? new Date(wert) : wert;
  if (Number.isNaN(d.getTime())) return "–";
  return d.toLocaleDateString(SPRACHEN[sprache].intl, { timeZone: ZEITZONE, day: "numeric", month: "short", year: "numeric" });
}

/** Monatstitel im Kalender („Dezember 2026“) aus einem Tag des Monats (JJJJ-MM-TT) */
export function monatText(datum: string, sprache: Sprache): string {
  const [j, m] = datum.split("-").map(Number);
  return new Date(Date.UTC(j, m - 1, 1) + 12 * 3_600_000).toLocaleDateString(SPRACHEN[sprache].intl, { month: "long", year: "numeric", timeZone: "UTC" });
}

const tageBisHeute = (datum: string) =>
  Math.round((new Date(datum + "T00:00:00Z").getTime() - new Date(heuteInWien() + "T00:00:00Z").getTime()) / 86_400_000);

/** wie ART_KURZ (lib/pruefungen.ts – dort nur am Server) */
const ART_KURZ_DE: Record<string, string> = { Schularbeit: "SA", Test: "Test", Stundenwiederholung: "SWH", "Mündliche Prüfung": "Mündlich", Sonstiges: "Termin" };

const ROLLEN_DE: Record<string, string> = { gruppen_admin: "Gruppen-Admin", schueler: "Mitglied", lehrkraft: "Lehrkraft" };

const de = {
  // gemeinsame Teile
  datum: (wert: Date | string | null | undefined) => datumKurz(wert),
  rolle: (r: string) => ROLLEN_DE[r] ?? r,
  artKurz: (a: string) => ART_KURZ_DE[a] ?? a,
  art: (a: string) => a,
  /** wie countdownText (lib/pruefungskalender.ts) */
  countdown: (tage: number) => (tage <= 0 ? "heute" : tage === 1 ? "morgen" : `noch ${tage} Tage`),
  /** wie abstandText (lib/pruefungen.ts) */
  abstand: (datum: string) => {
    const tage = tageBisHeute(datum);
    if (tage === 0) return "heute";
    if (tage === 1) return "morgen";
    if (tage === -1) return "gestern";
    return tage > 0 ? `in ${tage} Tagen` : `vor ${-tage} Tagen`;
  },
  stufe: (n: number) => stufeName(n),
  einenMoment: "Einen Moment …",
  zurueckGruppen: "← Gruppen",
  kopiert: "✓ Kopiert",
  linkKopieren: "Link kopieren",
  keine: "keine",
  nichtsGefunden: "Nichts gefunden.",
  neueFunktionTest: "Neue Funktion – noch im Test",

  // /gruppen
  liste: {
    verwalten: ["Klassen verwaltest du wie gewohnt unter ", "Unterricht", "."] as [string, string, string],
    meta: "Gruppen",
    titel: "Gruppen",
    lead: "Gemeinsam lernen: Prüfungstermine, Stoff und Dateien an einem Ort.",
    hinweis: "In einer Gruppe seht ihr gemeinsam eure Prüfungstermine, teilt Mitschriften und macht Lernstoff daraus.",
    einladungen: "Einladungen",
    eingeladenVon: (von: string) => `@${von} hat dich eingeladen`,
    einladung: "Einladung",
    meineGruppen: "Meine Gruppen",
    gruenden: "+ Gruppe gründen",
    mitCode: "Mit Code beitreten",
    mitglieder: (n: number) => `${n} ${n === 1 ? "Mitglied" : "Mitglieder"}`,
    verknuepftMit: (name: string) => `verknüpft mit ${name}`,
    meineKlassen: "Meine Klassen",
    klasseInfoTitel: "Was ist eine Klasse?",
    klasseInfo: "Deine echte Schulklasse. Die legt deine Lehrkraft an – Kurse wie „Mathe 9a“ hängen daran.",
    klasse: "Klasse",
    duUnterrichtest: " · du unterrichtest",
    wasIstWas: "Gruppe, Klasse, Kurs – was ist was?",
    begriffe: [
      { ikon: "personen", titel: "Gruppe", text: "Ihr lernt zusammen – Freund:innen, Lerngruppe, Projekt. Gründen kann jede:r." },
      { ikon: "schule", titel: "Klasse", text: "Deine echte Schulklasse. Die Lehrkraft legt sie an, du kommst per Code rein." },
      { ikon: "kurse", titel: "Kurs", text: "Ein Fach deiner Klasse, z. B. Mathe 5B – mit Stoff und Abgaben von der Lehrkraft." },
    ] as { ikon: IkonName; titel: string; text: string }[],
  },

  // Teile.tsx
  neu: {
    meta: "Neue Gruppe",
    platzhalter: "z. B. Lerngruppe Mathe",
    nameLabel: "Name der Gruppe",
    gruenden: "Gruppe gründen",
    gruendenText: "Für deine Lerngruppe oder ein Projekt. Danach lädst du die anderen mit einem Code ein.",
    titel: "Neue Gruppe",
    text: "Für eure Lerngruppe, eine Klasse ohne Lehrkraft oder ein Projekt. Du bist danach Gruppen-Admin und lädst die anderen ein.",
    anlegen: "Gruppe anlegen",
  },
  code: {
    meta: "Code einlösen",
    titel: "Code einlösen",
    label: "Code",
    beitreten: "Beitreten",
    grossTitel: "Mit Code beitreten",
    grossText: "Code von deiner Gruppe oder Lehrkraft? Dann bist du gleich drin – auch in deiner Klasse.",
    text: "Den Code bekommst du von der Gruppe oder deiner Lehrkraft (z. B. ABCD-EFGH).",
    // beitreten/page.tsx
    wohin: (gruppe: boolean, name: string) => `${gruppe ? "der Gruppe" : "der Klasse"} ${name}`,
    nameBeitreten: (name: string) => `${name} beitreten`,
    passtNicht: "Dieser Code passt zu keiner Gruppe. Vielleicht ist es ein Einladungscode – probier ihn unten.",
    schonDrin: (wohin: string) => `Du bist schon in ${wohin}.`,
    zur: (gruppe: boolean) => `Zur ${gruppe ? "Gruppe" : "Klasse"}`,
    duTrittst: (wohin: string) => `Du trittst ${wohin} bei`,
  },
  einladen: {
    titel: "Einladen",
    code: "Code",
    link: "Link",
    linkLabel: "Link zum Beitreten",
    neuFrage: "Neuen Code erzeugen? Der alte Code und der alte Link gelten dann nicht mehr (wer schon drin ist, bleibt drin).",
    neuerCode: "Neuer Code",
    hinweis: "Wer den Link öffnet oder den Code unter „Code einlösen“ eintippt, ist sofort in der Gruppe.",
  },
  mitglied: {
    keinAdmin: "Kein Admin mehr",
    zumAdmin: "Zum Admin machen",
    entfernenFrage: (name: string) => `${name} aus der Gruppe nehmen?`,
    entfernen: "Entfernen",
    verlassenFrage: (name: string) => `Die Gruppe „${name}“ verlassen? Zurück geht es nur mit dem Code.`,
    verlassen: "Gruppe verlassen",
  },
  bearbeiten: {
    titel: "Gruppe bearbeiten",
    name: "Name",
    schuljahr: "Schuljahr",
    umbenennen: "Umbenennen",
    rechte: "Was alle Mitglieder dürfen",
    rechtEinladen: "andere einladen (Code und Link sehen)",
    rechtPruefungen: "Prüfungen und Termine eintragen",
    rechteSpeichern: "Rechte speichern",
    verknuepfen: "Mit einer Klasse verknüpfen",
    keineKlasse: "Du bist in keiner offiziellen Klasse. Tritt zuerst mit dem Klassen-Code deiner Lehrkraft bei.",
    nichtVerknuepft: "nicht verknüpft",
    verknuepfungSpeichern: "Verknüpfung speichern",
    verknuepfenHilfe: "Die Prüfungen der Klasse erscheinen dann auch hier. Alles, was in der Gruppe liegt, bleibt in der Gruppe.",
    loeschen: "Gruppe löschen …",
    loeschenFrage: (name: ReactNode) => (
      <>
        Wirklich löschen? Mitglieder, Prüfungen, Wünsche, Fragen und der Lernstoff der Gruppe sind danach weg (geteilte Dateien bleiben bei der Person, die sie
        hochgeladen hat). Zum Bestätigen den Namen <b>{name}</b> eintippen:
      </>
    ),
    bestaetigungLabel: "Name zur Bestätigung",
    endgueltig: "Endgültig löschen",
    abbrechen: "Abbrechen",
  },
  pruefung: {
    eintragenTitel: "+ Prüfung oder Termin eintragen",
    fach: "Fach",
    fachWaehlen: "Fach wählen …",
    art: "Art",
    titel: "Titel",
    titelPlatzhalter: "z. B. 2. Test",
    datum: "Datum",
    notiz: "Notiz (optional)",
    notizPlatzhalter: "z. B. Kapitel 3 und 4",
    eintragen: "Eintragen",
    loeschenLabel: (titel: string) => `${titel} löschen`,
    loeschenFrage: (titel: string) => `„${titel}“ löschen?`,
    loeschen: "Löschen",
  },

  // NameEinladen.tsx
  name: {
    titel: "Per Benutzername einladen",
    beta: "Neu: Einladen per Benutzername (noch im Test)",
    text: "Tipp den genauen Benutzernamen ein. Die Person bekommt eine Einladung und entscheidet selbst, ob sie beitritt.",
    platzhalter: "z. B. lena.maier",
    label: "Genauer Benutzername",
    suchen: "Suchen",
    einladen: "Einladen",
    offen: "Offene Einladungen",
    zurueckziehen: "Zurückziehen",
    zurGruppe: "Zur Gruppe →",
    annehmenLabel: (gruppe: string) => `Einladung in ${gruppe} annehmen`,
    annehmen: "Annehmen",
    ablehnenLabel: (gruppe: string) => `Einladung in ${gruppe} ablehnen`,
    ablehnen: "Ablehnen",
  },

  // TeilenKnoepfe.tsx, [id]/Teilen.tsx, weitergabe/[token]
  teilen: {
    zuruecknehmen: "Freigabe zurücknehmen",
    freigeben: "Für Parallelgruppen freigeben",
    stufeLabel: "Schulstufe der Gruppe",
    linkErstellen: "Link für den nächsten Jahrgang erstellen",
    loeschenFrage: "Alle offenen Links ungültig machen?",
    offeneLoeschen: (n: number) => `Offene Links löschen (${n})`,
    linkLabel: "Weitergabe-Link",
    linkNurJetzt: "Den Link siehst du nur jetzt. Gib ihn an eine Person aus dem nächsten Jahrgang weiter.",
    nameNeu: "Name der neuen Gruppe",
    schulstufe: "Schulstufe",
    wirdAngelegt: "Wird angelegt …",
    neuAnlegen: "Neue Gruppe anlegen",
    vonParallel: "Von Parallelgruppen geteilt",
    vonParallelText: "Diese Themen haben andere Gruppen eurer Schulstufe freigegeben. Du kannst damit lernen, aber nichts ändern.",
    aus: (herkunft: string) => `aus ${herkunft}`,
    titel: "Teilen",
    mitParallel: "Mit Parallelgruppen teilen",
    parallelText: (stufe: string | null) =>
      `Parallelgruppen sind Gruppen und Klassen derselben Schule und Schulstufe${stufe !== null ? ` (${stufe})` : ""}. Sie können freigegebene Themen lesen und damit lernen, aber nichts ändern.`,
    parallelAnzahl: (n: number) => (n === 0 ? "Gerade gibt es noch keine Parallelgruppe." : n === 1 ? "1 Parallelgruppe" : `${n} Parallelgruppen`),
    keinStoff: "Noch kein Lernstoff in der Gruppe.",
    freigegeben: "für Parallelgruppen freigegeben",
    weitergeben: "An den nächsten Jahrgang weitergeben",
    weitergebenText:
      "Wer den Link öffnet, legt eine neue Gruppe an und bekommt eine Kopie eurer Themen – ohne Mitglieder, Fortschritt, Prüfungen und Dateien. Der Link gilt 60 Tage und nur einmal.",
    offeneLinks: (n: number, bis: string) => `${n === 1 ? "1 offener Link" : `${n} offene Links`}, gültig bis ${bis}`,
    // weitergabe/[token]
    meta: "Gruppe übernehmen",
    weitergabe: "Weitergabe",
    uebernehmen: "Gruppe übernehmen",
    gibtWeiter: (name: ReactNode, schuljahr: string, themen: ReactNode, stufe: string | null) => (
      <>
        Die Gruppe <b>{name}</b>
        {schuljahr ? ` (${schuljahr})` : ""} gibt ihren Lernstoff weiter: {themen}
        {stufe !== null ? `, ${stufe}` : ""}.
      </>
    ),
    themen: (n: number) => (n === 1 ? "1 Thema" : `${n} Themen`),
    kopieText:
      "Du legst eine neue Gruppe an und bist dort Gruppen-Admin. Die Themen werden kopiert – ohne Mitglieder, Fortschritt, Prüfungen und Dateien. Was ihr danach ändert, ändert nur eure Kopie.",
    gueltigBis: (bis: string) => `Der Link gilt bis ${bis} und nur einmal.`,
    schonEingeloest: "Schon eingelöst",
    abgelaufen: "Link abgelaufen",
    eingeloestText: "Dieser Link wurde schon verwendet. Jeder Link geht nur einmal – frag nach einem neuen.",
    abgelaufenText: "Dieser Link gilt nicht mehr. Bitte frag den Gruppen-Admin nach einem neuen.",
    zuDeiner: "Zu deiner Gruppe",
  },

  // GruppenPassHinweis.tsx
  pass: {
    aktiv: "Gruppen-Pass aktiv: Plus für alle",
    noch: (fehlen: number, ab: number) => (
      <>
        Noch <b>{fehlen}</b> {fehlen === 1 ? "Mitglied" : "Mitglieder"} bis zum Gruppen-Pass (Plus für alle in der Gruppe ab {ab} Mitgliedern mit
        bestätigter E-Mail).
      </>
    ),
    beta: "Neue Funktion, noch nicht für alle",
  },

  // [id]/page.tsx
  gruppe: {
    klasseVerwalten: "Klasse verwalten (Unterricht) →",
    meta: "Gruppe",
    wort: (gruppe: boolean): string => (gruppe ? "Gruppe" : "Klasse"),
    verknuepftMit: "verknüpft mit der Klasse",
    leuteEinladen: "Leute einladen",
    codeWeitergeben: (code: string) => (
      <>
        Code <b className="mono">{code}</b> weitergeben
      </>
    ),
    pruefungEintragen: "Prüfung eintragen",
    countdownText: "Dann seht ihr alle den Countdown",
    stoffHochladen: "Stoff hochladen",
    stoffHochladenText: "Foto vom Heft – die KI macht Lernseiten",
    mitschriftTeilen: "Mitschrift teilen",
    mitschriftTeilenText: "Alle in der Gruppe können sie öffnen",
    ersteSchritte: "Erste Schritte in deiner Gruppe",
    erledigtVon: (n: number, von: number) => `${n} von ${von} erledigt`,
    erledigt: "Erledigt",
    suchenIn: (gruppe: boolean) => `In der ${gruppe ? "Gruppe" : "Klasse"} suchen`,
    fach: "Fach",
    alleFaecher: "Alle Fächer",
    suchen: "Suchen",
    filterLoeschen: "Filter löschen",
    naechste: "Nächste Prüfung",
    keinePruefung: "Gerade steht keine Prüfung an.",
    faecher: "Fächer",
    keineFaecher: "Noch keine Fächer",
    keineFaecherText: "Ein Fach taucht hier auf, sobald ihr die erste Prüfung darin eintragt.",
    plusPruefung: "+ Prüfung eintragen",
    keinePruefungOffen: "keine Prüfung offen",
    stoff: "Stoff →",
    lernstoff: "Lernstoff der Gruppe",
    hochladen: "+ Unterlagen hochladen",
    keinLernstoff: "Noch kein Lernstoff",
    keinLernstoffText: "Lad Fotos vom Heft oder Mitschriften hoch – die KI macht Lernseiten für alle daraus.",
    vonKi: "von KI erstellt",
    kalender: "Kalender",
    abonnieren: "Im eigenen Kalender abonnieren →",
    keineTermine: "Noch keine Termine",
    keineTermineText: "Tragt Schularbeiten und Tests ein, dann sieht jede:r den Countdown.",
    aus: (name: string) => `aus ${name}`,
    fragenMerkzettel: (mitLehrkraft: boolean): string => (mitLehrkraft ? "Fragen & Merkzettel" : "Merkzettel"),
    fragenLehrer: "Fragen für den Lehrer",
    offen: (n: number) => `${n} offen`,
    fragenDer: (gruppe: boolean) => `Fragen der ${gruppe ? "Gruppe" : "Klasse"}`,
    merkzettel: "Merkzettel",
    merkzettelText: "Was du mit ☆ markiert hast (liegt nur in deinem Browser).",
    dateien: "Dateien",
    /** „Allgemein“ aus lib/mitschriften.ts (Datei ohne Fach) */
    wofuer: (w: string) => w,
    plusMitschrift: "+ Mitschrift teilen",
    keineDateien: "Noch keine Dateien",
    keineDateienText: (gruppe: boolean) => `Teil deine Mitschrift – alle in der ${gruppe ? "Gruppe" : "Klasse"} können sie dann öffnen.`,
    von: (autor: string) => `von ${autor}`,
    alleDateien: (n: number) => `Alle ${n} Dateien →`,
    archiv: (n: number) => `Archiv (${n} vergangene Prüfungen)`,
    schuljahr: (sj: string) => `Schuljahr ${sj}`,
    mitglieder: (n: number) => `Mitglieder (${n})`,
    du: " (du)",
  },

  // components/GruppenKalender.tsx
  kalender: {
    titel: "Prüfungskalender",
    beta: "Neu: Prüfungskalender mit Countdown und Lernplan",
    bis: "bis",
    wochentage: ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"],
  },

  // [id]/hochladen
  hochladen: {
    meta: "Unterlagen hochladen",
    gruppe: "Gruppe",
    titel: "Unterlagen hochladen",
    lead: "Lade Fotos vom Heft, Mitschriften, Arbeitsblätter oder PDFs hoch. Die KI macht daraus Lernseite, Lernkarten und – mit Plus – Übungen und Probetest für eure Gruppe. Vorher sagt sie dir, was sie sieht, und fragt nach. Erst wenn du ein Thema freigibst, sehen es die anderen in der Gruppe.",
    bevor: "Bevor du hochlädst",
    regeln: [
      "Nur eigene Unterlagen oder Schulstoff aus dem Unterricht (Mitschriften, Heft, Arbeitsblätter, Buchseiten).",
      "Keine Fotos von Personen – auch nicht von dir selbst oder von Mitschülerinnen und Mitschülern.",
      "Eine KI prüft die Dateien zuerst. Passt etwas nicht, wird der Stapel nicht gebaut.",
      "Die Lernseiten erstellt eine KI. Sie können Fehler enthalten – vergleich sie mit deinen Unterlagen.",
    ],
    zumTutor: "Zum Tutor",
    zumKonto: "Alter und Eltern im Konto",
    // vorschau
    metaVorschau: "Vorschau",
    zurueck: "← Unterlagen hochladen",
    vorschau: "Vorschau",
    entwurf: "Entwurf – nur du siehst das",
    kiHinweis: "Von einer KI erstellt – kann Fehler enthalten. Vergleich die Seite mit deinen Unterlagen, bevor du sie freigibst.",
  },
};

const ROLLEN_EN: Record<string, string> = { gruppen_admin: "Group admin", schueler: "Member", lehrkraft: "Teacher" };
const ARTEN_EN: Record<string, string> = {
  Schularbeit: "Class test",
  Test: "Test",
  Stundenwiederholung: "Oral quiz",
  "Mündliche Prüfung": "Oral exam",
  Sonstiges: "Other",
};
const ART_KURZ_EN: Record<string, string> = { Schularbeit: "Class test", Test: "Test", Stundenwiederholung: "Quiz", "Mündliche Prüfung": "Oral", Sonstiges: "Event" };

const en: typeof de = {
  datum: (wert) => datumText(wert, "en"),
  rolle: (r) => ROLLEN_EN[r] ?? r,
  artKurz: (a) => ART_KURZ_EN[a] ?? a,
  art: (a) => ARTEN_EN[a] ?? a,
  countdown: (tage) => (tage <= 0 ? "today" : tage === 1 ? "tomorrow" : `${tage} days to go`),
  abstand: (datum) => {
    const tage = tageBisHeute(datum);
    if (tage === 0) return "today";
    if (tage === 1) return "tomorrow";
    if (tage === -1) return "yesterday";
    return tage > 0 ? `in ${tage} days` : `${-tage} days ago`;
  },
  stufe: (n) => `Year ${n}`,
  einenMoment: "One moment …",
  zurueckGruppen: "← Groups",
  kopiert: "✓ Copied",
  linkKopieren: "Copy link",
  keine: "none",
  nichtsGefunden: "Nothing found.",
  neueFunktionTest: "New feature, still being tested",

  liste: {
    verwalten: ["You manage classes as usual under ", "Teaching", "."],
    meta: "Groups",
    titel: "Groups",
    lead: "Study together: exam dates, topics and files in one place.",
    hinweis: "In a group you all see your exam dates, share notes and turn them into study material.",
    einladungen: "Invitations",
    eingeladenVon: (von) => `@${von} invited you`,
    einladung: "Invitation",
    meineGruppen: "My groups",
    gruenden: "+ Start a group",
    mitCode: "Join with a code",
    mitglieder: (n) => (n === 1 ? "1 member" : `${n} members`),
    verknuepftMit: (name) => `linked with ${name}`,
    meineKlassen: "My classes",
    klasseInfoTitel: "What is a class?",
    klasseInfo: "Your real school class. Your teacher creates it, and courses like “Maths 9a” belong to it.",
    klasse: "Class",
    duUnterrichtest: " · you teach",
    wasIstWas: "Group, class, course: what's what?",
    begriffe: [
      { ikon: "personen", titel: "Group", text: "You study together: friends, a study group, a project. Anyone can start one." },
      { ikon: "schule", titel: "Class", text: "Your real school class. Your teacher creates it and you join with a code." },
      { ikon: "kurse", titel: "Course", text: "A subject in your class, e.g. Maths 5B, with topics and assignments from your teacher." },
    ],
  },

  neu: {
    meta: "New group",
    platzhalter: "e.g. Maths study group",
    nameLabel: "Group name",
    gruenden: "Start a group",
    gruendenText: "For your study group or a project. Then invite the others with a code.",
    titel: "New group",
    text: "For your study group, a class without a teacher or a project. You'll be the group admin and invite the others.",
    anlegen: "Create group",
  },
  code: {
    meta: "Redeem code",
    titel: "Redeem code",
    label: "Code",
    beitreten: "Join",
    grossTitel: "Join with a code",
    grossText: "Got a code from your group or teacher? Then you're in straight away, in your class too.",
    text: "You get the code from the group or your teacher (e.g. ABCD-EFGH).",
    wohin: (gruppe, name) => `${gruppe ? "the group" : "the class"} ${name}`,
    nameBeitreten: (name) => `Join ${name}`,
    passtNicht: "This code doesn't match any group. Maybe it's an invitation code: try it below.",
    schonDrin: (wohin) => `You're already in ${wohin}.`,
    zur: (gruppe) => `Go to ${gruppe ? "group" : "class"}`,
    duTrittst: (wohin) => `You're joining ${wohin}`,
  },
  einladen: {
    titel: "Invite",
    code: "Code",
    link: "Link",
    linkLabel: "Link to join",
    neuFrage: "Create a new code? The old code and the old link will stop working (anyone already in stays in).",
    neuerCode: "New code",
    hinweis: "Anyone who opens the link or types the code under “Redeem code” is in the group straight away.",
  },
  mitglied: {
    keinAdmin: "Remove admin",
    zumAdmin: "Make admin",
    entfernenFrage: (name) => `Remove ${name} from the group?`,
    entfernen: "Remove",
    verlassenFrage: (name) => `Leave the group “${name}”? You can only come back with the code.`,
    verlassen: "Leave group",
  },
  bearbeiten: {
    titel: "Edit group",
    name: "Name",
    schuljahr: "School year",
    umbenennen: "Rename",
    rechte: "What all members can do",
    rechtEinladen: "invite others (see code and link)",
    rechtPruefungen: "add exams and dates",
    rechteSpeichern: "Save permissions",
    verknuepfen: "Link with a class",
    keineKlasse: "You're not in an official class. First join with your teacher's class code.",
    nichtVerknuepft: "not linked",
    verknuepfungSpeichern: "Save link",
    verknuepfenHilfe: "The class's exams will then show up here too. Everything in the group stays in the group.",
    loeschen: "Delete group …",
    loeschenFrage: (name) => (
      <>
        Really delete? Members, exams, wishes, questions and the group&apos;s study material will be gone (shared files stay with the person who uploaded them).
        To confirm, type the name <b>{name}</b>:
      </>
    ),
    bestaetigungLabel: "Name to confirm",
    endgueltig: "Delete for good",
    abbrechen: "Cancel",
  },
  pruefung: {
    eintragenTitel: "+ Add exam or date",
    fach: "Subject",
    fachWaehlen: "Choose subject …",
    art: "Type",
    titel: "Title",
    titelPlatzhalter: "e.g. 2nd test",
    datum: "Date",
    notiz: "Note (optional)",
    notizPlatzhalter: "e.g. chapters 3 and 4",
    eintragen: "Add",
    loeschenLabel: (titel) => `Delete ${titel}`,
    loeschenFrage: (titel) => `Delete “${titel}”?`,
    loeschen: "Delete",
  },

  name: {
    titel: "Invite by username",
    beta: "New: invite by username (still being tested)",
    text: "Type the exact username. The person gets an invitation and decides for themselves whether to join.",
    platzhalter: "e.g. lena.maier",
    label: "Exact username",
    suchen: "Search",
    einladen: "Invite",
    offen: "Open invitations",
    zurueckziehen: "Withdraw",
    zurGruppe: "Go to group →",
    annehmenLabel: (gruppe) => `Accept invitation to ${gruppe}`,
    annehmen: "Accept",
    ablehnenLabel: (gruppe) => `Decline invitation to ${gruppe}`,
    ablehnen: "Decline",
  },

  teilen: {
    zuruecknehmen: "Stop sharing",
    freigeben: "Share with parallel groups",
    stufeLabel: "Group's year",
    linkErstellen: "Create link for next year's students",
    loeschenFrage: "Make all open links invalid?",
    offeneLoeschen: (n) => `Delete open links (${n})`,
    linkLabel: "Hand-over link",
    linkNurJetzt: "You can only see this link now. Pass it on to someone in next year's group.",
    nameNeu: "Name of the new group",
    schulstufe: "Year",
    wirdAngelegt: "Creating …",
    neuAnlegen: "Create new group",
    vonParallel: "Shared by parallel groups",
    vonParallelText: "Other groups in your year shared these topics. You can study with them, but not change anything.",
    aus: (herkunft) => `from ${herkunft}`,
    titel: "Share",
    mitParallel: "Share with parallel groups",
    parallelText: (stufe) =>
      `Parallel groups are groups and classes at the same school and in the same year${stufe !== null ? ` (${stufe})` : ""}. They can read shared topics and study with them, but not change anything.`,
    parallelAnzahl: (n) => (n === 0 ? "There are no parallel groups yet." : n === 1 ? "1 parallel group" : `${n} parallel groups`),
    keinStoff: "No study material in the group yet.",
    freigegeben: "shared with parallel groups",
    weitergeben: "Hand over to next year's students",
    weitergebenText:
      "Whoever opens the link creates a new group and gets a copy of your topics, without members, progress, exams or files. The link works for 60 days and only once.",
    offeneLinks: (n, bis) => `${n === 1 ? "1 open link" : `${n} open links`}, valid until ${bis}`,
    meta: "Take over group",
    weitergabe: "Hand-over",
    uebernehmen: "Take over group",
    gibtWeiter: (name, schuljahr, themen, stufe) => (
      <>
        The group <b>{name}</b>
        {schuljahr ? ` (${schuljahr})` : ""} is handing over its study material: {themen}
        {stufe !== null ? `, ${stufe}` : ""}.
      </>
    ),
    themen: (n) => (n === 1 ? "1 topic" : `${n} topics`),
    kopieText:
      "You create a new group and are its group admin. The topics are copied, without members, progress, exams or files. Whatever you change afterwards only changes your copy.",
    gueltigBis: (bis) => `The link works until ${bis} and only once.`,
    schonEingeloest: "Already used",
    abgelaufen: "Link expired",
    eingeloestText: "This link has already been used. Each link only works once, so ask for a new one.",
    abgelaufenText: "This link no longer works. Please ask the group admin for a new one.",
    zuDeiner: "Go to your group",
  },

  pass: {
    aktiv: "Group Pass active: Plus for everyone",
    noch: (fehlen, ab) => (
      <>
        <b>{fehlen}</b> more {fehlen === 1 ? "member" : "members"} until the Group Pass (Plus for everyone in the group from {ab} members with a confirmed
        email).
      </>
    ),
    beta: "New feature, not for everyone yet",
  },

  gruppe: {
    klasseVerwalten: "Manage class (Teaching) →",
    meta: "Group",
    wort: (gruppe) => (gruppe ? "Group" : "Class"),
    verknuepftMit: "linked with the class",
    leuteEinladen: "Invite people",
    codeWeitergeben: (code) => (
      <>
        Share the code <b className="mono">{code}</b>
      </>
    ),
    pruefungEintragen: "Add an exam",
    countdownText: "Then you all see the countdown",
    stoffHochladen: "Upload material",
    stoffHochladenText: "A photo of your notebook, the AI makes study pages",
    mitschriftTeilen: "Share notes",
    mitschriftTeilenText: "Everyone in the group can open them",
    ersteSchritte: "First steps in your group",
    erledigtVon: (n, von) => `${n} of ${von} done`,
    erledigt: "Done",
    suchenIn: (gruppe) => `Search the ${gruppe ? "group" : "class"}`,
    fach: "Subject",
    alleFaecher: "All subjects",
    suchen: "Search",
    filterLoeschen: "Clear filter",
    naechste: "Next exam",
    keinePruefung: "No exams coming up right now.",
    faecher: "Subjects",
    keineFaecher: "No subjects yet",
    keineFaecherText: "A subject shows up here as soon as you add the first exam in it.",
    plusPruefung: "+ Add exam",
    keinePruefungOffen: "no exams coming up",
    stoff: "Topics →",
    lernstoff: "Group study material",
    hochladen: "+ Upload material",
    keinLernstoff: "No study material yet",
    keinLernstoffText: "Upload photos of your notebook or your notes, and the AI turns them into study pages for everyone.",
    vonKi: "made by AI",
    kalender: "Calendar",
    abonnieren: "Subscribe in your own calendar →",
    keineTermine: "No dates yet",
    keineTermineText: "Add class tests and tests, then everyone sees the countdown.",
    aus: (name) => `from ${name}`,
    fragenMerkzettel: (mitLehrkraft) => (mitLehrkraft ? "Questions & Saved" : "Saved"),
    fragenLehrer: "Questions for the teacher",
    offen: (n) => `${n} open`,
    fragenDer: (gruppe) => `${gruppe ? "Group" : "Class"} questions`,
    merkzettel: "Saved",
    merkzettelText: "What you marked with ☆ (only stored in your browser).",
    dateien: "Files",
    wofuer: (w) => (w === "Allgemein" ? "General" : w),
    plusMitschrift: "+ Share notes",
    keineDateien: "No files yet",
    keineDateienText: (gruppe) => `Share your notes, then everyone in the ${gruppe ? "group" : "class"} can open them.`,
    von: (autor) => `by ${autor}`,
    alleDateien: (n) => `All ${n} files →`,
    archiv: (n) => `Archive (${n} past ${n === 1 ? "exam" : "exams"})`,
    schuljahr: (sj) => `School year ${sj}`,
    mitglieder: (n) => `Members (${n})`,
    du: " (you)",
  },

  kalender: {
    titel: "Exam calendar",
    beta: "New: exam calendar with countdown and study plan",
    bis: "until",
    wochentage: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  },

  hochladen: {
    meta: "Upload material",
    gruppe: "Group",
    titel: "Upload material",
    lead: "Upload photos of your notebook, notes, worksheets or PDFs. The AI turns them into a study page, flashcards and, with Plus, exercises and a practice test for your group. First it tells you what it sees and asks questions. The others in the group only see a topic once you share it.",
    bevor: "Before you upload",
    regeln: [
      "Only your own materials or school content from lessons (notes, notebook, worksheets, textbook pages).",
      "No photos of people, not even of yourself or your classmates.",
      "An AI checks the files first. If something isn't right, the batch won't be built.",
      "The study pages are made by an AI. They can contain mistakes, so compare them with your materials.",
    ],
    zumTutor: "Go to Tutor",
    zumKonto: "Age and parents in your account",
    metaVorschau: "Preview",
    zurueck: "← Upload material",
    vorschau: "Preview",
    entwurf: "Draft, only you can see this",
    kiHinweis: "Made by an AI, may contain mistakes. Compare the page with your materials before you share it.",
  },
};

export const TEXTE: Sprachdatei<typeof de> = { de, en };
