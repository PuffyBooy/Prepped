/**
 * Sprachdatei (lib/sprache.ts) für Prüfungen (/pruefungen, /pruefungen/[id], /pruefungen/eintragen) und die Karten
 * components/PruefungKarte.tsx und components/PruefungThemenWahl.tsx. Läuft am Server und im Browser.
 */
import type { Sprachdatei, Sprache } from "@/lib/sprache";
import { heuteInWien } from "@/lib/zeit";

/** Arten von Prüfungen (in der Datenbank deutsch gespeichert) auf Englisch; Unbekanntes bleibt wie es ist */
const ARTEN_EN: Record<string, string> = {
  Schularbeit: "Class test",
  Test: "Test",
  Stundenwiederholung: "Oral quiz",
  "Mündliche Prüfung": "Oral exam",
  Sonstiges: "Other",
};
export function artName(art: string, sprache: Sprache): string {
  return sprache === "de" ? art : (ARTEN_EN[art] ?? art);
}

/** Wie abstandText (lib/pruefungen.ts), auf Englisch: „today“, „in 3 days“ … (Deutsch: deText unverändert) */
export function abstandIn(datum: string, deText: string, sprache: Sprache): string {
  if (sprache === "de") return deText;
  const heute = new Date(heuteInWien() + "T00:00:00Z").getTime();
  const tage = Math.round((new Date(datum + "T00:00:00Z").getTime() - heute) / 86_400_000);
  if (tage === 0) return "today";
  if (tage === 1) return "tomorrow";
  if (tage === -1) return "yesterday";
  return tage > 0 ? `in ${tage} days` : `${-tage} days ago`;
}

const de = {
  titel: "Prüfungen",
  kicker: "Lernen",
  lead: "Was wann drankommt.",
  aendern: "Ändern",
  eintragen: "Prüfung eintragen",
  kommende: "Kommende",
  leerTitel: "Noch keine Prüfung eingetragen",
  leerMitKlasse: "Trag ein, wann deine nächste Schularbeit oder Prüfung ist. Prüfungen deiner Klasse kommen automatisch dazu.",
  leerOhneKlasse: "Trag ein, wann deine nächste Schularbeit oder Prüfung ist. Bist du in einer Klasse, kommen ihre Prüfungen automatisch dazu.",
  klasseBeitreten: "Klasse beitreten",
  keineTitel: "Gerade keine Prüfung",
  keineText: "Sobald eine eingetragen ist, steht sie hier.",
  zuFaechern: "Zu den Fächern",
  fruehere: "Frühere",
  // [id]
  pruefung: "Prüfung",
  alle: "← Alle Prüfungen",
  nurFuerDich: "Nur für dich",
  probetest: (thema: string | null) => `📝 Probetest${thema !== null ? `: ${thema}` : " machen"}`,
  uebungsset: "🎯 Übungsset für diese Prüfung",
  probe: "⏱ Probeschularbeit",
  checkliste: "Deine Checkliste",
  dasKommtDran: "Das kommt dran",
  keineThemenTitel: "Noch keine Themen",
  keineThemenText: "Wähl aus, was drankommt – dann gibt's hier eine Checkliste zum Lernen.",
  themenWaehlen: "Themen wählen",
  keineThemen: "Für diese Prüfung sind noch keine Themen ausgewählt.",
  bereicheVon: (titel: string) => `Bereiche von ${titel}`,
  // eintragen
  zurueck: "← Zurück",
  aendernTitel: "Prüfung ändern",
  eintragenLead: "Dann zählt Heute runter und der Tutor weiß, was drankommt.",
  // EigenePruefung
  fach: "Fach",
  fachWaehlen: "Fach wählen …",
  art: "Art",
  titelFeld: "Titel",
  titelPlatzhalter: "z. B. 2. Schularbeit",
  datum: "Datum",
  wasKommt: "Was kommt dran?",
  wasKommtHinweis: "(optional – daraus wird deine Checkliste)",
  keinStoff: "Für dieses Fach gibt es noch keinen Stoff.",
  notiz: "Notiz (optional)",
  notizPlatzhalter: "z. B. Kapitel 3 und 4, Taschenrechner mit",
  nurFuerDichText: " Nur für dich – deine Lehrkraft und andere sehen sie nicht.",
  moment: "Einen Moment …",
  speichern: "Speichern",
  eintragenKnopf: "Eintragen",
  loeschenFrage: (titel: string) => `„${titel}“ löschen?`,
  loeschen: "Löschen",
  // PruefungKarte
  themenFuer: (titel: string) => `Themen für ${titel}`,
  keineThemenKarte: "Noch keine Themen ausgewählt.",
  // PruefungThemenWahl
  lernplanHinweis: "(optional – daraus wird euer Lernplan)",
  betaTitel: "Neu: Prüfungskalender mit Lernplan",
  lernstoffGruppe: " · Lernstoff der Gruppe",
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    titel: "Exams",
    kicker: "Learning",
    lead: "What's coming up and when.",
    aendern: "Edit",
    eintragen: "Add exam",
    kommende: "Upcoming",
    leerTitel: "No exam added yet",
    leerMitKlasse: "Add when your next class test or exam is. Exams from your class are added automatically.",
    leerOhneKlasse: "Add when your next class test or exam is. If you're in a class, its exams are added automatically.",
    klasseBeitreten: "Join a class",
    keineTitel: "No exams right now",
    keineText: "As soon as one is added, it will show up here.",
    zuFaechern: "Go to subjects",
    fruehere: "Past",
    pruefung: "Exam",
    alle: "← All exams",
    nurFuerDich: "Only for you",
    probetest: (thema) => `📝 ${thema !== null ? `Practice test: ${thema}` : "Take the practice test"}`,
    uebungsset: "🎯 Practice set for this exam",
    probe: "⏱ Practice class test",
    checkliste: "Your checklist",
    dasKommtDran: "What's on it",
    keineThemenTitel: "No topics yet",
    keineThemenText: "Choose what's on it and you'll get a checklist for studying here.",
    themenWaehlen: "Choose topics",
    keineThemen: "No topics have been chosen for this exam yet.",
    bereicheVon: (titel) => `Sections of ${titel}`,
    zurueck: "← Back",
    aendernTitel: "Edit exam",
    eintragenLead: "Then Today counts down and the tutor knows what's on it.",
    fach: "Subject",
    fachWaehlen: "Choose a subject …",
    art: "Type",
    titelFeld: "Title",
    titelPlatzhalter: "e.g. 2nd class test",
    datum: "Date",
    wasKommt: "What's on it?",
    wasKommtHinweis: "(optional, this becomes your checklist)",
    keinStoff: "There's no material for this subject yet.",
    notiz: "Note (optional)",
    notizPlatzhalter: "e.g. chapters 3 and 4, bring a calculator",
    nurFuerDichText: " Only for you. Your teacher and others can't see it.",
    moment: "One moment …",
    speichern: "Save",
    eintragenKnopf: "Add",
    loeschenFrage: (titel) => `Delete “${titel}”?`,
    loeschen: "Delete",
    themenFuer: (titel) => `Topics for ${titel}`,
    keineThemenKarte: "No topics chosen yet.",
    lernplanHinweis: "(optional, this becomes your study plan)",
    betaTitel: "New: exam calendar with study plan",
    lernstoffGruppe: " · Group study material",
  },
};
