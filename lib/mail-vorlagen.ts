/**
 * Gestaltung der automatischen E-Mails – Richtung „Checkliste“: heller Grund, Prepped-Schriftzug, weiße Karte mit
 * kleiner Überzeile, Titel und Bausteinen (Fortschritt, Checkliste, Lernplan, Übersicht, Hinweis, Knopf), unten
 * Abbestellen, Impressum und Datenschutz. Nur Tabellen und Inline-Stile (damit es in Outlook, Gmail und Apple Mail
 * gleich aussieht), keine Bilder und keine externen Schriften. Ein kleiner Stilblock macht die Mail am Handy randlos
 * (Knopf über die ganze Breite) und färbt sie im Dunkelmodus um. Zu jeder Mail gibt es eine reine Textfassung.
 */

export type MailInhalt = { betreff: string; html: string; text: string };

/**
 * Platzhalter für die Adresse der Seite (Impressum, Datenschutz). mailBauen ist synchron, die Adresse steht aber in
 * der Datenbank – lib/mail.ts setzt sie beim Einreihen bzw. Schicken mit seiteEinsetzen() ein.
 */
export const SEITE_PLATZHALTER = "https://prepped-seite.invalid";

export function seiteEinsetzen(m: MailInhalt, seite: string): MailInhalt {
  const basis = seite.replace(/\/+$/, "");
  return { betreff: m.betreff, html: m.html.split(SEITE_PLATZHALTER).join(basis), text: m.text.split(SEITE_PLATZHALTER).join(basis) };
}

const F = { grund: "#f2f2ec", karte: "#ffffff", tinte: "#111111", leise: "#55554f", linie: "#e4e4de", kasten: "#f6f6f1", limette: "#c6f432" };
const SCHRIFT_T = "'Inter Tight','Inter',system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const SCHRIFT = "'Inter',system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const FEST = "Menlo,Consolas,'Courier New',monospace";

/** Dunkelmodus: einmal geschrieben, für prefers-color-scheme und für Outlook ([data-ogsc]) verpackt */
const DUNKEL = [
  ".m-grund{background:#0e0f0c !important}",
  ".m-karte{background:#1a1b17 !important;border-color:#2c2d27 !important}",
  ".m-t{color:#f2f2ec !important}",
  ".m-l{color:#a8a8a0 !important}",
  ".m-ln{border-color:#2e2e2a !important}",
  ".m-kasten{background:#242421 !important}",
  ".m-btn{background:#c6f432 !important}",
  ".m-btn a{color:#111111 !important}",
  ".m-box{border-color:#f2f2ec !important}",
  ".m-ok{background:#c6f432 !important;border-color:#c6f432 !important}",
  ".m-bar0{background:#2e2e2a !important}",
  ".m-link{color:#c6f432 !important}",
];
const SCHMAL =
  "@media only screen and (max-width:620px){" +
  ".m-aussen{padding:0 !important}.m-wrap{width:100% !important;max-width:100% !important}" +
  ".m-karte{border-radius:0 !important;border-left:0 !important;border-right:0 !important}" +
  ".m-px{padding-left:20px !important;padding-right:20px !important}.m-logo{padding-left:20px !important;padding-top:20px !important}" +
  ".m-btnt{width:100% !important}.m-btn a{display:block !important;text-align:center !important}" +
  ".m-h1{font-size:28px !important;line-height:32px !important}" +
  ".m-fl{display:block !important;width:100% !important;padding:10px 0 0 !important;border:0 !important}.m-fr{display:block !important;width:100% !important;padding:2px 0 10px !important}" +
  ".m-fuss{padding-left:20px !important;padding-right:20px !important}}";
const verpacken = (praefix: string) =>
  DUNKEL.map((r) => {
    const [sel, rumpf] = r.split("{");
    return `${sel.split(",").map((x) => praefix + x.trim()).join(",")}{${rumpf}`;
  }).join("");
/** Stilblock der Mail. `.m-dunkel` (am <html>) erzwingt den Dunkelmodus – nur für die Vorschau im Admin. */
export const MAIL_CSS = `${SCHMAL}@media (prefers-color-scheme: dark){${DUNKEL.join("")}}${verpacken("[data-ogsc] ")}${verpacken(".m-dunkel ")}`;

const h = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const hz = (s: string) => h(s).replace(/\n/g, "<br>");
const stil = (groesse: number, farbe = F.tinte, mehr = "") => `font-family:${SCHRIFT};font-size:${groesse}px;line-height:${Math.round(groesse * 1.55)}px;color:${farbe};${mehr}`;
const TABELLE = `role="presentation" width="100%" cellpadding="0" cellspacing="0"`;
const UEBER = stil(12, F.leise, "text-transform:uppercase;letter-spacing:1px;font-weight:700;");

export type MailEintrag = { text: string; info?: string; erledigt?: boolean };

export type MailTeile = {
  betreff: string;
  /** Text in der Postfach-Vorschau */
  vorschau?: string;
  /** kleine Zeile über dem Titel, z. B. „Schularbeit · Chemie“ */
  ueberzeile?: string;
  titel: string;
  /** leiser Text unter dem Titel, z. B. Kurs und Datum */
  unterzeile?: string;
  absaetze?: string[];
  /** Balken: wert von von, darunter text */
  fortschritt?: { wert: number; von: number; text: string };
  /** Checkliste mit Kästchen; erledigt = mit Haken */
  liste?: { titel: string; eintraege: MailEintrag[]; fuss?: string };
  /** grauer Kasten mit Zeilen [wann, was] */
  plan?: { titel: string; zeilen: [string, string][]; fuss?: string };
  /** Übersicht [Name, Wert, Festbreitenschrift?] */
  fakten?: [string, string, boolean?][];
  /** frühere Schreibweise für fakten */
  tabelle?: [string, string, boolean?][];
  /** großer Code zum Abtippen (z. B. Anmelde-Code), darunter klein die Gültigkeit */
  code?: { wert: string; info?: string };
  /** hervorgehobener Absatz */
  hinweis?: [string, "erfolg" | "gefahr" | "info"];
  knopf?: [string, string] | { text: string; url: string };
  /** kleiner Text unter dem Knopf, darunter der Link zum Kopieren */
  nachsatz?: string;
  /** Link zum Abbestellen (Fußzeile) – nur bei Mails, die man abbestellen kann */
  abmelden?: string;
  /** Beschriftung des Abbestell-Links, Standard „Erinnerungen abbestellen“ */
  abmeldenText?: string;
  /** Warum diese Mail kommt (Fußzeile), z. B. „Du bekommst diese Erinnerung, weil du im Kurs Chemie 6B bist.“ */
  grund?: string;
  /** Adresse der Seite; ohne Angabe setzt lib/mail.ts sie ein */
  seite?: string;
};

export function mailBauen(t: MailTeile): MailInhalt {
  const seite = (t.seite ?? SEITE_PLATZHALTER).replace(/\/+$/, "");
  const knopf = Array.isArray(t.knopf) ? { text: t.knopf[0], url: t.knopf[1] } : t.knopf;
  const fakten = [...(t.fakten ?? []), ...(t.tabelle ?? [])];
  const randFarbe = { erfolg: "#1e7a3c", gefahr: "#c8341b", info: F.limette };
  let inhalt = "";

  for (const a of t.absaetze ?? []) inhalt += `<p class="m-t" style="margin:0 0 16px;${stil(16)}">${hz(a)}</p>`;

  if (t.fortschritt && t.fortschritt.von > 0) {
    const p = Math.max(0, Math.min(100, Math.round((t.fortschritt.wert / t.fortschritt.von) * 100)));
    const zelle = (breite: number, voll: boolean, radius: string) =>
      `<td width="${breite}%" class="${voll ? "m-ok" : "m-bar0"}" style="height:10px;background:${voll ? F.tinte : F.linie};border-radius:${radius};font-size:0;line-height:0;">&nbsp;</td>`;
    const zellen = p <= 0 ? zelle(100, false, "5px") : p >= 100 ? zelle(100, true, "5px") : zelle(p, true, "5px 0 0 5px") + zelle(100 - p, false, "0 5px 5px 0");
    inhalt +=
      `<table ${TABELLE} style="margin:6px 0 6px;border-collapse:separate;"><tr>${zellen}</tr></table>` +
      `<p class="m-l" style="margin:0 0 20px;${stil(14, F.leise, "font-weight:600;")}">${h(t.fortschritt.text)}</p>`;
  }

  if (t.code) {
    inhalt +=
      `<table ${TABELLE} style="margin:4px 0 ${t.code.info ? 8 : 20}px;"><tr>` +
      `<td class="m-kasten" align="center" style="background:${F.kasten};border-left:6px solid ${F.limette};border-radius:12px;padding:18px 12px;">` +
      `<span class="m-t" style="font-family:${FEST};font-size:38px;line-height:44px;font-weight:700;letter-spacing:10px;color:${F.tinte};">${h(t.code.wert)}</span>` +
      `</td></tr></table>` +
      (t.code.info ? `<p class="m-l" style="margin:0 0 20px;${stil(14, F.leise)}">${h(t.code.info)}</p>` : "");
  }

  if (t.liste?.eintraege.length) {
    inhalt += `<p class="m-l" style="margin:4px 0 8px;${UEBER}">${h(t.liste.titel)}</p><table ${TABELLE} style="margin:0 0 ${t.liste.fuss ? 8 : 20}px;border-collapse:collapse;">`;
    for (const e of t.liste.eintraege) {
      const kaestchen = e.erledigt
        ? `<span class="m-ok" style="display:inline-block;width:20px;height:20px;line-height:20px;text-align:center;border:2px solid ${F.tinte};background:${F.limette};border-radius:6px;font-family:${SCHRIFT};font-size:13px;font-weight:800;color:#111111;">&#10003;</span>`
        : `<span class="m-box" style="display:inline-block;width:20px;height:20px;border:2px solid ${F.tinte};border-radius:6px;font-size:0;line-height:0;">&nbsp;</span>`;
      inhalt +=
        `<tr><td class="m-ln" valign="top" width="34" style="padding:12px 0;border-top:1px solid ${F.linie};">${kaestchen}</td>` +
        `<td class="m-ln" style="padding:12px 0;border-top:1px solid ${F.linie};">` +
        `<span class="m-t" style="${stil(16, F.tinte, `font-weight:600;${e.erledigt ? "text-decoration:line-through;" : ""}`)}">${h(e.text)}</span>` +
        (e.info ? `<br><span class="m-l" style="${stil(14, F.leise)}">${h(e.info)}</span>` : "") +
        `</td></tr>`;
    }
    inhalt += "</table>";
    if (t.liste.fuss) inhalt += `<p class="m-l" style="margin:0 0 20px;${stil(14, F.leise)}">${hz(t.liste.fuss)}</p>`;
  }

  if (t.plan?.zeilen.length) {
    inhalt +=
      `<table ${TABELLE} style="margin:0 0 20px;"><tr><td class="m-kasten" style="background:${F.kasten};border-radius:12px;padding:16px 18px;">` +
      `<p class="m-t" style="margin:0 0 6px;${stil(15, F.tinte, "font-weight:700;")}">${h(t.plan.titel)}</p>` +
      `<table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">`;
    for (const [wann, was] of t.plan.zeilen) {
      inhalt +=
        `<tr><td class="m-t" valign="top" style="padding:2px 14px 2px 0;white-space:nowrap;${stil(15, F.tinte, "font-weight:700;")}">${h(wann)}</td>` +
        `<td class="m-t" valign="top" style="padding:2px 0;${stil(15)}">${h(was)}</td></tr>`;
    }
    inhalt += "</table>";
    if (t.plan.fuss) inhalt += `<p class="m-l" style="margin:8px 0 0;${stil(13, F.leise)}">${hz(t.plan.fuss)}</p>`;
    inhalt += "</td></tr></table>";
  }

  if (fakten.length) {
    inhalt += `<table ${TABELLE} style="margin:0 0 20px;border-collapse:collapse;">`;
    for (const [name, wert, fest] of fakten) {
      const w = fest ? `font-family:${FEST};font-size:16px;line-height:24px;color:${F.tinte};letter-spacing:1px;font-weight:600;` : stil(15);
      inhalt +=
        `<tr><td class="m-l m-ln m-fl" width="40%" valign="top" style="padding:10px 12px 10px 0;border-bottom:1px solid ${F.linie};${stil(14, F.leise)}">${h(name)}</td>` +
        `<td class="m-t m-ln m-fr" style="padding:10px 0;border-bottom:1px solid ${F.linie};${w}">${hz(wert)}</td></tr>`;
    }
    inhalt += "</table>";
  }

  if (t.hinweis) {
    const [text, art] = t.hinweis;
    inhalt +=
      `<table ${TABELLE} style="margin:0 0 22px;"><tr>` +
      `<td class="m-kasten m-t" style="background:${F.kasten};border-left:4px solid ${randFarbe[art]};border-radius:0 8px 8px 0;padding:12px 16px;${stil(15)}">${hz(text)}</td></tr></table>`;
  }

  if (knopf?.url) {
    inhalt +=
      `<table role="presentation" class="m-btnt" cellpadding="0" cellspacing="0" style="margin:6px 0 12px;"><tr>` +
      `<td class="m-btn" align="center" bgcolor="${F.tinte}" style="background:${F.tinte};border-radius:12px;">` +
      `<a href="${h(knopf.url)}" style="display:inline-block;padding:16px 28px;font-family:${SCHRIFT_T};font-size:17px;line-height:22px;font-weight:800;color:${F.limette};text-decoration:none;border-radius:12px;">${h(knopf.text)}</a>` +
      `</td></tr></table>` +
      `<p class="m-l" style="margin:0 0 4px;${stil(13, F.leise)}">${h(t.nachsatz ?? "Funktioniert der Knopf nicht? Diese Adresse in den Browser kopieren:")}<br>` +
      `<a class="m-link" href="${h(knopf.url)}" style="color:${F.tinte};text-decoration:underline;word-break:break-all;">${h(knopf.url)}</a></p>`;
  } else if (t.nachsatz) {
    inhalt += `<p class="m-l" style="margin:0 0 4px;${stil(13, F.leise)}">${hz(t.nachsatz)}</p>`;
  }

  const fussLink = (url: string, text: string) => `<a class="m-l" href="${h(url)}" style="color:${F.leise};text-decoration:underline;">${h(text)}</a>`;
  const abmeldenText = t.abmeldenText ?? "Erinnerungen abbestellen";
  const fuss =
    (t.abmelden
      ? `${t.grund ? `${h(t.grund)} ` : ""}${fussLink(t.abmelden, abmeldenText)} · `
      : `${t.grund ? `${h(t.grund)} ` : "Automatische Nachricht von Prepped. Du kannst auf diese Mail antworten. "}`) +
    `${fussLink(`${seite}/impressum`, "Impressum")} · ${fussLink(`${seite}/datenschutz`, "Datenschutz")}<br><b>Prepped.</b> Be prepared.`;

  // Logo (Etappe 6, lib/logo.ts) in HTML nachgebaut – SVG und Bilder zeigen viele Mail-Programme nicht oder erst nach Klick:
  // Limetten-Kästchen mit Haken und hartem Schatten, daneben „prepped“ in Extrabold
  const logo =
    `<span style="display:inline-block;width:24px;height:24px;line-height:22px;text-align:center;background:${F.limette};border:2px solid #111111;border-radius:7px;box-shadow:2px 2px 0 #111111;font-family:${SCHRIFT};font-size:15px;font-weight:900;color:#111111;vertical-align:middle;">&#10003;</span>` +
    `<span class="m-t" style="font-family:${SCHRIFT_T};font-size:22px;font-weight:800;letter-spacing:-1px;color:${F.tinte};vertical-align:middle;padding-left:10px;">prepped</span>`;

  const html =
    `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">` +
    `<title>${h(t.betreff)}</title><style>${MAIL_CSS}</style></head>` +
    `<body class="m-grund" style="margin:0;padding:0;background:${F.grund};-webkit-text-size-adjust:100%;">` +
    `<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${h(t.vorschau ?? "")}</div>` +
    `<table ${TABELLE} class="m-grund" style="background:${F.grund};"><tr><td class="m-aussen" align="center" style="padding:36px 16px;">` +
    `<table role="presentation" class="m-wrap" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;">` +
    `<tr><td class="m-logo" style="padding:0 4px 16px;">${logo}</td></tr>` +
    `<tr><td class="m-karte m-px" style="background:${F.karte};border:1px solid ${F.linie};border-radius:18px;padding:30px 32px 24px;">` +
    (t.ueberzeile ? `<p class="m-l" style="margin:0 0 6px;${UEBER}">${h(t.ueberzeile)}</p>` : "") +
    `<h1 class="m-t m-h1" style="margin:0 0 ${t.unterzeile ? 6 : 18}px;font-family:${SCHRIFT_T};font-size:26px;line-height:31px;font-weight:800;letter-spacing:-0.6px;color:${F.tinte};">${h(t.titel)}</h1>` +
    (t.unterzeile ? `<p class="m-l" style="margin:0 0 20px;${stil(15, F.leise)}">${h(t.unterzeile)}</p>` : "") +
    inhalt +
    `</td></tr>` +
    `<tr><td class="m-l m-fuss" style="padding:18px 8px 28px;${stil(12, F.leise, "line-height:19px;")}">${fuss}</td></tr>` +
    `</table></td></tr></table></body></html>`;

  // reine Textfassung
  let text = t.ueberzeile ? `${t.ueberzeile}\n` : "";
  text += `${t.titel}\n${"=".repeat(Math.min(60, t.titel.length))}\n`;
  if (t.unterzeile) text += `${t.unterzeile}\n`;
  text += "\n";
  for (const a of t.absaetze ?? []) text += `${a}\n\n`;
  if (t.code) text += `    ${t.code.wert}\n${t.code.info ? `${t.code.info}\n` : ""}\n`;
  if (t.fortschritt && t.fortschritt.von > 0) text += `Stand: ${t.fortschritt.text}\n\n`;
  if (t.liste?.eintraege.length) {
    text += `${t.liste.titel}:\n`;
    for (const e of t.liste.eintraege) text += `[${e.erledigt ? "x" : " "}] ${e.text}${e.info ? ` – ${e.info}` : ""}\n`;
    text += t.liste.fuss ? `${t.liste.fuss}\n\n` : "\n";
  }
  if (t.plan?.zeilen.length) {
    text += `${t.plan.titel}:\n`;
    for (const [wann, was] of t.plan.zeilen) text += `  ${wann}: ${was}\n`;
    text += t.plan.fuss ? `${t.plan.fuss}\n\n` : "\n";
  }
  for (const [name, wert] of fakten) text += `${name}: ${wert}\n`;
  if (fakten.length) text += "\n";
  if (t.hinweis) text += `» ${t.hinweis[0]}\n\n`;
  if (knopf?.url) text += `${knopf.text}: ${knopf.url}\n${t.nachsatz ? `${t.nachsatz}\n` : ""}\n`;
  else if (t.nachsatz) text += `${t.nachsatz}\n\n`;
  text += "--\n";
  if (t.grund) text += `${t.grund}\n`;
  if (t.abmelden) text += `${abmeldenText}: ${t.abmelden}\n`;
  else if (!t.grund) text += "Automatische Nachricht von Prepped.\n";
  text += `Impressum: ${seite}/impressum · Datenschutz: ${seite}/datenschutz\nPrepped. Be prepared.\n`;
  return { betreff: t.betreff, html, text };
}

/* ---------------------------- die einzelnen Mails ---------------------------- */

export const ROLLE_TEXT: Record<string, string> = { admin: "Admin", lehrkraft: "Lehrkraft", mitglied: "Schüler:in" };

/** Die drei wichtigsten Dinge zum Start – je nach Rolle (Willkommens- und Zugangs-Mail) */
export function ersteSchrittListe(rolle: string | null | undefined): MailEintrag[] {
  return rolle === "lehrkraft" || rolle === "admin"
    ? [
        { text: "Unter „Meine Kurse“ deinen Kurs anlegen", info: "und die Schüler:innen per Link oder Code einladen" },
        { text: "Unter „Stoff & Material“ eine Lernseite bauen", info: "die KI macht sie dir aus PDF, Fotos oder Word" },
        { text: "Ein Aufgabenblatt anlegen", info: "auf Wunsch gleich als Teams-Aufgabe" },
      ]
    : [
        { text: "Unter „Fächer“ dein erstes Thema öffnen", info: "Lernseiten, Lernkarten und Übungen" },
        { text: "Den Tutor fragen, wenn dir etwas unklar ist", info: "direkt auf der Startseite" },
        { text: "Unter „Abgaben“ abhaken, was du gerechnet hast", info: "und unter „Prüfungen“ den Lernplan ansehen" },
      ];
}

/** Die ersten Schritte als Text (z. B. für Hilfe-Texte) */
export function ersteSchritte(rolle: string | null | undefined): string {
  const schritte = ersteSchrittListe(rolle).map((s, i) => `${i + 1}. ${s.text}${s.info ? ` – ${s.info}` : ""}.`);
  return `So startest du:\n${schritte.join("\n")}\n\n${TOUR_TEXT}`;
}
const TOUR_TEXT = "Beim ersten Login zeigt dir eine kurze Tour, wo alles ist. Antworten auf Fragen findest du jederzeit unter „Hilfe“.";

/**
 * Willkommen nach dem Registrieren. Mit `bestaetigen` steht oben der 6-stellige Code zum Bestätigen der E-Mail
 * (Seite /registrieren/bestaetigen); der Link (bestaetigenUrl) bleibt als zweiter Weg.
 */
export function mailWillkommen(name: string, url: string, bestaetigenUrl?: string, rolle?: string | null, bestaetigen?: { code: string; minuten: number }): MailInhalt {
  const lehrkraft = rolle === "lehrkraft" || rolle === "admin";
  return mailBauen({
    betreff: "Willkommen bei Prepped",
    vorschau: bestaetigen ? `Dein Bestätigungs-Code: ${bestaetigen.code}` : "Dein Account ist bereit – so startest du in 3 Schritten.",
    ueberzeile: "Willkommen",
    titel: `Willkommen, ${name}!`,
    absaetze: [
      lehrkraft
        ? "Dein Account bei Prepped ist angelegt. Hier verwaltest du Kurse, baust Lernstoff (auch mit KI), stellst Aufgabenblätter und siehst, wo deine Klasse Fragen hat."
        : "Dein Account bei Prepped ist angelegt. Hier findest du Stoff, Lernkarten, Übungen und Probetests für deine nächsten Prüfungen, dazu einen KI-Tutor und deine Abgaben.",
      ...(bestaetigen ? ["Bestätige zuerst deine E-Mail-Adresse. Gib dafür diesen Code bei Prepped ein:"] : []),
    ],
    code: bestaetigen ? { wert: bestaetigen.code, info: `Er gilt ${bestaetigen.minuten} Minuten und nur einmal. Oder bestätige mit dem Knopf unten.` } : undefined,
    liste: {
      titel: "So startest du",
      eintraege: [
        ...(bestaetigenUrl ? [{ text: "E-Mail-Adresse bestätigen", info: "nur dann kannst du ein vergessenes Passwort selbst zurücksetzen" }] : []),
        ...ersteSchrittListe(rolle),
      ],
      fuss: TOUR_TEXT,
    },
    fakten: [["Benutzername", name, true]],
    knopf: bestaetigenUrl ? ["E-Mail bestätigen", bestaetigenUrl] : ["Zu Prepped", url],
    nachsatz: bestaetigenUrl ? "Der Link gilt 24 Stunden. Funktioniert der Knopf nicht, kopier diese Adresse in den Browser:" : undefined,
  });
}

/** 6-stelliger Code per Mail: zum Anmelden (statt Passwort) oder um die E-Mail-Adresse zu bestätigen */
export function mailAnmeldeCode(name: string, code: string, art: "anmelden" | "bestaetigen", minuten: number): MailInhalt {
  const anmelden = art === "anmelden";
  return mailBauen({
    betreff: `${code} ist dein ${anmelden ? "Anmelde-Code" : "Bestätigungs-Code"}`,
    vorschau: `Gib den Code bei Prepped ein. Er gilt ${minuten} Minuten.`,
    ueberzeile: anmelden ? "Anmelden" : "E-Mail bestätigen",
    titel: anmelden ? "Dein Anmelde-Code" : "Dein Bestätigungs-Code",
    absaetze: [`Hallo ${name}, gib diesen Code bei Prepped ein:`],
    code: { wert: code, info: `Er gilt ${minuten} Minuten und nur einmal.` },
    hinweis: [
      anmelden
        ? "Du wolltest dich nicht anmelden? Dann ignoriere diese Mail einfach, ohne den Code kommt niemand in deinen Account. Gib den Code nie an andere weiter, auch nicht an Lehrkräfte."
        : "Du hast dich nicht bei Prepped registriert? Dann ignoriere diese Mail einfach.",
      "info",
    ],
  });
}

export function mailEmailBestaetigen(name: string, url: string): MailInhalt {
  return mailBauen({
    betreff: "Bitte bestätige deine E-Mail-Adresse",
    vorschau: "Ein Klick, dann ist deine Adresse bestätigt.",
    ueberzeile: "Ein Klick",
    titel: "Bestätige deine E-Mail-Adresse",
    absaetze: [`Hallo ${name},`, "bitte bestätige, dass diese E-Mail-Adresse zu deinem Prepped-Account gehört. Danach kannst du ein vergessenes Passwort jederzeit selbst zurücksetzen."],
    knopf: ["E-Mail bestätigen", url],
    nachsatz: "Der Link gilt 24 Stunden. Warst du das nicht? Dann kannst du diese Mail ignorieren.",
  });
}

export function mailPasswortVergessen(name: string, url: string): MailInhalt {
  return mailBauen({
    betreff: "Neues Passwort für Prepped",
    vorschau: "Hier legst du ein neues Passwort fest – der Link gilt 1 Stunde.",
    ueberzeile: "Passwort",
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
    ueberzeile: "Sicherheit",
    titel: "Passwort geändert",
    absaetze: [`Hallo ${name},`, "das Passwort deines Prepped-Accounts wurde gerade geändert."],
    hinweis: ["Warst du das nicht? Setz sofort über „Passwort vergessen“ ein neues und sag dem Admin Bescheid.", "gefahr"],
    knopf: ["Passwort vergessen?", url],
  });
}

export function mailEmailGeaendert(name: string, alt: string, neu: string): MailInhalt {
  return mailBauen({
    betreff: "Deine E-Mail-Adresse wurde geändert",
    vorschau: "Mails gehen ab jetzt an die neue Adresse.",
    ueberzeile: "Sicherheit",
    titel: "E-Mail-Adresse geändert",
    absaetze: [`Hallo ${name},`, "die E-Mail-Adresse deines Prepped-Accounts wurde geändert. Mails gehen ab jetzt an die neue Adresse."],
    fakten: [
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
    ueberzeile: "Zugang",
    titel: "Dein Zugang zu Prepped",
    absaetze: [
      `Hallo!`,
      `${von} hat dir einen Account bei Prepped angelegt${klasse ? ` (Klasse ${klasse})` : ""}. Leg über den Knopf dein eigenes Passwort fest, dann kannst du dich anmelden.`,
    ],
    fakten: [["Benutzername", name, true], ...(klasse ? ([["Klasse", klasse]] as [string, string][]) : []), ["Angelegt von", von]],
    liste: { titel: "So startest du", eintraege: [{ text: "Passwort festlegen", info: "über den Knopf unten" }, ...ersteSchrittListe(rolle)], fuss: TOUR_TEXT },
    knopf: ["Passwort festlegen", url],
    nachsatz: "Der Link gilt 7 Tage. Danach über „Passwort vergessen“ einen neuen anfordern.",
  });
}

export function mailEinladung(von: string, rolle: string, klasse: string | null, tage: number, url: string, code?: string): MailInhalt {
  return mailBauen({
    betreff: klasse ? `Einladung in die Klasse ${klasse}` : "Einladung zu Prepped",
    vorschau: `${von} lädt dich zu Prepped ein${klasse ? ` – in die Klasse ${klasse}` : ""}.`,
    ueberzeile: "Einladung",
    titel: klasse ? `Du bist in die ${klasse} eingeladen` : "Du bist eingeladen",
    absaetze: [
      "Hallo!",
      `${von} lädt dich zu Prepped ein, als ${rolle}${klasse ? ` in die Klasse ${klasse}` : ""}. Prepped ist eine Lernplattform mit Stoff, Übungen, Probetests, Abgaben und einem KI-Tutor${rolle === "Lehrkraft" ? "; als Lehrkraft verwaltest du Klassen, Stoff und Aufgabenblätter" : ""}.`,
    ],
    fakten: [
      ...(klasse ? ([["Klasse", klasse]] as [string, string][]) : []),
      ["Als", rolle],
      ["Eingeladen von", von],
      ...(code ? ([["Code", code, true]] as [string, string, boolean][]) : []),
    ],
    knopf: ["Einladung annehmen", url],
    nachsatz: `Der Link gilt ${tage} ${tage === 1 ? "Tag" : "Tage"}.${code ? " Du kannst dich auch mit dem Code registrieren." : ""} Funktioniert der Knopf nicht, kopier diese Adresse in den Browser:`,
  });
}

export function mailTest(name: string, url: string): MailInhalt {
  return mailBauen({
    betreff: "Test-E-Mail von Prepped",
    vorschau: "Der E-Mail-Versand ist richtig eingerichtet.",
    ueberzeile: "Test",
    titel: "Es funktioniert 🎉",
    absaetze: [`Hallo ${name},`, "wenn du das liest, ist der E-Mail-Versand von Prepped richtig eingerichtet."],
    knopf: ["Zu den Einstellungen", url],
  });
}

/**
 * Etappe 4: Bitte an die Eltern (Kind unter 14), der KI-Nutzung zuzustimmen (lib/eltern.ts). Der Knopf führt zur
 * Seite /eltern/bestaetigen – zugestimmt wird erst dort mit einem Knopf, nicht schon beim Öffnen des Links.
 */
export function mailElternZustimmung(d: { kind: string; benutzername: string; anbieter: string; sprache?: boolean; url: string; tage: number }): MailInhalt {
  return mailBauen({
    betreff: `Ihre Zustimmung für ${d.kind} bei Prepped`,
    vorschau: `${d.kind} möchte die KI-Funktionen von Prepped nutzen. Dafür brauchen wir Ihre Zustimmung.`,
    ueberzeile: "Eltern-Zustimmung",
    titel: "Darf Ihr Kind die KI-Funktionen nutzen?",
    absaetze: [
      "Guten Tag!",
      `${d.kind} lernt mit Prepped, einer Lernplattform für die Schule: mit Lernseiten, Lernkarten, Übungen und einem KI-Tutor, der bei Fragen zum Stoff hilft. ${d.kind} hat angegeben, noch nicht 14 Jahre alt zu sein. Nach dem Datenschutzrecht (DSGVO) brauchen wir deshalb Ihre Zustimmung, bevor ${d.kind} die KI-Funktionen nutzt.`,
      `Was an die KI geht: Fragen an den Tutor, der Gesprächsverlauf, mitgeschickte Fotos, Antworten bei KI-Übungen und hochgeladene Unterlagen – jeweils mit dem passenden Lernstoff. Der Name Ihres Kindes wird nicht mitgeschickt. Die KI betreibt ${d.anbieter}.${d.anbieter.includes("USA") ? " Die Daten werden in den USA verarbeitet (abgesichert mit EU-Standardvertragsklauseln); laut Anbieter werden sie nicht zum Trainieren verwendet und nach spätestens 30 Tagen gelöscht." : ""}${d.sprache ? " Sprachaufnahmen (wenn Ihr Kind mit dem Tutor spricht) gehen zum Abschreiben an ElevenLabs Inc. (USA) und werden nicht gespeichert." : ""}`,
    ],
    fakten: [
      ["Benutzername", d.benutzername, true],
      ["Ohne Zustimmung", "alles außer KI (Lernseiten, Lernkarten, Gruppen)"],
    ],
    hinweis: ["Sie können die Zustimmung jederzeit zurücknehmen: Ihr Kind kann das unter „Mein Konto“, oder Sie schreiben uns (Kontakt im Impressum).", "info"],
    knopf: ["Ansehen und zustimmen", d.url],
    nachsatz: `Der Link gilt ${d.tage} Tage. Erst auf der Seite entscheiden Sie mit einem Klick. Wissen Sie nichts davon? Dann ignorieren Sie diese Mail einfach. Funktioniert der Knopf nicht, kopieren Sie diese Adresse in den Browser:`,
    grund: "Sie bekommen diese Mail, weil Ihr Kind Ihre Adresse bei Prepped als Eltern-Adresse eingetragen hat.",
  });
}

/* ---------------------------- Erinnerungen ---------------------------- */

const IN_TAGEN = (tage: number) => (tage === 1 ? "morgen" : `in ${tage} Tagen`);

/** „die Schularbeit“ / „zur Schularbeit“ – für den Titel der Erinnerung */
function artForm(art: string): [string, string] {
  const formen: Record<string, [string, string]> = {
    Schularbeit: ["die Schularbeit", "zur Schularbeit"],
    Test: ["der Test", "zum Test"],
    Stundenwiederholung: ["die Stundenwiederholung", "zur Stundenwiederholung"],
    "Mündliche Prüfung": ["die mündliche Prüfung", "zur mündlichen Prüfung"],
    Sonstiges: ["der Termin", "zum Termin"],
  };
  return formen[art] ?? ["die Prüfung", "zur Prüfung"];
}

export type PruefungThema = { titel: string; info?: string; erledigt?: boolean };

export function mailPruefungBald(d: {
  name: string;
  art: string;
  titel: string;
  kurs: string;
  datumText: string;
  tage: number;
  themen: PruefungThema[];
  /** wie viele Themen schon geöffnet wurden – nur wenn das bekannt ist */
  geoeffnet?: number;
  /** Lernplan wie auf der Prüfungsseite – nur wenn es dort einen gibt */
  plan?: [string, string][];
  notiz: string;
  url: string;
  abmeldenUrl: string;
}): MailInhalt {
  const n = d.themen.length;
  return mailBauen({
    betreff: `${d.titel} ${IN_TAGEN(d.tage)} (${d.kurs})`,
    vorschau: `${d.art} am ${d.datumText}${n ? ` – Stoff: ${d.themen.slice(0, 3).map((t) => t.titel).join(", ")}` : ""}`,
    ueberzeile: `${d.art} · ${d.kurs}`,
    titel: d.tage === 1 ? `Morgen ist ${artForm(d.art)[0]}` : `Noch ${d.tage} Tage bis ${artForm(d.art)[1]}`,
    unterzeile: `${d.titel} · ${d.datumText}`,
    absaetze: [
      `Hallo ${d.name},`,
      d.tage === 1
        ? "morgen ist es so weit. Schau dir den Stoff heute noch einmal an – die Lernkarten und Übungen sind ideal für die letzte Wiederholung."
        : `${d.tage === 3 ? "noch drei Tage" : d.tage === 7 ? "noch eine Woche" : `noch ${d.tage} Tage`} bis zur Prüfung. Jetzt ist ein guter Zeitpunkt, mit dem Lernen anzufangen.${n ? " Das kommt dran:" : ""}`,
    ],
    fortschritt: d.geoeffnet !== undefined && n ? { wert: d.geoeffnet, von: n, text: `${d.geoeffnet} von ${n} ${n === 1 ? "Thema" : "Themen"} schon geöffnet` } : undefined,
    liste: n ? { titel: "Stoff", eintraege: d.themen.map((t) => ({ text: t.titel, info: t.info, erledigt: t.erledigt })) } : undefined,
    plan: d.plan?.length ? { titel: "Dein Lernplan", zeilen: d.plan, fuss: "Abhaken kannst du in der Checkliste auf der Prüfungsseite." } : undefined,
    hinweis: d.notiz ? [d.notiz, "info"] : undefined,
    knopf: [d.plan?.length ? "Zum Lernplan" : "Stoff ansehen", d.url],
    abmelden: d.abmeldenUrl,
    grund: `Du bekommst diese Erinnerung, weil du im Kurs ${d.kurs} bist.`,
  });
}

export type OffenesBeispiel = { text: string; info?: string };

export function mailAbgabeBald(d: {
  name: string;
  titel: string;
  kurs: string;
  fristText: string;
  erledigt: number;
  noetig: number;
  /** alle Beispiele des Blatts (ohne Bonus) */
  gesamt?: number;
  /** noch nicht abgehakte Beispiele */
  offen?: OffenesBeispiel[];
  url: string;
  abmeldenUrl: string;
}): MailInhalt {
  const fehlt = Math.max(0, d.noetig - d.erledigt);
  const offen = d.offen ?? [];
  const zeigen = offen.slice(0, 8);
  return mailBauen({
    betreff: `Abgabe „${d.titel}“ endet ${d.fristText}`,
    vorschau: `Du hast ${d.erledigt} von ${d.noetig} nötigen Beispielen abgehakt${fehlt ? ` – noch ${fehlt}` : ""}.`,
    ueberzeile: d.kurs ? `Abgabe · ${d.kurs}` : "Abgabe",
    titel: `„${d.titel}“ endet bald`,
    unterzeile: `Frist: ${d.fristText}`,
    absaetze: [
      `Hallo ${d.name},`,
      `die Frist für „${d.titel}“${d.kurs ? ` (${d.kurs})` : ""} endet ${d.fristText}. Bisher hast du ${d.erledigt} von ${d.noetig} nötigen Beispielen abgehakt${fehlt ? ` – es fehlen noch ${fehlt}` : ""}.`,
    ],
    fortschritt: {
      wert: d.erledigt,
      von: d.noetig,
      text: `${d.erledigt} von ${d.noetig} nötigen Beispielen erledigt${d.gesamt && d.gesamt !== d.noetig ? ` (${d.gesamt} insgesamt)` : ""}`,
    },
    liste: zeigen.length
      ? { titel: "Noch offen", eintraege: zeigen, fuss: offen.length > zeigen.length ? `… und ${offen.length - zeigen.length} weitere` : undefined }
      : undefined,
    hinweis: ["Hak ab, was du schon gerechnet hast, und schreib Fragen zu Beispielen, die du nicht verstehst, gleich dazu.", "info"],
    knopf: ["Zum Aufgabenblatt", d.url],
    abmelden: d.abmeldenUrl,
    grund: d.kurs ? `Du bekommst diese Erinnerung, weil du im Kurs ${d.kurs} bist.` : "Du bekommst diese Erinnerung, weil das Aufgabenblatt für dich gilt.",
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
  const bereit = d.themen.length - ohneSeiten.length;
  return mailBauen({
    betreff: `${problem ? "Stoff fehlt: " : ""}${d.titel} in ${d.tage} Tagen (${d.kurs})`,
    vorschau: problem || "Der Stoff ist bereit.",
    ueberzeile: `${d.art} · ${d.kurs}`,
    titel: `${d.titel} in ${d.tage}\u00a0Tagen`,
    unterzeile: d.datumText,
    absaetze: [`Hallo ${d.name},`, `in ${d.tage} Tagen (${d.datumText}) ist „${d.titel}“ in ${d.kurs}. Deine Schüler bekommen 7, 3 und 1 Tag vorher eine Erinnerung mit dem Stoff.`],
    fortschritt: d.themen.length ? { wert: bereit, von: d.themen.length, text: `${bereit} von ${d.themen.length} ${d.themen.length === 1 ? "Thema" : "Themen"} ${bereit === 1 ? "hat" : "haben"} freigegebene Seiten` } : undefined,
    liste: d.themen.length
      ? {
          titel: "Stoff",
          eintraege: d.themen.map((t) => ({ text: t.titel, info: t.seiten === 0 ? "noch keine freigegebenen Seiten" : t.seiten === 1 ? "1 Seite" : `${t.seiten} Seiten`, erledigt: t.seiten > 0 })),
        }
      : undefined,
    hinweis: problem
      ? [`${problem} Du kannst Material hochladen und die KI daraus Lernseiten bauen lassen.`, "gefahr"]
      : ["Der Stoff ist zugeordnet und hat Seiten – alles bereit.", "erfolg"],
    knopf: [problem ? "Stoff ergänzen" : "Kurs ansehen", d.url],
    abmelden: d.abmeldenUrl,
    grund: `Du bekommst diese Erinnerung, weil du ${d.kurs} unterrichtest.`,
  });
}

/** Etappe 3: Vorankündigung „Die Startphase endet“ (einmal pro Person, lib/plaene-mail.ts) */
export function mailStartphaseEndet(d: {
  name: string;
  /** letzter Tag der Startphase, z. B. „31.8.2027“ */
  bisText: string;
  tage: number;
  /** Gründer-Vorteil: Plus noch bis … (null = kein Gründer-Vorteil) */
  gruenderBisText: string | null;
  /** Plus-Funktionen (Name) */
  funktionen: string[];
  url: string;
  abmeldenUrl: string;
}): MailInhalt {
  return mailBauen({
    betreff: `Die Startphase von Prepped endet am ${d.bisText}`,
    vorschau: d.gruenderBisText ? `Als Gründer:in hast du Plus noch bis ${d.gruenderBisText}.` : "Danach brauchst du für Plus-Funktionen einen Code.",
    ueberzeile: "Dein Plan",
    titel: `Die Startphase endet in ${d.tage} ${d.tage === 1 ? "Tag" : "Tagen"}`,
    unterzeile: `Letzter Tag: ${d.bisText}`,
    absaetze: [
      `Hallo ${d.name},`,
      `in der Startphase ist bei Prepped alles frei, auch die Plus-Funktionen. Die Startphase endet am ${d.bisText} – danach brauchst du für Plus-Funktionen einen Code. Den Stoff, die Lernseiten und Lernkarten gibt es weiter gratis.`,
    ],
    liste: d.funktionen.length ? { titel: "Das kann Plus", eintraege: d.funktionen.map((text) => ({ text })) } : undefined,
    hinweis: d.gruenderBisText
      ? [`Gründer-Vorteil: Weil du von Anfang an dabei bist, hast du Plus nach der Startphase noch bis ${d.gruenderBisText} – ohne Code.`, "erfolg"]
      : ["Einen Code bekommst du zum Beispiel von deiner Schule. Du löst ihn unter Mein Konto → Plan ein.", "info"],
    knopf: ["Zu meinem Plan", d.url],
    abmelden: d.abmeldenUrl,
    abmeldenText: "Hinweise zum Plan abbestellen",
    grund: "Du bekommst diese Mail einmal, weil du Prepped in der Startphase nutzt.",
  });
}
