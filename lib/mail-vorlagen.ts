/**
 * Gestaltung der automatischen E-Mails (Vorbild: Campus-Projekt): schlicht wie ein Brief – heller Grund,
 * Prepped-Schriftzug oben, Titel, Text, Übersicht und ein Knopf. Nur Tabellen und Inline-Stile
 * (damit es in Outlook, Gmail und Apple Mail gleich aussieht), eigene Farben für den Dunkelmodus,
 * und zu jeder Mail eine reine Textfassung.
 */

export type MailInhalt = { betreff: string; html: string; text: string };

const TINTE = "#111111";
const LEISE = "#55554f";
const LINIE = "#e4e4de";
const LIMETTE = "#c6f432";
const SCHRIFT = "font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;";

const DUNKEL_CSS =
  "@media (prefers-color-scheme: dark){" +
  ".m-grund{background:#121211 !important;}.m-text{color:#f2f2ec !important;}.m-leise{color:#a8a8a0 !important;}" +
  ".m-linie{border-color:#2e2e2a !important;}.m-kasten{background:#1c1c1a !important;}}" +
  "[data-ogsc] .m-text{color:#f2f2ec !important;}[data-ogsc] .m-leise{color:#a8a8a0 !important;}" +
  "[data-ogsb] .m-grund{background:#121211 !important;}[data-ogsb] .m-kasten{background:#1c1c1a !important;}";

const h = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const stil = (groesse: number, farbe = TINTE, mehr = "") => `${SCHRIFT}font-size:${groesse}px;line-height:${Math.round(groesse * 1.5)}px;color:${farbe};${mehr}`;

export type MailTeile = {
  betreff: string;
  /** Text in der Postfach-Vorschau */
  vorschau?: string;
  titel: string;
  absaetze?: string[];
  /** hervorgehobener Absatz */
  hinweis?: [string, "erfolg" | "gefahr" | "info"];
  /** Übersicht [links, rechts, Festbreitenschrift?] */
  tabelle?: [string, string, boolean?][];
  knopf?: [string, string];
  /** kleiner Text unter dem Knopf, darunter der Link zum Kopieren */
  nachsatz?: string;
};

export function mailBauen(t: MailTeile): MailInhalt {
  const rand = { erfolg: "#1e7a3c", gefahr: "#c8341b", info: TINTE };
  let inhalt = "";
  for (const a of t.absaetze ?? []) inhalt += `<p class="m-text" style="margin:0 0 16px;${stil(16)}">${h(a).replace(/\n/g, "<br>")}</p>`;
  if (t.hinweis) {
    const [text, art] = t.hinweis;
    inhalt +=
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;"><tr>` +
      `<td class="m-kasten m-text" style="background:#f6f6f1;border-left:3px solid ${rand[art]};padding:12px 16px;${stil(15)}">${h(text).replace(/\n/g, "<br>")}</td></tr></table>`;
  }
  if (t.tabelle?.length) {
    inhalt += `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 22px;border-collapse:collapse;">`;
    for (const [l, r, fest] of t.tabelle) {
      const wert = fest ? `font-family:Menlo,Consolas,'Courier New',monospace;font-size:16px;line-height:24px;color:${TINTE};letter-spacing:1px;` : stil(15);
      inhalt +=
        `<tr><td class="m-leise m-linie" style="padding:8px 12px 8px 0;border-bottom:1px solid ${LINIE};width:40%;${stil(14, LEISE)}">${h(l)}</td>` +
        `<td class="m-text m-linie" style="padding:8px 0;border-bottom:1px solid ${LINIE};${wert}">${h(r)}</td></tr>`;
    }
    inhalt += "</table>";
  }
  if (t.knopf?.[1]) {
    const [beschriftung, link] = t.knopf;
    inhalt +=
      `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0;"><tr>` +
      `<td style="border-radius:12px;background:${TINTE};">` +
      `<a href="${h(link)}" style="display:inline-block;padding:13px 22px;${SCHRIFT}font-size:16px;line-height:20px;font-weight:700;color:${LIMETTE};text-decoration:none;border-radius:12px;">${h(beschriftung)}</a>` +
      `</td></tr></table>`;
    if (t.nachsatz !== undefined) {
      inhalt += `<p class="m-leise" style="margin:6px 0 8px;${stil(13, LEISE)}">${h(t.nachsatz)}<br><a href="${h(link)}" style="color:${LEISE};word-break:break-all;">${h(link)}</a></p>`;
    }
  }

  const html =
    `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">` +
    `<title>${h(t.betreff)}</title><style>${DUNKEL_CSS}</style></head>` +
    `<body class="m-grund" style="margin:0;padding:0;background:#f2f2ec;-webkit-text-size-adjust:100%;">` +
    `<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${h(t.vorschau ?? "")}</div>` +
    `<table role="presentation" class="m-grund" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f2ec;"><tr><td align="center" style="padding:32px 16px;">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">` +
    // Schriftzug
    `<tr><td style="padding:0 0 16px;">` +
    `<span style="display:inline-block;width:24px;height:24px;line-height:22px;text-align:center;background:${LIMETTE};border:2px solid ${TINTE};border-radius:7px;font-size:15px;font-weight:800;color:${TINTE};vertical-align:middle;">&#10003;</span>` +
    `<span class="m-text" style="${SCHRIFT}font-size:22px;font-weight:800;letter-spacing:-1px;color:${TINTE};vertical-align:middle;padding-left:8px;">prepped</span>` +
    `</td></tr>` +
    // Inhalt
    `<tr><td class="m-kasten m-linie" style="background:#ffffff;border:1px solid ${LINIE};border-radius:18px;padding:26px 24px 18px;">` +
    `<h1 class="m-text" style="margin:0 0 18px;${stil(22, TINTE, "font-weight:800;line-height:28px;letter-spacing:-0.5px;")}">${h(t.titel)}</h1>` +
    inhalt +
    `</td></tr>` +
    // Fuß
    `<tr><td class="m-leise" style="padding:16px 4px 0;${stil(12, LEISE, "line-height:18px;")}">Automatische Nachricht von Prepped. Auf diese E-Mail kannst du antworten.</td></tr>` +
    `</table></td></tr></table></body></html>`;

  let text = `${t.titel}\n${"=".repeat(Math.min(60, t.titel.length))}\n\n`;
  for (const a of t.absaetze ?? []) text += `${a}\n\n`;
  if (t.hinweis) text += `» ${t.hinweis[0]}\n\n`;
  for (const [l, r] of t.tabelle ?? []) text += `${l}: ${r}\n`;
  if (t.tabelle?.length) text += "\n";
  if (t.knopf?.[1]) text += `${t.knopf[0]}: ${t.knopf[1]}\n${t.nachsatz ? `${t.nachsatz}\n` : ""}\n`;
  text += "--\nAutomatische Nachricht von Prepped.\n";
  return { betreff: t.betreff, html, text };
}

/* ---------------------------- die einzelnen Mails ---------------------------- */

export const ROLLE_TEXT: Record<string, string> = { admin: "Admin", lehrkraft: "Lehrkraft", mitglied: "Schüler:in" };

/** Die drei wichtigsten Dinge zum Start – je nach Rolle (Willkommens- und Zugangs-Mail) */
export function ersteSchritte(rolle: string | null | undefined): string {
  const schritte =
    rolle === "lehrkraft" || rolle === "admin"
      ? [
          "Unter „Meine Kurse“ deinen Kurs anlegen und die Schüler:innen per Link oder Code einladen.",
          "Unter „Stoff & Material“ eine Lernseite bauen – die KI macht sie dir aus PDF, Fotos oder Word.",
          "Ein Aufgabenblatt anlegen – auf Wunsch gleich als Teams-Aufgabe.",
        ]
      : [
          "Unter „Fächer“ dein erstes Thema öffnen – Lernseiten, Lernkarten und Übungen.",
          "Den Tutor auf der Startseite fragen, wenn dir etwas unklar ist.",
          "Unter „Abgaben“ abhaken, was du gerechnet hast, und unter „Prüfungen“ den Lernplan ansehen.",
        ];
  return `So startest du:\n${schritte.map((s, i) => `${i + 1}. ${s}`).join("\n")}\n\nBeim ersten Login zeigt dir eine kurze Tour, wo alles ist. Antworten auf Fragen findest du jederzeit unter „Hilfe“.`;
}

export function mailWillkommen(name: string, url: string, bestaetigenUrl?: string, rolle?: string | null): MailInhalt {
  return mailBauen({
    betreff: "Willkommen bei Prepped",
    vorschau: "Dein Account ist bereit – so startest du.",
    titel: `Willkommen, ${name}!`,
    absaetze: [
      rolle === "lehrkraft" || rolle === "admin"
        ? "Dein Account bei Prepped ist angelegt. Hier verwaltest du Kurse, baust Lernstoff (auch mit KI), stellst Aufgabenblätter und siehst, wo deine Klasse Fragen hat."
        : "Dein Account bei Prepped ist angelegt. Hier findest du Stoff, Lernkarten, Übungen und Probetests für deine nächsten Prüfungen, dazu einen KI-Tutor und deine Abgaben.",
      ersteSchritte(rolle),
      bestaetigenUrl ? "Bitte bestätige noch kurz deine E-Mail-Adresse. Nur dann kannst du ein vergessenes Passwort selbst zurücksetzen." : "",
    ].filter(Boolean),
    tabelle: [["Benutzername", name, true]],
    knopf: bestaetigenUrl ? ["E-Mail bestätigen", bestaetigenUrl] : ["Zu Prepped", url],
    nachsatz: bestaetigenUrl ? "Der Link gilt 24 Stunden. Funktioniert der Knopf nicht, kopier diese Adresse in den Browser:" : undefined,
  });
}

export function mailEmailBestaetigen(name: string, url: string): MailInhalt {
  return mailBauen({
    betreff: "Bitte bestätige deine E-Mail-Adresse",
    vorschau: "Ein Klick, dann ist deine Adresse bestätigt.",
    titel: "E-Mail-Adresse bestätigen",
    absaetze: [`Hallo ${name},`, "bitte bestätige, dass diese E-Mail-Adresse zu deinem Prepped-Account gehört."],
    knopf: ["E-Mail bestätigen", url],
    nachsatz: "Der Link gilt 24 Stunden. Warst du das nicht? Dann kannst du diese Mail ignorieren.",
  });
}

export function mailPasswortVergessen(name: string, url: string): MailInhalt {
  return mailBauen({
    betreff: "Neues Passwort für Prepped",
    vorschau: "Hier kannst du ein neues Passwort festlegen.",
    titel: "Neues Passwort festlegen",
    absaetze: [`Hallo ${name},`, "du (oder jemand anderes) hat ein neues Passwort angefordert. Über den Knopf legst du eines fest."],
    hinweis: ["Warst du das nicht? Dann ignoriere diese Mail einfach, dein Passwort bleibt wie es ist.", "info"],
    knopf: ["Neues Passwort festlegen", url],
    nachsatz: "Der Link gilt 1 Stunde und funktioniert nur einmal.",
  });
}

export function mailPasswortGeaendert(name: string, url: string): MailInhalt {
  return mailBauen({
    betreff: "Dein Passwort wurde geändert",
    vorschau: "Dein Prepped-Passwort ist neu.",
    titel: "Passwort geändert",
    absaetze: [`Hallo ${name},`, "das Passwort deines Prepped-Accounts wurde gerade geändert."],
    hinweis: ["Warst du das nicht? Setz sofort über „Passwort vergessen“ ein neues und sag dem Admin Bescheid.", "gefahr"],
    knopf: ["Passwort vergessen?", url],
  });
}

export function mailEmailGeaendert(name: string, alt: string, neu: string): MailInhalt {
  return mailBauen({
    betreff: "Deine E-Mail-Adresse wurde geändert",
    titel: "E-Mail-Adresse geändert",
    absaetze: [`Hallo ${name},`, "die E-Mail-Adresse deines Prepped-Accounts wurde geändert. Mails gehen ab jetzt an die neue Adresse."],
    tabelle: [
      ["Bisher", alt],
      ["Neu", neu],
    ],
    hinweis: ["Warst du das nicht? Dann melde dich sofort beim Admin.", "gefahr"],
  });
}

export function mailZugangAngelegt(name: string, von: string, klasse: string | null, url: string, rolle?: string | null): MailInhalt {
  return mailBauen({
    betreff: "Dein Zugang zu Prepped",
    vorschau: "Leg dein Passwort fest und los geht's.",
    titel: "Dein Zugang zu Prepped",
    absaetze: [
      `Hallo!`,
      `${von} hat dir einen Account bei Prepped angelegt${klasse ? ` (Klasse ${klasse})` : ""}. Leg über den Knopf dein eigenes Passwort fest, dann kannst du dich anmelden.`,
      ersteSchritte(rolle),
    ],
    tabelle: [["Benutzername", name, true]],
    knopf: ["Passwort festlegen", url],
    nachsatz: "Der Link gilt 7 Tage. Danach über „Passwort vergessen“ einen neuen anfordern.",
  });
}

export function mailEinladung(von: string, rolle: string, klasse: string | null, tage: number, url: string): MailInhalt {
  return mailBauen({
    betreff: "Einladung zu Prepped",
    vorschau: `${von} lädt dich zu Prepped ein.`,
    titel: "Du bist eingeladen",
    absaetze: [
      "Hallo!",
      `${von} lädt dich zu Prepped ein, als ${rolle}${klasse ? ` in die Klasse ${klasse}` : ""}. Prepped ist eine Lernplattform mit Stoff, Übungen, Probetests, Abgaben und einem KI-Tutor${rolle === "Lehrkraft" ? "; als Lehrkraft verwaltest du Klassen, Stoff und Aufgabenblätter" : ""}.`,
    ],
    knopf: ["Einladung annehmen", url],
    nachsatz: `Der Link gilt ${tage} ${tage === 1 ? "Tag" : "Tage"}. Funktioniert der Knopf nicht, kopier diese Adresse in den Browser:`,
  });
}

export function mailTest(name: string, url: string): MailInhalt {
  return mailBauen({
    betreff: "Test-E-Mail von Prepped",
    titel: "Es funktioniert 🎉",
    absaetze: [`Hallo ${name},`, "wenn du das liest, ist der E-Mail-Versand von Prepped richtig eingerichtet."],
    knopf: ["Zu den Einstellungen", url],
  });
}

/* ---------------------------- Erinnerungen ---------------------------- */

const IN_TAGEN = (tage: number) => (tage === 1 ? "morgen" : `in ${tage} Tagen`);

export function mailPruefungBald(d: {
  name: string;
  art: string;
  titel: string;
  kurs: string;
  datumText: string;
  tage: number;
  themen: string[];
  notiz: string;
  url: string;
  abmeldenUrl: string;
}): MailInhalt {
  return mailBauen({
    betreff: `${d.titel} ${IN_TAGEN(d.tage)} (${d.kurs})`,
    vorschau: `${d.art} am ${d.datumText}${d.themen.length ? ` – Stoff: ${d.themen.slice(0, 3).join(", ")}` : ""}`,
    titel: `${d.titel} ist ${IN_TAGEN(d.tage)}`,
    absaetze: [
      `Hallo ${d.name},`,
      d.tage === 1
        ? "morgen ist es so weit. Schau dir den Stoff heute noch einmal an – die Lernkarten und Übungen sind ideal für die letzte Wiederholung."
        : `${d.tage === 3 ? "noch drei Tage" : "noch eine Woche"} bis zur Prüfung. Jetzt ist ein guter Zeitpunkt, mit dem Lernen anzufangen.`,
    ],
    tabelle: [
      ["Was", `${d.art}: ${d.titel}`],
      ["Kurs", d.kurs],
      ["Wann", d.datumText],
      ...(d.themen.length ? ([["Stoff", d.themen.join(", ")]] as [string, string][]) : []),
      ...(d.notiz ? ([["Hinweis", d.notiz]] as [string, string][]) : []),
    ],
    knopf: ["Stoff ansehen", d.url],
    nachsatz: `Keine Erinnerungen mehr? Abbestellen unter „Mein Konto“: ${d.abmeldenUrl}`,
  });
}

export function mailAbgabeBald(d: { name: string; titel: string; kurs: string; fristText: string; erledigt: number; noetig: number; url: string; abmeldenUrl: string }): MailInhalt {
  return mailBauen({
    betreff: `Abgabe „${d.titel}“ endet ${d.fristText}`,
    vorschau: `Du hast ${d.erledigt} von ${d.noetig} nötigen Beispielen abgehakt.`,
    titel: `„${d.titel}“ endet bald`,
    absaetze: [`Hallo ${d.name},`, `die Frist für „${d.titel}“ (${d.kurs}) endet ${d.fristText}. Bisher hast du ${d.erledigt} von ${d.noetig} nötigen Beispielen abgehakt.`],
    hinweis: ["Hak ab, was du schon gerechnet hast, und schreib Fragen zu Beispielen, die du nicht verstehst, gleich dazu.", "info"],
    knopf: ["Zum Aufgabenblatt", d.url],
    nachsatz: `Keine Erinnerungen mehr? Abbestellen unter „Mein Konto“: ${d.abmeldenUrl}`,
  });
}

export function mailLehrkraftPruefung(d: {
  name: string;
  art: string;
  titel: string;
  kurs: string;
  datumText: string;
  tage: number;
  themen: { titel: string; seiten: number }[];
  url: string;
  abmeldenUrl: string;
}): MailInhalt {
  const ohneSeiten = d.themen.filter((t) => t.seiten === 0);
  const problem = d.themen.length === 0 ? "Dieser Prüfung ist noch kein Stoff zugeordnet." : ohneSeiten.length ? `Zu ${ohneSeiten.map((t) => `„${t.titel}“`).join(", ")} gibt es noch keine freigegebenen Seiten.` : "";
  return mailBauen({
    betreff: `${problem ? "Stoff fehlt: " : ""}${d.titel} in ${d.tage} Tagen (${d.kurs})`,
    vorschau: problem || "Der Stoff ist bereit.",
    titel: `${d.titel} in ${d.tage} Tagen`,
    absaetze: [`Hallo ${d.name},`, `in ${d.tage} Tagen (${d.datumText}) ist „${d.titel}“ in ${d.kurs}. Deine Schüler bekommen 7, 3 und 1 Tag vorher eine Erinnerung mit dem Stoff.`],
    hinweis: problem
      ? [`${problem} Du kannst Material hochladen und die KI daraus Lernseiten bauen lassen.`, "gefahr"]
      : ["Der Stoff ist zugeordnet und hat Seiten – alles bereit.", "erfolg"],
    tabelle: d.themen.map((t) => [t.titel, t.seiten === 1 ? "1 Seite" : `${t.seiten} Seiten`] as [string, string]),
    knopf: [problem ? "Stoff ergänzen" : "Kurs ansehen", d.url],
    nachsatz: `Diese Erinnerungen abbestellen: ${d.abmeldenUrl}`,
  });
}
