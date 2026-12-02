import {
  mailAbgabeBald,
  mailBauen,
  mailEinladung,
  mailEmailBestaetigen,
  mailEmailGeaendert,
  mailElternZustimmung,
  mailLehrkraftPruefung,
  mailPasswortGeaendert,
  mailPasswortVergessen,
  mailPruefungBald,
  mailStartphaseEndet,
  mailTest,
  mailWillkommen,
  mailZugangAngelegt,
  seiteEinsetzen,
  type MailInhalt,
} from "@/lib/mail-vorlagen";

/**
 * Alle automatischen Mails mit Beispieldaten – für die Vorschau unter Admin → E-Mail (und zum Anschauen im Test).
 * Namen, Kurse und Links sind ausgedacht; die Adresse der Seite ist die echte.
 */
export function mailBeispiele(seite: string): { schluessel: string; name: string; mail: MailInhalt }[] {
  const s = seite.replace(/\/+$/, "");
  const abmelden = `${s}/konto/benachrichtigungen#erinnerungen`;
  const liste: [string, string, MailInhalt][] = [
    ["willkommen", "Willkommen (Schüler:in)", mailWillkommen("lena.huber", `${s}/`, `${s}/email-bestaetigen?token=beispiel`, "mitglied", { code: "481907", minuten: 10 })],
    ["willkommen-lehrkraft", "Willkommen (Lehrkraft)", mailWillkommen("m.berger", `${s}/`, `${s}/email-bestaetigen?token=beispiel`, "lehrkraft")],
    ["bestaetigen", "E-Mail bestätigen", mailEmailBestaetigen("lena.huber", `${s}/email-bestaetigen?token=beispiel`)],
    ["passwort", "Passwort vergessen", mailPasswortVergessen("lena.huber", `${s}/passwort-neu?token=beispiel`)],
    ["passwort-geaendert", "Passwort geändert", mailPasswortGeaendert("lena.huber", `${s}/passwort-vergessen`)],
    ["email-geaendert", "E-Mail-Adresse geändert", mailEmailGeaendert("lena.huber", "lena.alt@example.at", "lena@example.at")],
    ["zugang", "Zugang angelegt", mailZugangAngelegt("ben.gruber", "m.berger", "6B", `${s}/passwort-neu?token=beispiel&neu=1`, "mitglied")],
    [
      "eltern",
      "Eltern-Zustimmung (unter 14)",
      mailElternZustimmung({ kind: "Lena", benutzername: "lena.huber", anbieter: "Anthropic PBC, San Francisco, USA (KI-Modell „Claude“)", url: `${s}/eltern/bestaetigen?token=beispiel`, tage: 14 }),
    ],
    ["einladung", "Einladung", mailEinladung("m.berger", "Schüler:in", "6B", 7, `${s}/einladung/beispiel`, "K7QX-4P2M")],
    [
      "pruefung",
      "Prüfung in 3 Tagen",
      mailPruefungBald({
        name: "Lena",
        art: "Schularbeit",
        titel: "Kohlenwasserstoffe",
        kurs: "Chemie 6B",
        datumText: "Donnerstag, 3. Dezember",
        tage: 3,
        themen: [
          { titel: "Alkane", info: "Lernseite, Lernkarten", erledigt: true },
          { titel: "Alkene & Alkine", info: "Lernseite, Übungen", erledigt: true },
          { titel: "Isomerie", info: "Lernseite, Übungen" },
          { titel: "Nomenklatur", info: "Übungen, Probetest" },
        ],
        geoeffnet: 2,
        plan: [
          ["Heute", "2 Punkte aus der Checkliste"],
          ["Mittwoch", "Wiederholen – Lernkarten und Probetest"],
          ["Donnerstag", "Schularbeit"],
        ],
        notiz: "Taschenrechner mitnehmen, Periodensystem bekommst du.",
        url: `${s}/pruefungen/1`,
        abmeldenUrl: abmelden,
      }),
    ],
    [
      "pruefung-morgen",
      "Prüfung morgen",
      mailPruefungBald({
        name: "Lena",
        art: "Test",
        titel: "Vektoren",
        kurs: "Mathematik 6B",
        datumText: "Montag, 30. November",
        tage: 1,
        themen: [{ titel: "Vektoren im Raum", info: "Lernseite, Übungen", erledigt: true }],
        geoeffnet: 1,
        plan: [
          ["Heute", "Nur noch wiederholen – Lernkarten und Probetest, nichts Neues mehr"],
          ["Morgen", "Test"],
        ],
        notiz: "",
        url: `${s}/pruefungen/2`,
        abmeldenUrl: abmelden,
      }),
    ],
    [
      "abgabe",
      "Abgabe endet bald",
      mailAbgabeBald({
        name: "Lena",
        titel: "2.16a-d 2.18 3.1-3.4",
        kurs: "Mathematik 6B",
        fristText: "am Montag um 08:00 Uhr",
        erledigt: 4,
        noetig: 6,
        gesamt: 7,
        offen: [{ text: "3.2" }, { text: "3.3" }, { text: "3.4", info: "Frage von dir offen" }],
        url: `${s}/abgaben/1`,
        abmeldenUrl: abmelden,
      }),
    ],
    [
      "lehrkraft",
      "Prüfung meines Kurses (Lehrkraft)",
      mailLehrkraftPruefung({
        name: "Mag. Berger",
        art: "Schularbeit",
        titel: "Kohlenwasserstoffe",
        kurs: "Chemie 6B",
        datumText: "Donnerstag, 10. Dezember",
        tage: 7,
        themen: [
          { titel: "Alkane", seiten: 3 },
          { titel: "Isomerie", seiten: 0 },
        ],
        url: `${s}/unterricht/kurs/1#pruefungen`,
        abmeldenUrl: abmelden,
      }),
    ],
    [
      "startphase",
      "Startphase endet (Plan)",
      mailStartphaseEndet({
        name: "Lena",
        bisText: "31.8.2027",
        tage: 30,
        gruenderBisText: "30.11.2027",
        funktionen: ["Fotos im Tutor", "Eigene Übungen mit KI", "Probetests", "Podcasts und Hörfassung"],
        url: `${s}/konto/plan`,
        abmeldenUrl: `${s}/konto/benachrichtigungen#erinnerungen`,
      }),
    ],
    [
      "mitteilung",
      "Mitteilung aus dem Kurs",
      mailBauen({
        betreff: "Chemie 6B: Morgen bitte Taschenrechner mitnehmen",
        vorschau: "Morgen bitte Taschenrechner mitnehmen",
        ueberzeile: "Mitteilung · Chemie 6B",
        titel: "Mitteilung aus Chemie 6B",
        absaetze: ["Hallo Lena,", "m.berger schreibt an Chemie 6B:"],
        hinweis: ["Morgen bitte Taschenrechner mitnehmen", "info"],
        knopf: ["Zu Prepped", `${s}/`],
        abmelden,
        abmeldenText: "Mitteilungen per Mail abbestellen",
        grund: "Du bekommst diese Mail, weil du im Kurs Chemie 6B bist.",
      }),
    ],
    [
      "admin",
      "Benachrichtigung an den Admin",
      mailBauen({
        betreff: "[Prepped] Neue Anfrage: Demo-Gymnasium",
        ueberzeile: "Admin · Neue Schul-Anfrage",
        titel: "Neue Anfrage: Demo-Gymnasium",
        absaetze: ["Schule: Demo-Gymnasium, Wien\nVon: Anna Beispiel (Lehrkraft)\nE-Mail: anna@example.at", "Wir würden Prepped gern in zwei Klassen ausprobieren."],
        knopf: ["Anfragen ansehen", `${s}/admin/anfragen`],
        grund: "Benachrichtigung an den Admin. Abschalten unter Admin → E-Mail → Benachrichtigungen an dich.",
      }),
    ],
    ["test", "Test-Mail", mailTest("admin", `${s}/admin/email`)],
  ];
  return liste.map(([schluessel, name, mail]) => ({ schluessel, name, mail: seiteEinsetzen(mail, s) }));
}
