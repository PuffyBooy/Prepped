/**
 * Sprachdatei (lib/sprache.ts) für die Abgaben der Schüler:innen: Liste, Blatt, Abhaken, Datei-Abgabe, Klasse beitreten.
 * Läuft am Server und im Browser.
 */
import { SPRACHEN, type Sprachdatei, type Sprache } from "@/lib/sprache";
import { datumMitZeit, ZEITZONE } from "@/lib/zeit";

/** Datum mit Uhrzeit in der Sprache der Seite (Deutsch: genau wie datumMitZeit aus lib/zeit.ts) */
export function datumZeit(wert: Date | string, sprache: Sprache): string {
  if (sprache === "de") return datumMitZeit(wert);
  const d = typeof wert === "string" ? new Date(wert) : wert;
  return d.toLocaleString(SPRACHEN[sprache].intl, { timeZone: ZEITZONE, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

const de = {
  liste: {
    meta: "Abgaben",
    titel: "Abgaben",
    lead: "Hak ab, was du gerechnet hast. Hängst du, stell eine Frage.",
    deineKlassen: (namen: string) => `Deine Klassen: ${namen}`,
    beitretenTitel: "Tritt deiner Klasse bei",
    beitretenText: "Hier landen die Aufgabenblätter deiner Lehrkraft. Gib dafür ihren Klassen-Code ein.",
    leerTitel: "Gerade nichts abzugeben",
    leerText: "Sobald deine Lehrkraft ein Aufgabenblatt austeilt, steht es hier.",
    offen: "Offen",
    vorbei: "Frist vorbei",
    bis: (datum: string) => `bis ${datum}`,
    ohneFrist: "ohne Frist",
    noetig: (erledigt: number, noetig: number) => `${erledigt}/${noetig} nötig`,
  },
  blatt: {
    meta: "Aufgabenblatt",
    zurueck: "← Abgaben",
    frist: (datum: string) => `Frist ${datum}`,
    ohneFrist: "ohne Frist",
  },
  beitreten: {
    titel: "Klasse beitreten",
    text: "Den Code bekommst du von deiner Lehrkraft.",
    code: "Code",
    beitreten: "Beitreten",
    einloesen: "Einlösen",
    keinCode: "Kein Code? Frag deine Lehrkraft – du kannst bis dahin ",
    alleinLernen: "schon allein lernen",
  },
  datei: {
    titel: "Ausarbeitung hochladen",
    text: (mb: number) => `Fotos von deinem Heft oder ein PDF (höchstens ${mb} MB pro Datei). Nur du und deine Lehrkraft sehen sie.`,
    zuGross: (name: string, mb: number) => `„${name}“ ist zu groß (höchstens ${mb} MB).`,
    entfernen: "Entfernen",
    laedt: (prozent: number) => `Lädt hoch … ${prozent} %`,
    hochladen: "📷 Foto oder PDF hochladen",
  },
  abhaken: {
    restTage: (tage: number, std: number) => `noch ${tage} ${tage === 1 ? "Tag" : "Tage"}${std ? ` ${std} Std.` : ""}`,
    restStd: (std: number, min: number) => `noch ${std} Std. ${min} Min.`,
    restMin: (min: number) => `noch ${min} Min.`,
    nichtGespeichert: "Konnte nicht gespeichert werden.",
    verspaetet: "verspätet",
    frageZu: (id: string) => `Frage zu ${id}`,
    deineFrage: (text: string) => `Deine Frage: ${text}`,
    frageStellen: "Frage stellen",
    unklar: (id: string) => `Was ist bei ${id} unklar? (optional)`,
    frageAendern: "Frage ändern",
    zurueckziehen: "Zurückziehen",
    beantwortet: "Die Lehrkraft hat die Frage als beantwortet markiert.",
    bonus: (v: string) => `Bonus: ${v}`,
    genug: "✓ genug gerechnet",
    nochBis: (rest: number, schwelle: number) => `noch ${rest} bis ${schwelle} %`,
    erledigteBeispiele: "Erledigte Beispiele",
    gesperrt: "Frist vorbei, das Blatt ist gesperrt.",
    verspaetetHinweis: "Frist vorbei: was du jetzt abhakst, wird als „verspätet“ markiert.",
    ohneFrist: "Ohne Frist.",
    tippen: "Tippe auf ein Beispiel, wenn du es gerechnet hast. „?“ = Frage an die Lehrkraft.",
    freiwillig: (belohnung: string) => `Freiwillig · ${belohnung}`,
    geschafft: (kurz: string) => `★ ${kurz} geschafft`,
    bonusText: (belohnung: string) => `Zählt nicht zu den nötigen Beispielen. Hak alle ab, dann sieht deine Lehrkraft: ${belohnung} verdient.`,
    kommentar: "Kommentar an die Lehrkraft (optional)",
    kommentarBeispiel: "z. B. War am Mittwoch krank.",
    kommentarSpeichern: "Kommentar speichern",
  },
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    liste: {
      meta: "Submissions",
      titel: "Submissions",
      lead: "Tick off what you've worked out. Stuck? Ask a question.",
      deineKlassen: (namen) => `Your classes: ${namen}`,
      beitretenTitel: "Join your class",
      beitretenText: "Your teacher's worksheets show up here. To get them, enter your teacher's class code.",
      leerTitel: "Nothing to hand in right now",
      leerText: "As soon as your teacher hands out a worksheet, you'll find it here.",
      offen: "Open",
      vorbei: "Deadline passed",
      bis: (datum) => `due ${datum}`,
      ohneFrist: "no deadline",
      noetig: (erledigt, noetig) => `${erledigt}/${noetig} needed`,
    },
    blatt: {
      meta: "Worksheet",
      zurueck: "← Submissions",
      frist: (datum) => `Deadline ${datum}`,
      ohneFrist: "no deadline",
    },
    beitreten: {
      titel: "Join a class",
      text: "You get the code from your teacher.",
      code: "Code",
      beitreten: "Join",
      einloesen: "Redeem",
      keinCode: "No code? Ask your teacher. Until then you can ",
      alleinLernen: "start learning on your own",
    },
    datei: {
      titel: "Upload your work",
      text: (mb) => `Photos of your exercise book or a PDF (max. ${mb} MB per file). Only you and your teacher can see them.`,
      zuGross: (name, mb) => `“${name}” is too big (max. ${mb} MB).`,
      entfernen: "Remove",
      laedt: (prozent) => `Uploading … ${prozent} %`,
      hochladen: "📷 Upload photo or PDF",
    },
    abhaken: {
      restTage: (tage, std) => `${tage} ${tage === 1 ? "day" : "days"}${std ? ` ${std} h` : ""} left`,
      restStd: (std, min) => `${std} h ${min} min left`,
      restMin: (min) => `${min} min left`,
      nichtGespeichert: "Couldn't be saved.",
      verspaetet: "late",
      frageZu: (id) => `Question about ${id}`,
      deineFrage: (text) => `Your question: ${text}`,
      frageStellen: "Ask a question",
      unklar: (id) => `What's unclear about ${id}? (optional)`,
      frageAendern: "Change question",
      zurueckziehen: "Withdraw",
      beantwortet: "Your teacher has marked the question as answered.",
      bonus: (v) => `Bonus: ${v}`,
      genug: "✓ enough done",
      nochBis: (rest, schwelle) => `${rest} more to reach ${schwelle} %`,
      erledigteBeispiele: "Exercises done",
      gesperrt: "Deadline passed, the sheet is locked.",
      verspaetetHinweis: "Deadline passed: anything you tick off now is marked as “late”.",
      ohneFrist: "No deadline.",
      tippen: "Tap an exercise once you've worked it out. “?” = question for your teacher.",
      freiwillig: (belohnung) => `Optional · ${belohnung}`,
      geschafft: (kurz) => `★ ${kurz} achieved`,
      bonusText: (belohnung) => `Doesn't count towards the required exercises. Tick them all off and your teacher will see: ${belohnung} earned.`,
      kommentar: "Comment for your teacher (optional)",
      kommentarBeispiel: "e.g. I was ill on Wednesday.",
      kommentarSpeichern: "Save comment",
    },
  },
};
