import type { Sprachdatei } from "@/lib/sprache";

/** Texte von Admin › Schulen › Anfragen */
const de = {
  titel: (n: number) => `Anfragen von Schulen (${n})`,
  erklaerung: (offen: number, monate: number) =>
    `Kommen über das Formular auf der Startseite. ${offen} noch offen. Anfragen werden nach ${monate} Monaten automatisch gelöscht; erledigte am besten gleich löschen.`,
  keine: "Noch keine Anfragen.",
  status: { neu: "neu", "in Kontakt": "in Kontakt", erledigt: "erledigt" } as Record<string, string>,
  statusLabel: "Status",
  loeschenFrage: "Diese Anfrage löschen?",
  loeschen: "Löschen",
  // SchuleZuAnfrage
  anlegen: "Schule anlegen/übernehmen",
  keineSchule: "Keine passende Schule gefunden.",
  uebernehmen: "übernehmen",
  neu: "Neu anlegen",
  schulStatus: {
    verzeichnis: "Nur im Verzeichnis",
    inoffiziell: "Inoffiziell",
    aktiv: "Aktiv (über der Schwelle)",
    pilot: "Pilotschule",
    partner: "Partnerschule",
    zahlend: "Schul-Plan",
  } as Record<string, string>,
};

export const TEXTE: Sprachdatei<typeof de> = {
  de,
  en: {
    titel: (n) => `Requests from schools (${n})`,
    erklaerung: (offen, monate) =>
      `These come via the form on the home page. ${offen} still open. Requests are deleted automatically after ${monate} months; best delete finished ones straight away.`,
    keine: "No requests yet.",
    status: { neu: "new", "in Kontakt": "in contact", erledigt: "done" },
    statusLabel: "Status",
    loeschenFrage: "Delete this request?",
    loeschen: "Delete",
    anlegen: "Create/take over school",
    keineSchule: "No matching school found.",
    uebernehmen: "take over",
    neu: "Create new",
    schulStatus: {
      verzeichnis: "Directory only",
      inoffiziell: "Unofficial",
      aktiv: "Active (over the threshold)",
      pilot: "Pilot school",
      partner: "Partner school",
      zahlend: "School plan",
    },
  },
};
