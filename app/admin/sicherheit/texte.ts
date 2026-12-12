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
};

export const TEXTE: Sprachdatei<typeof de> = { de, en };
