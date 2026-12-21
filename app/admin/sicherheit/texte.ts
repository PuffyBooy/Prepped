import type { Sprachdatei } from "@/lib/sprache";

/** Admin → Sicherheit – Deutsch und Englisch (lib/sprache.ts) */
const de = {
  titel: "Sicherheit",
  allesGruen: "Alles im grünen Bereich.",
  offen: (n: number) => `${n === 1 ? "Ein Punkt" : `${n} Punkte`} zum Anschauen – jeweils mit dem Weg zur Lösung.`,
  neuerSchluessel: "Neuer Hauptschlüssel",
  hilfe:
    "Der Hauptschlüssel steht nur am Server. Damit sind die Einstellungen verschlüsselt (KI-Key, Mail-Passwort, Kalender-Links) und die Anmeldungen unterschrieben. Ein neuer Schlüssel lohnt sich, wenn jemand die Server-Dateien gesehen haben könnte – oder einfach einmal im Jahr.",
  punkte: [
    "Vorher wird die Datenbank gesichert, dann alles umgeschlüsselt. Klappt etwas nicht, bleibt alles, wie es war.",
    "Die Seite ist dabei etwa eine halbe Minute weg.",
    "Danach sind alle abgemeldet und melden sich neu an – Passwörter und Zwei-Faktor bleiben gleich.",
    "Der alte Schlüssel bleibt am Server in backups/ – den braucht nur, wer ein Backup von vor dem Wechsel einspielt.",
  ],
  letzterWechsel: (d: string) => `Letzter Wechsel ${d}: `,
  angefordert: "Angefordert – der Server beginnt in den nächsten 2 Minuten.",
  bestaetigen: "Zum Bestätigen WECHSELN eintippen",
  erzeugen: "Neuen Schlüssel erzeugen",
  hqTitel: "Schlüssel fürs HQ",
  hqHilfe:
    "Das HQ (team.prepped.at) ruft Prepped mit einem Schlüssel auf. Es sieht damit nur Zahlen, Konten-Basisdaten, Meldungen und Wünsche, nie Lernseiten, Tutor-Chats oder Uploads. Jeder Zugriff steht im Protokoll.",
  hqLeer: "Noch kein Schlüssel ausgestellt.",
  hqName: "Name",
  hqAnfang: "Anfang",
  hqAusgestellt: "Ausgestellt",
  hqBenutzt: "Zuletzt benutzt",
  hqStatus: "Status",
  hqNie: "noch nie",
  hqAktiv: "aktiv",
  hqGesperrt: "gesperrt",
  hqSperren: "Sperren",
  hqSperrenJa: "Ja, sperren",
  hqAbbrechen: "Abbrechen",
  hqSperrenFrage: "Das HQ verliert mit diesem Schlüssel sofort den Zugriff. Einen gesperrten Schlüssel kannst du nicht wieder freigeben, nur einen neuen ausstellen.",
  hqNameFeld: "Name des Schlüssels",
  hqAusstellen: "Schlüssel ausstellen",
  hqNeuTitel: "Neuer Schlüssel. Er wird nur jetzt angezeigt.",
  hqNeuHinweis: "Trag ihn im HQ in der .env als PREPPED_HQ_SCHLUESSEL ein. Prepped speichert nur einen Hash und kann ihn nicht noch einmal zeigen.",
  hqNeuFertig: "Ich habe ihn kopiert",
};

const en: typeof de = {
  titel: "Security",
  allesGruen: "All good.",
  offen: (n) => `${n === 1 ? "One item" : `${n} items`} to look at, each with the way to fix it.`,
  neuerSchluessel: "New master key",
  hilfe:
    "The master key exists only on the server. It encrypts the settings (AI key, mail password, calendar links) and signs the sign-ins. A new key is worth it if someone might have seen the server files, or simply once a year.",
  punkte: [
    "First the database is backed up, then everything is re-encrypted. If something fails, everything stays as it was.",
    "The site is down for about half a minute.",
    "Afterwards everyone is signed out and signs in again. Passwords and two-factor stay the same.",
    "The old key stays on the server in backups/. It's only needed to restore a backup from before the change.",
  ],
  letzterWechsel: (d) => `Last change ${d}: `,
  angefordert: "Requested. The server will start in the next 2 minutes.",
  bestaetigen: "To confirm, type WECHSELN",
  erzeugen: "Create new key",
  hqTitel: "Keys for the HQ",
  hqHilfe:
    "The HQ (team.prepped.at) calls Prepped with a key. With it, the HQ only sees numbers, basic account data, reports and wishes, never learning pages, tutor chats or uploads. Every access is logged.",
  hqLeer: "No key issued yet.",
  hqName: "Name",
  hqAnfang: "Start",
  hqAusgestellt: "Issued",
  hqBenutzt: "Last used",
  hqStatus: "Status",
  hqNie: "never",
  hqAktiv: "active",
  hqGesperrt: "blocked",
  hqSperren: "Block",
  hqSperrenJa: "Yes, block",
  hqAbbrechen: "Cancel",
  hqSperrenFrage: "The HQ loses access with this key immediately. A blocked key can't be restored, only replaced with a new one.",
  hqNameFeld: "Name of the key",
  hqAusstellen: "Issue key",
  hqNeuTitel: "New key. It is only shown now.",
  hqNeuHinweis: "Put it in the HQ's .env as PREPPED_HQ_SCHLUESSEL. Prepped only stores a hash and can't show it again.",
  hqNeuFertig: "I copied it",
};

export const TEXTE: Sprachdatei<typeof de> = { de, en };
