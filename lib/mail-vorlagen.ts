/**
 * Gestaltung der automatischen E-Mails – Etappe 6 „Sticker“ (Entwurf: etappe-6-entwuerfe/runde-5/mails):
 * Papier-Grund, Logo 8e oben, Überzeile in Mono mit Limetten-Haken, großer Titel, Text. Genau EIN Höhepunkt pro Mail
 * steckt in einer Sticker-Karte (weiß, 2 px Tinte, harter Schatten) – z. B. der Code, die Checkliste oder die Antwort.
 * Alles andere: schlichte Karte ohne Schatten oder Hinweisfläche (Himmelblau, Pfirsich, Lila, weiß) mit Strich-Icon.
 * Limette nur für Hauptknopf, Haken und Fortschritt.
 *
 * E-Mail-tauglich: nur Tabellen und Inline-Stile, keine Webschriften (Inter/Inter Tight, wo installiert, sonst
 * Arial/Helvetica). Der harte Schatten ist kein box-shadow (kennt Gmail nicht), sondern eine Tinte-Zelle mit
 * Innenabstand rechts/unten und gleichem Radius – Outlook für Windows zeigt sie eckig. Logo und Icons sind PNGs
 * (@2x) aus public/mail/, mit absoluter Adresse über SEITE_PLATZHALTER. Der Stilblock macht nur Extras: Handy-Breite
 * und Dunkelmodus (prefers-color-scheme, Outlook.com [data-ogsc], .m-dunkel für die Vorschau im Admin). Die Gmail-App
 * invertiert selbst – dafür hat das Logo-PNG einen Papier-Rand und die Icons ein weißes Kästchen.
 * Zu jeder Mail gibt es eine reine Textfassung.
 *
 * Mehrsprachigkeit (Etappe 2, lib/sprache.ts): Mails an Schüler:innen haben zusätzlich eine englische Fassung (en,
 * Texte in lib/mail-vorlagen-en.ts). lib/mail.ts nimmt beim Einreihen die Fassung in der Sprache des Empfängers
 * (user.sprache, gesucht über die Adresse bzw. spracheVon). Die deutsche Fassung bleibt betreff/html/text.
 */
import { link, type Sprache } from "./sprache";
import {
  abgabeBaldEn,
  anmeldeCodeEn,
  einladungEn,
  einreichungEntschiedenEn,
  emailBestaetigenEn,
  emailGeaendertEn,
  feedbackAntwortEn,
  kontaktAntwortEn,
  meldungAntwortEn,
  passwortGeaendertEn,
  passwortVergessenEn,
  kontoInaktivEn,
  pruefungBaldEn,
  startphaseEndetEn,
  willkommenEn,
  zugangAngelegtEn,
  lehrkraftPruefungEn,
  anLehrkraftEn,
  testEn,
  plusBestaetigungEn,
  type AnLehrkraftEn,
} from "./mail-vorlagen-en";

export type MailText = { betreff: string; html: string; text: string };
export type MailInhalt = MailText & {
  /** englische Fassung (Mails an Schüler:innen, Lehrkräfte und den Admin) */
  en?: MailText;
  /** Sprache des Empfängers über diese Adresse suchen statt über die Empfänger-Adresse (z. B. Mail an die alte Adresse) */
  spracheVon?: string;
};

/** Deutsche Mail plus englische Fassung (aus denselben Daten) */
export function mitEn(de: MailInhalt, en: MailTeile, spracheVon?: string): MailInhalt {
  const e = mailBauen(en);
  return { ...de, en: { betreff: e.betreff, html: e.html, text: e.text }, ...(spracheVon ? { spracheVon } : {}) };
}

/**
 * Platzhalter für die Adresse der Seite (Bilder, Impressum, Datenschutz). mailBauen ist synchron, die Adresse steht aber
 * in der Datenbank – lib/mail.ts setzt sie beim Einreihen bzw. Schicken mit seiteEinsetzen() ein.
 */
export const SEITE_PLATZHALTER = "https://prepped-seite.invalid";

export function seiteEinsetzen(m: MailInhalt, seite: string): MailInhalt {
  const basis = seite.replace(/\/+$/, "");
  const ein = (x: MailText): MailText => ({ betreff: x.betreff, html: x.html.split(SEITE_PLATZHALTER).join(basis), text: x.text.split(SEITE_PLATZHALTER).join(basis) });
  return { ...ein(m), ...(m.en ? { en: ein(m.en) } : {}), ...(m.spracheVon ? { spracheVon: m.spracheVon } : {}) };
}

const F = {
  papier: "#f2f2ec",
  tinte: "#111111",
  karte: "#ffffff",
  leise: "#55554f",
  linie: "#dcdcd4",
  limette: "#c6f432",
  sky: "#cfe6ff",
  peach: "#ffd9bf",
  lila: "#e3dcff",
};
const SCHRIFT_T = "'Inter Tight',Inter,Arial,Helvetica,sans-serif";
const SCHRIFT = "Inter,Arial,Helvetica,sans-serif";
const FEST = "'JetBrains Mono',Menlo,Consolas,'Courier New',monospace";

/** Dunkelmodus: einmal geschrieben, für prefers-color-scheme, Outlook.com ([data-ogsc]) und die Vorschau (.m-dunkel) verpackt */
const DUNKEL = [
  ".m-grund{background:#0e0f0c !important}",
  ".m-t{color:#f2f2ec !important}",
  ".m-l{color:#a3a398 !important}",
  ".m-karte{background:#1a1b17 !important;border-color:#f2f2ec !important}",
  ".m-schatten{background:#3e4a14 !important}",
  ".m-kschatten{background:#5f7a0c !important}",
  ".m-plain{background:#1a1b17 !important;border-color:#2c2d27 !important}",
  ".m-ln{border-color:#2c2d27 !important}",
  ".m-strich{border-color:#f2f2ec !important}",
  ".m-bar0{background:#22231e !important}",
  ".m-fix{color:#111111 !important}",
  ".m-link{color:#c6f432 !important}",
  ".m-logo-hell{display:none !important}",
  ".m-logo-dunkel{display:block !important;max-height:none !important;overflow:visible !important}",
];
const SCHMAL =
  "@media only screen and (max-width:620px){" +
  ".m-aussen{padding:20px 0 28px !important}.m-px{padding-left:20px !important;padding-right:20px !important}" +
  ".m-h1{font-size:30px !important;line-height:33px !important}" +
  ".m-btnt{width:100% !important}.m-btni{text-align:center !important}" +
  ".m-code{font-size:34px !important;letter-spacing:6px !important}.m-sp{padding:20px !important}" +
  ".m-fl{display:block !important;width:100% !important;padding:12px 0 0 !important;border:0 !important}.m-fr{display:block !important;width:100% !important;padding:2px 0 12px !important}}";
const verpacken = (praefix: string) =>
  DUNKEL.map((r) => {
    const [sel, rumpf] = r.split("{");
    return `${sel.split(",").map((x) => praefix + x.trim()).join(",")}{${rumpf}`;
  }).join("");
/** Stilblock der Mail. `.m-dunkel` (am <html>) erzwingt den Dunkelmodus – nur für die Vorschau im Admin. */
export const MAIL_CSS = `${SCHMAL}@media (prefers-color-scheme: dark){${DUNKEL.join("")}}${verpacken("[data-ogsc] ")}${verpacken(".m-dunkel ")}`;

const h = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** mit Zeilenumbrüchen und **fett** (nur in festen Texten der Vorlagen, Eingaben von außen werden vorher maskiert) */
const hz = (s: string) => h(s).replace(/\*\*(.+?)\*\*/g, '<b style="font-weight:700;">$1</b>').replace(/\n/g, "<br>");
/** **fett** für die Textfassung entfernen */
const ohneFett = (s: string) => s.replace(/\*\*(.+?)\*\*/g, "$1");
/** Eingaben von außen (Namen, Nachrichten): ** nicht als fett deuten */
export const roh = (s: string) => s.replace(/\*\*/g, "*​*");

const stil = (groesse: number, farbe = F.tinte, mehr = "") => `font-family:${SCHRIFT};font-size:${groesse}px;line-height:${Math.round(groesse * 1.5)}px;color:${farbe};${mehr}`;
const mono = (groesse: number, farbe = F.leise, mehr = "") =>
  `font-family:${FEST};font-size:${groesse}px;line-height:${Math.round(groesse * 1.5)}px;color:${farbe};letter-spacing:1.2px;text-transform:uppercase;font-weight:700;${mehr}`;
const T = `role="presentation" cellpadding="0" cellspacing="0" border="0"`;
const bild = (name: string) => `${SEITE_PLATZHALTER}/mail/${name}.png`;

export type MailEintrag = { text: string; info?: string; erledigt?: boolean };
type Icon = "schild" | "info" | "warn" | "check" | "funken" | "chat" | "schloss" | "upload" | "puls" | "kalender" | "mail";
type HinweisArt = "erfolg" | "gefahr" | "info" | "plus";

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
  /** Balken: wert von von, daneben text (steht in der Karte über der Liste bzw. den Fakten) */
  fortschritt?: { wert: number; von: number; text: string };
  /** Checkliste mit Kästchen; erledigt = mit Haken */
  liste?: { titel?: string; eintraege: MailEintrag[]; fuss?: string };
  /** Zeilen [wann, was] */
  plan?: { titel: string; zeilen: [string, string][]; fuss?: string };
  /** Übersicht [Name, Wert, Festbreitenschrift?] */
  fakten?: [string, string, boolean?][];
  /** frühere Schreibweise für fakten */
  tabelle?: [string, string, boolean?][];
  /** Kopf über den Fakten (z. B. Einladung): kleine Zeile, groß, darunter leise */
  faktenKopf?: { label: string; gross: string; unter?: string };
  /** großer Code zum Abtippen (z. B. Anmelde-Code), darunter klein die Gültigkeit */
  code?: { wert: string; info?: string };
  /** was jemand geschrieben hat (schlichte Karte, kursiv) */
  zitat?: { label: string; text: string };
  /** Nachricht/Antwort als Sticker, z. B. Mitteilung der Lehrkraft; gross = große Schrift; farbe plus = Lila */
  nachricht?: { label: string; text: string; gross?: boolean; unter?: string; farbe?: "plus" };
  /** hervorgehobener Absatz mit Icon */
  hinweis?: [string, HinweisArt] | [string, HinweisArt, Icon];
  /** Hinweis ganz oben (vor dem Text) – z. B. Alarm, Monatsbericht */
  hinweisOben?: boolean;
  /** Was ist der Höhepunkt (Sticker)? Standard: Code > Nachricht > Liste > keiner */
  hoehepunkt?: "liste" | "fakten" | "plan" | "keiner";
  knopf?: [string, string] | { text: string; url: string };
  /** kleiner Text unter dem Knopf, darunter der Link zum Kopieren */
  nachsatz?: string;
  /** Link zum Kopieren unter dem Knopf zeigen (Standard: ja) */
  linkZeigen?: boolean;
  /** zweiter, kleiner Link unter dem Knopf mit eigenem Satz davor (z. B. Widerrufs-Link der Eltern) */
  nebenLink?: { satz: string; text: string; url: string };
  /** Link zum Abbestellen (Fußzeile) – nur bei Mails, die man abbestellen kann */
  abmelden?: string;
  /** Beschriftung des Abbestell-Links, Standard „Erinnerungen abbestellen“ */
  abmeldenText?: string;
  /** Warum diese Mail kommt (Fußzeile), z. B. „Du bekommst diese Erinnerung, weil du im Kurs Chemie 6B bist.“ */
  grund?: string;
  /** Adresse der Seite; ohne Angabe setzt lib/mail.ts sie ein */
  seite?: string;
  /** Sprache der festen Teile (Fußzeile, „Dein Code“ …), Standard Deutsch */
  sprache?: Sprache;
};

/** Feste Teile jeder Mail (Fußzeile, Code, Knopf-Hinweis) in jeder Sprache; Links [Text, Pfad] */
const RAHMEN: Record<
  Sprache,
  {
    code: string;
    erledigt: string;
    offen: string;
    knopfKaputt: string;
    abmelden: string;
    grund: string;
    hilfe: string;
    impressum: [string, string];
    datenschutz: [string, string];
    von: string;
    zitat: (s: string) => string;
  }
> = {
  de: {
    code: "Dein Code",
    erledigt: "erledigt",
    offen: "offen",
    knopfKaputt: "Klappt der Knopf nicht? Diese Adresse in den Browser kopieren:",
    abmelden: "Erinnerungen abbestellen",
    grund: "Automatische Nachricht von Prepped. Du kannst einfach auf diese Mail antworten.",
    hilfe: "Hilfe",
    impressum: ["Impressum", "/impressum"],
    datenschutz: ["Datenschutz", "/datenschutz"],
    von: "von",
    zitat: (s) => `„${s}“`,
  },
  en: {
    code: "Your code",
    erledigt: "done",
    offen: "open",
    knopfKaputt: "Button not working? Copy this address into your browser:",
    abmelden: "Unsubscribe from reminders",
    grund: "Automatic message from Prepped. You can simply reply to this email.",
    hilfe: "Help",
    impressum: ["Imprint", link("en", "/impressum")],
    datenschutz: ["Privacy", link("en", "/datenschutz")],
    von: "of",
    zitat: (s) => `“${s}”`,
  },
};

/* ---------------------------- Bausteine ---------------------------- */

const label = (t: string, rand = "0 0 10px") => `<p class="m-l" style="margin:${rand};${mono(11.5)}">${h(t)}</p>`;

/** Sticker = der eine Höhepunkt. Schatten = Tinte-Zelle mit Innenabstand 5/6 px und gleichem Radius (geht auch in Gmail). */
function sticker(inner: string, farbe = F.karte) {
  const fest = farbe !== F.karte;
  return (
    `<table ${T} width="100%" style="margin:8px 0 26px;border-collapse:separate;"><tr>` +
    `<td class="m-schatten" bgcolor="${F.tinte}" style="background:${F.tinte};border-radius:20px;padding:0 5px 6px 0;">` +
    `<table ${T} width="100%" style="border-collapse:separate;"><tr>` +
    `<td class="m-sp${fest ? "" : " m-karte"}" bgcolor="${farbe}" style="background:${farbe};border:2px solid ${F.tinte};border-radius:20px;padding:22px 26px;">` +
    // auf farbiger Fläche bleibt der Text immer Tinte
    (fest ? inner.replace(/class="m-t"|class="m-l"/g, 'class="m-fix"') : inner) +
    `</td></tr></table></td></tr></table>`
  );
}

/** schlichte Karte ohne Schatten */
const karte = (inner: string) =>
  `<table ${T} width="100%" style="margin:0 0 22px;border-collapse:separate;"><tr>` +
  `<td class="m-sp m-plain" bgcolor="${F.karte}" style="background:${F.karte};border:1px solid ${F.linie};border-radius:16px;padding:20px 22px;">${inner}</td></tr></table>`;

function fortschrittHtml(f: { wert: number; von: number; text: string }) {
  const p = Math.max(0, Math.min(100, Math.round((f.wert / f.von) * 100)));
  const zellen =
    (p > 0 ? `<td width="${p}%" bgcolor="${F.limette}" style="background:${F.limette};height:10px;font-size:0;line-height:0;${p < 100 ? `border-right:2px solid ${F.tinte};` : ""}">&nbsp;</td>` : "") +
    (p < 100 ? `<td class="m-bar0" bgcolor="${F.karte}" style="background:${F.karte};height:10px;font-size:0;line-height:0;">&nbsp;</td>` : "");
  return (
    `<table ${T} width="100%" style="margin:0 0 6px;"><tr><td class="m-t" style="${mono(12, F.tinte)}">${h(f.text)}</td>` +
    `<td align="right" class="m-t" style="${mono(12, F.tinte, "white-space:nowrap;padding-left:8px;")}">${f.wert}/${f.von}</td></tr></table>` +
    `<table ${T} width="100%" class="m-strich" style="border:2px solid ${F.tinte};border-radius:8px;border-collapse:separate;overflow:hidden;margin:0 0 14px;"><tr>${zellen}</tr></table>`
  );
}

function listeHtml(l: NonNullable<MailTeile["liste"]>, r = RAHMEN.de) {
  let s = l.titel ? label(l.titel, "0 0 4px") : "";
  s += `<table ${T} width="100%" style="border-collapse:collapse;">`;
  l.eintraege.forEach((e, i) => {
    const rand = i === 0 ? "" : `border-top:1px solid ${F.linie};`;
    s +=
      `<tr><td class="m-ln" valign="top" width="34" style="padding:11px 0;${rand}">` +
      `<img src="${bild(e.erledigt ? "box-haken" : "box-leer")}" width="22" height="22" alt="${e.erledigt ? r.erledigt : r.offen}" style="display:block;border:0;"></td>` +
      `<td class="m-ln" style="padding:11px 0;${rand}"><span class="m-t" style="${stil(16, F.tinte, "font-weight:600;")}">${h(e.text)}</span>` +
      (e.info ? `<br><span class="m-l" style="${stil(14, F.leise)}">${h(e.info)}</span>` : "") +
      `</td></tr>`;
  });
  s += "</table>";
  if (l.fuss) s += `<p class="m-l" style="margin:8px 0 0;${stil(14, F.leise)}">${hz(l.fuss)}</p>`;
  return s;
}

function faktenHtml(zeilen: [string, string, boolean?][]) {
  let s = `<table ${T} width="100%" style="border-collapse:collapse;">`;
  zeilen.forEach(([name, wert, fest], i) => {
    const rand = i === 0 ? "" : `border-top:1px solid ${F.linie};`;
    const w = fest ? `font-family:${FEST};font-size:16px;line-height:24px;font-weight:700;letter-spacing:.5px;color:${F.tinte};` : stil(16, F.tinte, "font-weight:600;");
    s +=
      `<tr><td class="m-l m-ln m-fl" width="38%" valign="top" style="padding:12px 12px 12px 0;${rand}${mono(11.5, F.leise, "line-height:24px;")}">${h(name)}</td>` +
      `<td class="m-t m-ln m-fr" valign="top" style="padding:12px 0;${rand}${w}">${h(wert).replace(/\n/g, "<br>")}</td></tr>`;
  });
  return s + "</table>";
}

function planHtml(p: NonNullable<MailTeile["plan"]>) {
  let s = label(p.titel) + `<table ${T} width="100%" style="border-collapse:collapse;">`;
  for (const [wann, was] of p.zeilen)
    s +=
      `<tr><td class="m-t" valign="top" style="padding:5px 16px 5px 0;white-space:nowrap;${mono(12.5, F.tinte, "line-height:24px;")}">${h(wann)}</td>` +
      `<td class="m-t" valign="top" style="padding:5px 0;${stil(15)}">${h(was)}</td></tr>`;
  s += "</table>";
  if (p.fuss) s += `<p class="m-l" style="margin:8px 0 0;${stil(13, F.leise)}">${hz(p.fuss)}</p>`;
  return s;
}

const ICON_STANDARD: Record<HinweisArt, Icon> = { info: "info", gefahr: "warn", erfolg: "check", plus: "funken" };

function hinweisHtml([text, art, icon]: NonNullable<MailTeile["hinweis"]>) {
  const farbe = { info: F.sky, gefahr: F.peach, erfolg: F.karte, plus: F.lila }[art];
  const weiss = art === "erfolg";
  return (
    `<table ${T} width="100%" style="margin:0 0 24px;border-collapse:separate;"><tr>` +
    `<td class="${weiss ? "m-plain" : ""}" bgcolor="${farbe}" style="background:${farbe};${weiss ? `border:1px solid ${F.linie};` : `border:2px solid ${F.tinte};`}border-radius:16px;padding:14px 16px;">` +
    `<table ${T} width="100%"><tr><td valign="top" width="40" style="padding:0 12px 0 0;"><img src="${bild(`icon-${icon ?? ICON_STANDARD[art]}`)}" width="28" height="28" alt="" style="display:block;border:0;"></td>` +
    `<td valign="middle" class="${weiss ? "m-t" : "m-fix"}" style="${stil(15)}">${hz(text)}</td></tr></table></td></tr></table>`
  );
}

/** Hauptknopf: Limette, 2 px Tinte, harter Schatten 4/4 px (gleicher Zellen-Trick wie beim Sticker) */
function knopfHtml(text: string, url: string) {
  return (
    `<table ${T} class="m-btnt" style="margin:4px 0 18px;border-collapse:separate;"><tr>` +
    `<td class="m-kschatten" bgcolor="${F.tinte}" style="background:${F.tinte};border-radius:16px;padding:0 4px 4px 0;">` +
    `<table ${T} width="100%" style="border-collapse:separate;"><tr>` +
    `<td class="m-btni" bgcolor="${F.limette}" style="background:${F.limette};border:2px solid ${F.tinte};border-radius:16px;">` +
    `<a href="${h(url)}" style="display:block;padding:15px 26px;font-family:${SCHRIFT_T};font-size:17px;line-height:22px;font-weight:800;color:#111111;text-decoration:none;">${h(text)}&nbsp;&nbsp;<img src="${bild("pfeil")}" width="18" height="18" alt="" style="display:inline-block;vertical-align:-3px;border:0;"></a>` +
    `</td></tr></table></td></tr></table>`
  );
}

/* ---------------------------- Mail bauen ---------------------------- */

export function mailBauen(t: MailTeile): MailInhalt {
  const sprache = t.sprache ?? "de";
  const r = RAHMEN[sprache];
  const seite = (t.seite ?? SEITE_PLATZHALTER).replace(/\/+$/, "");
  const knopf = Array.isArray(t.knopf) ? { text: t.knopf[0], url: t.knopf[1] } : t.knopf;
  const fakten = [...(t.fakten ?? []), ...(t.tabelle ?? [])];
  const liste = t.liste?.eintraege.length ? t.liste : undefined;
  const fort = t.fortschritt && t.fortschritt.von > 0 ? t.fortschritt : undefined;
  // Höhepunkt (Sticker): Code > Nachricht > ausdrücklich gewählt > Liste
  const hoehe = t.code ? "code" : t.nachricht && !t.nachricht.farbe ? "nachricht" : (t.hoehepunkt ?? (liste ? "liste" : fakten.length ? "fakten" : "keiner"));
  let inhalt = "";

  if (t.hinweis && t.hinweisOben) inhalt += hinweisHtml(t.hinweis);
  for (const a of t.absaetze ?? []) inhalt += `<p class="m-t" style="margin:0 0 16px;${stil(16)}">${hz(a)}</p>`;

  if (t.code) {
    inhalt += sticker(
      label(r.code, "0 0 6px") +
        `<p class="m-t m-code" style="margin:0;font-family:${FEST};font-size:46px;line-height:56px;font-weight:700;letter-spacing:12px;color:${F.tinte};">${h(t.code.wert)}</p>` +
        (t.code.info ? `<p class="m-l" style="margin:6px 0 0;${stil(14, F.leise)}">${h(t.code.info)}</p>` : ""),
    );
  }
  if (t.zitat) inhalt += karte(label(t.zitat.label, "0 0 6px") + `<p class="m-t" style="margin:0;${stil(15, F.tinte, "font-style:italic;")}">${r.zitat(hz(t.zitat.text))}</p>`);
  if (t.nachricht) {
    const n = t.nachricht;
    const text = n.gross
      ? `<p class="m-t" style="margin:0;font-family:${SCHRIFT_T};font-size:22px;line-height:28px;font-weight:700;letter-spacing:-.4px;color:${F.tinte};">${hz(n.text)}</p>`
      : `<p class="m-t" style="margin:0;${stil(15)}">${hz(n.text)}</p>`;
    inhalt += sticker(label(n.label, "0 0 6px") + text + (n.unter ? `<p class="m-t" style="margin:6px 0 0;${stil(15)}">${hz(n.unter)}</p>` : ""), n.farbe === "plus" ? F.lila : F.karte);
  }

  // Liste, Fakten, Plan – der Fortschritt steht über dem ersten davon
  let fortschrittOffen = Boolean(fort);
  const mitFort = (s: string) => {
    if (!fortschrittOffen || !fort) return s;
    fortschrittOffen = false;
    return fortschrittHtml(fort) + s;
  };
  const kopf = t.faktenKopf
    ? label(t.faktenKopf.label, "0 0 2px") +
      `<p class="m-t" style="margin:0;font-family:${SCHRIFT_T};font-size:22px;line-height:28px;font-weight:700;letter-spacing:-.4px;color:${F.tinte};">${h(t.faktenKopf.gross)}</p>` +
      (t.faktenKopf.unter ? `<p class="m-t" style="margin:2px 0 14px;${stil(15)}">${h(t.faktenKopf.unter)}</p>` : `<div style="height:12px;line-height:12px;font-size:0;">&nbsp;</div>`)
    : "";
  if (liste) inhalt += hoehe === "liste" ? sticker(mitFort(listeHtml(liste, r))) : karte(mitFort(listeHtml(liste, r)));
  if (t.plan?.zeilen.length) inhalt += hoehe === "plan" ? sticker(planHtml(t.plan)) : karte(planHtml(t.plan));
  if (fakten.length) inhalt += hoehe === "fakten" ? sticker(mitFort(kopf + faktenHtml(fakten))) : karte(mitFort(kopf + faktenHtml(fakten)));
  if (fortschrittOffen && fort) inhalt += karte(fortschrittHtml(fort));

  if (t.hinweis && !t.hinweisOben) inhalt += hinweisHtml(t.hinweis);

  if (knopf?.url) {
    inhalt += knopfHtml(knopf.text, knopf.url);
    const zeigen = t.linkZeigen ?? true;
    const satz = t.nachsatz ?? (zeigen ? r.knopfKaputt : "");
    if (satz || zeigen)
      inhalt +=
        `<p class="m-l" style="margin:0 0 8px;${stil(13, F.leise)}">${hz(satz)}` +
        (zeigen ? `${satz ? "<br>" : ""}<a class="m-link" href="${h(knopf.url)}" style="color:${F.tinte};text-decoration:underline;word-break:break-all;">${h(knopf.url)}</a>` : "") +
        `</p>`;
  } else if (t.nachsatz) {
    inhalt += `<p class="m-l" style="margin:0 0 8px;${stil(13, F.leise)}">${hz(t.nachsatz)}</p>`;
  }
  if (t.nebenLink) {
    const n = t.nebenLink;
    inhalt +=
      `<p class="m-l" style="margin:12px 0 8px;${stil(13, F.leise)}">${hz(n.satz)} ` +
      `<a class="m-link" href="${h(n.url)}" style="color:${F.tinte};text-decoration:underline;word-break:break-all;">${h(n.text)}</a></p>`;
  }

  const fussLink = (url: string, text: string) => `<a class="m-l" href="${h(url)}" style="color:${F.leise};text-decoration:underline;">${h(text)}</a>`;
  const abmeldenText = t.abmeldenText ?? r.abmelden;
  const grund = t.grund ?? r.grund;
  const fuss =
    `<tr><td class="m-px" style="padding:30px 8px 0;">` +
    `<table ${T} width="100%"><tr><td class="m-strich" style="border-top:2px solid ${F.tinte};font-size:0;line-height:0;height:0;">&nbsp;</td></tr></table>` +
    `<p class="m-l" style="margin:16px 0 8px;${stil(12.5, F.leise, "line-height:19px;")}">${h(grund)}${t.abmelden ? ` ${fussLink(t.abmelden, abmeldenText)}.` : ""}</p>` +
    `<p class="m-l" style="margin:0 0 18px;${stil(12.5, F.leise, "line-height:19px;")}">${fussLink(`${seite}/hilfe`, r.hilfe)} &nbsp;·&nbsp; ${fussLink(`${seite}${r.impressum[1]}`, r.impressum[0])} &nbsp;·&nbsp; ${fussLink(`${seite}${r.datenschutz[1]}`, r.datenschutz[0])}</p>` +
    `<table ${T}><tr><td valign="middle" width="14" style="padding:0 7px 0 0;"><img src="${bild("mini-haken")}" width="14" height="14" alt="" style="display:block;border:0;"></td>` +
    `<td valign="middle" class="m-t" style="${mono(11.5, F.tinte, "letter-spacing:2px;")}">Be prepped.</td></tr></table></td></tr>`;

  const logo =
    `<img class="m-logo-hell" src="${bild("logo-hell")}" width="140" height="40" alt="prepped" style="display:block;border:0;width:140px;height:40px;margin-left:-3px;">` +
    `<!--[if !mso]><!--><div class="m-logo-dunkel" style="display:none;max-height:0;overflow:hidden;"><img src="${bild("logo-dunkel")}" width="140" height="40" alt="prepped" style="display:block;border:0;width:140px;height:40px;margin-left:-3px;"></div><!--<![endif]-->`;

  const html =
    `<!DOCTYPE html><html lang="${sprache}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><meta name="x-apple-disable-message-reformatting">` +
    `<title>${h(t.betreff)}</title><style>${MAIL_CSS}</style></head>` +
    `<body class="m-grund" style="margin:0;padding:0;background:${F.papier};-webkit-text-size-adjust:100%;">` +
    `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${h(t.vorschau ?? "")}</div>` +
    `<table ${T} width="100%" class="m-grund" bgcolor="${F.papier}" style="background:${F.papier};"><tr><td class="m-aussen" align="center" style="padding:36px 16px 40px;">` +
    `<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->` +
    `<table ${T} width="100%" style="max-width:600px;">` +
    `<tr><td class="m-px" style="padding:0 8px 30px;">${logo}</td></tr>` +
    `<tr><td class="m-px" style="padding:0 8px;">` +
    (t.ueberzeile
      ? `<table ${T} style="margin:0 0 14px;"><tr><td valign="middle" width="16" style="padding:0 8px 0 0;"><img src="${bild("mini-haken")}" width="16" height="16" alt="" style="display:block;border:0;"></td>` +
        `<td valign="middle" class="m-l" style="${mono(12)}">${h(t.ueberzeile)}</td></tr></table>`
      : "") +
    `<h1 class="m-t m-h1" style="margin:0 0 ${t.unterzeile ? 10 : 18}px;font-family:${SCHRIFT_T};font-size:36px;line-height:38px;font-weight:800;letter-spacing:-0.9px;color:${F.tinte};">${h(t.titel)}</h1>` +
    (t.unterzeile ? `<p class="m-l" style="margin:0 0 20px;${stil(15, F.leise, "font-weight:600;")}">${h(t.unterzeile)}</p>` : "") +
    inhalt +
    `</td></tr>` +
    fuss +
    `</table><!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>`;

  // reine Textfassung
  let text = t.ueberzeile ? `${t.ueberzeile}\n` : "";
  text += `${t.titel}\n${"=".repeat(Math.min(60, t.titel.length))}\n`;
  if (t.unterzeile) text += `${t.unterzeile}\n`;
  text += "\n";
  if (t.hinweis && t.hinweisOben) text += `» ${ohneFett(t.hinweis[0])}\n\n`;
  for (const a of t.absaetze ?? []) text += `${ohneFett(a)}\n\n`;
  if (t.code) text += `    ${t.code.wert}\n${t.code.info ? `${t.code.info}\n` : ""}\n`;
  if (t.zitat) text += `${t.zitat.label}:\n${r.zitat(t.zitat.text)}\n\n`;
  if (t.nachricht) text += `${t.nachricht.label}:\n${ohneFett(t.nachricht.text)}\n${t.nachricht.unter ? `${ohneFett(t.nachricht.unter)}\n` : ""}\n`;
  if (fort) text += `${fort.text}: ${fort.wert} ${r.von} ${fort.von}\n\n`;
  if (liste) {
    if (liste.titel) text += `${liste.titel}:\n`;
    for (const e of liste.eintraege) text += `[${e.erledigt ? "x" : " "}] ${e.text}${e.info ? ` – ${e.info}` : ""}\n`;
    text += liste.fuss ? `${ohneFett(liste.fuss)}\n\n` : "\n";
  }
  if (t.plan?.zeilen.length) {
    text += `${t.plan.titel}:\n`;
    for (const [wann, was] of t.plan.zeilen) text += `  ${wann}: ${was}\n`;
    text += t.plan.fuss ? `${t.plan.fuss}\n\n` : "\n";
  }
  if (t.faktenKopf) text += `${t.faktenKopf.label}: ${t.faktenKopf.gross}${t.faktenKopf.unter ? ` (${t.faktenKopf.unter})` : ""}\n`;
  for (const [name, wert] of fakten) text += `${name}: ${wert}\n`;
  if (fakten.length) text += "\n";
  if (t.hinweis && !t.hinweisOben) text += `» ${ohneFett(t.hinweis[0])}\n\n`;
  if (knopf?.url) text += `${knopf.text}: ${knopf.url}\n${t.nachsatz ? `${ohneFett(t.nachsatz)}\n` : ""}\n`;
  else if (t.nachsatz) text += `${ohneFett(t.nachsatz)}\n\n`;
  if (t.nebenLink) text += `${ohneFett(t.nebenLink.satz)} ${t.nebenLink.text}: ${t.nebenLink.url}\n\n`;
  text += "--\n";
  text += `${grund}\n`;
  if (t.abmelden) text += `${abmeldenText}: ${t.abmelden}\n`;
  text += `${r.hilfe}: ${seite}/hilfe · ${r.impressum[0]}: ${seite}${r.impressum[1]} · ${r.datenschutz[0]}: ${seite}${r.datenschutz[1]}\nBe prepped.\n`;
  return { betreff: t.betreff, html, text };
}

/* ---------------------------- die einzelnen Mails ---------------------------- */

export const ROLLE_TEXT: Record<string, string> = { admin: "Admin", lehrkraft: "Lehrkraft", mitglied: "Schüler:in" };

/** Die drei ersten Schritte – je nach Rolle (Willkommens-Mail) */
export function ersteSchrittListe(rolle: string | null | undefined): MailEintrag[] {
  return rolle === "lehrkraft" || rolle === "admin"
    ? [
        { text: "Kurs anlegen", info: "und die Klasse per Link einladen" },
        { text: "Material hochladen", info: "PDF, Fotos oder Word. Die KI macht eine Lernseite daraus." },
        { text: "Aufgabenblatt anlegen", info: "auf Wunsch gleich als Teams-Aufgabe" },
      ]
    : [
        { text: "Foto vom Stoff machen", info: "Heft, Tafelbild oder Arbeitsblatt. Prepped baut die Lernseite." },
        { text: "Prüfung eintragen", info: "Dann gibt's eine Checkliste und einen Countdown." },
        { text: "Den Tutor fragen, wenn's hakt", info: "Er erklärt, statt vorzusagen." },
      ];
}

/**
 * Willkommen nach dem Registrieren. Mit `bestaetigen` steht oben der 6-stellige Code zum Bestätigen der E-Mail
 * (Seite /registrieren/bestaetigen); der Link (bestaetigenUrl) bleibt als zweiter Weg.
 */
export function mailWillkommen(name: string, url: string, bestaetigenUrl?: string, rolle?: string | null, bestaetigen?: { code: string; minuten: number }): MailInhalt {
  const lehrkraft = rolle === "lehrkraft" || rolle === "admin";
  return mitEn(
    mailBauen({
      betreff: bestaetigen ? `Willkommen bei Prepped! Dein Code: ${bestaetigen.code}` : "Willkommen bei Prepped!",
      vorschau: bestaetigen ? `Dein Bestätigungs-Code: ${bestaetigen.code}` : "Dein Account steht. So geht's los.",
      ueberzeile: "Willkommen",
      titel: lehrkraft ? `Willkommen, ${name}.` : `Schön, dass du da bist, ${name}.`,
      absaetze: [
        lehrkraft
          ? bestaetigenUrl
            ? "Dein Account steht. Bestätig noch kurz deine Adresse, dann baust du aus deinem Material Lernseiten für die ganze Klasse."
            : "Dein Account steht. Ab jetzt baust du aus deinem Material Lernseiten für die ganze Klasse."
          : bestaetigenUrl
            ? `Ab jetzt gilt: Foto vom Stoff rein, Lernseite raus. Vorher bestätigst du kurz deine Adresse${bestaetigen ? ", mit diesem Code:" : "."}`
            : "Ab jetzt gilt: Foto vom Stoff rein, Lernseite raus.",
      ],
      code: bestaetigen ? { wert: bestaetigen.code, info: `Gilt ${bestaetigen.minuten} Minuten.${bestaetigenUrl ? " Lieber klicken? Der Knopf unten geht auch." : ""}` } : undefined,
      liste: { titel: lehrkraft ? "Drei Schritte zur ersten Lernseite" : "So geht's los", eintraege: ersteSchrittListe(rolle) },
      hoehepunkt: bestaetigen ? undefined : "liste",
      fakten: [["Benutzername", name, true]],
      knopf: bestaetigenUrl ? ["E-Mail bestätigen", bestaetigenUrl] : ["Zu Prepped", url],
      nachsatz: bestaetigenUrl ? "Der Link gilt 24 Stunden. Klappt der Knopf nicht? Diese Adresse in den Browser kopieren:" : undefined,
      linkZeigen: Boolean(bestaetigenUrl),
    }),
    willkommenEn(name, url, bestaetigenUrl, rolle, bestaetigen),
  );
}

/** 6-stelliger Code per Mail: zum Anmelden (statt Passwort) oder um die E-Mail-Adresse zu bestätigen */
export function mailAnmeldeCode(name: string, code: string, art: "anmelden" | "bestaetigen", minuten: number): MailInhalt {
  const anmelden = art === "anmelden";
  return mitEn(
    mailBauen({
      betreff: anmelden ? `${code} – dein Code für Prepped` : `${code} – bestätige deine Adresse`,
      vorschau: anmelden ? `Gilt ${minuten} Minuten. Eintippen, fertig.` : "Ein Code, dann gehört die Adresse offiziell dir.",
      ueberzeile: anmelden ? "Anmelden" : "E-Mail bestätigen",
      titel: anmelden ? "Hier ist dein Code." : "Fast fertig.",
      absaetze: [anmelden ? `Hallo ${name}, tipp ihn bei Prepped ein und du bist drin.` : `Hallo ${name}, tipp diesen Code bei Prepped ein. Dann wissen wir, dass die Adresse wirklich dir gehört.`],
      code: { wert: code, info: `Gilt ${minuten} Minuten und nur einmal.` },
      hinweis: anmelden
        ? ["Das warst nicht du? Dann ignorier die Mail einfach. Ohne den Code kommt niemand in deinen Account. Gib ihn nie weiter, auch nicht an Lehrkräfte.", "gefahr", "schild"]
        : ["Du hast dich nicht bei Prepped registriert? Dann kannst du die Mail ignorieren.", "info"],
    }),
    anmeldeCodeEn(name, code, art, minuten),
  );
}

export function mailEmailBestaetigen(name: string, url: string): MailInhalt {
  return mitEn(
    mailBauen({
      betreff: "Ist das deine Adresse? Ein Klick genügt",
      vorschau: "Bestätigen, dann kannst du dein Passwort jederzeit selbst zurücksetzen.",
      ueberzeile: "E-Mail bestätigen",
      titel: "Ist das deine Adresse?",
      absaetze: [`Hallo ${name}, bestätig kurz, dass diese Adresse zu deinem Prepped-Account gehört. Dann kannst du ein vergessenes Passwort jederzeit selbst zurücksetzen.`],
      knopf: ["Ja, das bin ich", url],
      nachsatz: "Der Link gilt 24 Stunden. Das warst nicht du? Dann ignorier die Mail einfach.",
      linkZeigen: false,
    }),
    emailBestaetigenEn(name, url),
  );
}

export function mailPasswortVergessen(name: string, url: string): MailInhalt {
  return mitEn(
    mailBauen({
      betreff: "Dein Link für ein neues Passwort",
      vorschau: "Gilt eine Stunde. Wenn du's nicht warst: einfach ignorieren.",
      ueberzeile: "Passwort",
      titel: "Passwort weg? Passiert.",
      absaetze: [`Hallo ${name}, über den Knopf legst du ein neues fest. Der Link gilt eine Stunde und nur einmal.`],
      hinweis: ["Nicht angefordert? Dann ignorier die Mail. Dein altes Passwort bleibt, wie es ist.", "info", "schloss"],
      knopf: ["Neues Passwort festlegen", url],
    }),
    passwortVergessenEn(name, url),
  );
}

export function mailPasswortGeaendert(name: string, url: string): MailInhalt {
  return mitEn(
    mailBauen({
      betreff: "Dein Passwort wurde geändert",
      vorschau: "Warst du das? Dann passt alles.",
      ueberzeile: "Sicherheit",
      titel: "Neues Passwort ist aktiv.",
      absaetze: [`Hallo ${name}, das Passwort für deinen Prepped-Account wurde gerade geändert. Warst du das, ist alles erledigt.`],
      hinweis: ["**Das warst nicht du?** Setz sofort ein neues Passwort und antworte auf diese Mail, damit wir nachsehen können.", "gefahr", "schild"],
      knopf: ["Passwort zurücksetzen", url],
      linkZeigen: false,
    }),
    passwortGeaendertEn(name, url),
  );
}

/**
 * Vorwarnung vor dem Löschen eines inaktiven Kontos (lib/inaktive-konten.ts): seit 24 Monaten nicht angemeldet,
 * in `tage` Tagen wird gelöscht – außer die Person meldet sich vorher an.
 */
export function mailKontoInaktiv(d: { name: string; benutzername: string; tage: number; datumText: string; datumTextEn: string; url: string }): MailInhalt {
  return mitEn(
    mailBauen({
      betreff: `Dein Prepped-Konto wird in ${d.tage} Tagen gelöscht`,
      vorschau: "Melde dich einfach an, dann bleibt es.",
      ueberzeile: "Dein Konto",
      titel: `In ${d.tage} Tagen löschen wir dein Konto.`,
      unterzeile: `Frühestens am ${d.datumText}`,
      absaetze: [
        `Hallo ${d.name}, du hast dich seit über zwei Jahren nicht mehr bei Prepped angemeldet. Damit wir keine Daten aufheben, die niemand mehr braucht, löschen wir dein Konto (Benutzername: ${d.benutzername}) samt allen Daten in ${d.tage} Tagen.`,
        "Willst du es behalten? Dann melde dich einfach einmal an – mehr musst du nicht tun.",
      ],
      knopf: ["Anmelden und Konto behalten", d.url],
      linkZeigen: false,
      grund: "Du bekommst diese Mail einmal, weil dein Konto seit 24 Monaten nicht benutzt wurde.",
    }),
    kontoInaktivEn(d),
  );
}

export function mailEmailGeaendert(name: string, alt: string, neu: string): MailInhalt {
  return mitEn(
    mailBauen({
      betreff: "Deine E-Mail-Adresse wurde geändert",
      vorschau: `Mails gehen ab jetzt an ${neu}.`,
      ueberzeile: "Sicherheit",
      titel: "Neue Adresse, gleicher Account.",
      absaetze: [`Hallo ${name}, ab jetzt gehen Mails von Prepped an die neue Adresse. An diese hier kommt nichts mehr.`],
      fakten: [
        ["Bisher", alt],
        ["Neu", neu],
      ],
      hoehepunkt: "keiner",
      hinweis: ["**Das warst nicht du?** Antworte gleich auf diese Mail, dann sehen wir uns das an.", "gefahr", "schild"],
    }),
    emailGeaendertEn(name, alt, neu),
    neu,
  );
}

export function mailZugangAngelegt(name: string, von: string, klasse: string | null, url: string, rolle?: string | null): MailInhalt {
  void rolle;
  return mitEn(
    mailBauen({
      betreff: `${von} hat dir einen Prepped-Account angelegt`,
      vorschau: "Fehlt nur noch dein Passwort.",
      ueberzeile: klasse ? `Zugang · Klasse ${klasse}` : "Zugang",
      titel: klasse ? `Dein Platz in der ${klasse} ist reserviert.` : "Dein Zugang zu Prepped ist bereit.",
      absaetze: [`Hallo! ${von} hat dir einen Account bei Prepped angelegt. Fehlt nur noch dein eigenes Passwort.`],
      fakten: [["Benutzername", name, true], ...(klasse ? ([["Klasse", klasse]] as [string, string][]) : []), ["Angelegt von", von]],
      knopf: ["Passwort festlegen", url],
      nachsatz: "Der Link gilt 7 Tage. Danach holst du dir über „Passwort vergessen“ einen neuen.",
      linkZeigen: false,
    }),
    zugangAngelegtEn(name, von, klasse, url),
  );
}

export function mailEinladung(von: string, rolle: string, klasse: string | null, tage: number, url: string, code?: string): MailInhalt {
  const lehrkraft = rolle === "Lehrkraft";
  return mitEn(
    mailBauen({
      betreff: klasse ? `${von} lädt dich in die ${klasse} ein` : `${von} lädt dich ${lehrkraft ? "als Lehrkraft " : ""}zu Prepped ein`,
      vorschau: lehrkraft ? "Aus deinem Material werden Lernseiten für die ganze Klasse." : "Ein Klick, und der Stoff aus dem Unterricht wartet als Lernseite auf dich.",
      ueberzeile: "Einladung",
      titel: "Du bist eingeladen.",
      absaetze: [
        lehrkraft
          ? `Hallo! ${von} lädt dich als **Lehrkraft** zu Prepped ein${klasse ? ` (Klasse ${klasse})` : ""}. Du legst Kurse an, machst aus deinem Material Lernseiten und siehst vor der Schularbeit, wo die Klasse hängt.`
          : `Hallo! ${von} möchte dich ${klasse ? `in der **${klasse}** ` : ""}bei Prepped haben. Dort wartet der Stoff aus dem Unterricht als Lernseite, mit Lernkarten, Übungen und einer Checkliste für jede Prüfung.`,
      ],
      faktenKopf: { label: "Einladung", gross: klasse ? `Klasse ${klasse} · als ${rolle}` : `als ${rolle}`, unter: `von ${von}` },
      fakten: [...(code ? ([["Einladungs-Code", code, true]] as [string, string, boolean][]) : []), ["Gültig", `${tage} ${tage === 1 ? "Tag" : "Tage"}`]],
      hoehepunkt: "fakten",
      knopf: ["Einladung annehmen", url],
      nachsatz: code ? "Lieber in der App registrieren? Dort einfach den Einladungs-Code eintippen. Klappt der Knopf nicht? Diese Adresse in den Browser kopieren:" : undefined,
    }),
    einladungEn(von, rolle, klasse, tage, url, code),
  );
}

export function mailTest(name: string, url: string): MailInhalt {
  return mitEn(
    mailBauen({
    betreff: "Test: Mails von Prepped kommen an",
    vorschau: "Der Mail-Versand ist richtig eingerichtet.",
    ueberzeile: "Test",
    titel: "Es funktioniert.",
    absaetze: [`Hallo ${name}, wenn du das liest, ist der Mail-Versand richtig eingerichtet. Mehr muss diese Mail nicht können.`],
    knopf: ["Zu den Einstellungen", url],
    linkZeigen: false,
    }),
    testEn(name, url),
  );
}

/**
 * Etappe 4: Bitte an die Eltern (Kind unter 14), der KI-Nutzung zuzustimmen (lib/eltern.ts). Der Knopf führt zur
 * Seite /eltern/bestaetigen – zugestimmt wird erst dort mit einem Knopf, nicht schon beim Öffnen des Links.
 */
export function mailElternZustimmung(d: { kind: string; benutzername: string; anbieter: string; sprache?: boolean; url: string; widerrufUrl: string; tage: number }): MailInhalt {
  const usa = d.anbieter.includes("USA");
  return mailBauen({
    betreff: `${d.kind} möchte den KI-Tutor nutzen – bitte um Ihre Zustimmung`,
    vorschau: `Ohne Ihr Okay bleiben die KI-Funktionen für ${d.kind} aus.`,
    ueberzeile: "Eltern-Zustimmung",
    titel: `Darf ${d.kind} die KI-Funktionen nutzen?`,
    absaetze: [
      `Guten Tag! ${d.kind} lernt mit Prepped, einer Lernplattform für die Schule. Weil ${d.kind} angegeben hat, noch nicht 14 zu sein, brauchen wir nach dem Datenschutzrecht (DSGVO) Ihre Zustimmung, bevor ${d.kind} den KI-Tutor und die KI-Übungen nutzt.`,
    ],
    liste: {
      titel: "Was an die KI geht",
      eintraege: [
        { text: "Fragen an den Tutor und der Gesprächsverlauf" },
        { text: "Mitgeschickte Fotos und hochgeladene Unterlagen" },
        { text: "Antworten bei KI-Übungen" },
      ],
      fuss:
        `Jeweils mit dem passenden Lernstoff. Der Name Ihres Kindes geht nicht mit. Die KI betreibt ${d.anbieter}.` +
        (usa ? " Die Daten werden in den USA verarbeitet, abgesichert mit EU-Standardvertragsklauseln, laut Anbieter nicht zum Trainieren verwendet und nach spätestens 30 Tagen gelöscht." : "") +
        (d.sprache ? " Sprachaufnahmen (wenn Ihr Kind mit dem Tutor spricht) gehen zum Abschreiben an ElevenLabs Inc. (USA) und werden nicht gespeichert." : ""),
    },
    hoehepunkt: "liste",
    fakten: [
      ["Benutzername", d.benutzername, true],
      ["Ohne Zustimmung", "Lernseiten, Lernkarten und Gruppen gehen trotzdem."],
    ],
    knopf: ["Ansehen und zustimmen", d.url],
    nachsatz: `Zugestimmt wird erst auf der Seite, nicht schon mit dem Klick. Der Link gilt ${d.tage} Tage. Wissen Sie nichts davon? Dann ignorieren Sie diese Mail einfach. Klappt der Knopf nicht? Diese Adresse in den Browser kopieren:`,
    nebenLink: {
      satz: "Sie können Ihre Zustimmung jederzeit selbst zurücknehmen – auch später, ohne Ablauf. Bitte heben Sie diese Mail dafür auf. Danach sind die KI-Funktionen für Ihr Kind sofort wieder gesperrt.",
      text: "Zustimmung widerrufen",
      url: d.widerrufUrl,
    },
    grund: "Sie bekommen diese Mail, weil Ihr Kind Ihre Adresse bei Prepped als Eltern-Adresse eingetragen hat.",
  });
}

/* ---------------------------- Erinnerungen ---------------------------- */

/** „die Schularbeit“ / „zur Schularbeit“ – für Titel und Text der Erinnerung */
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
  const morgen = d.tage === 1;
  const stand = d.geoeffnet !== undefined && n ? `${d.geoeffnet} von ${n} ${n === 1 ? "Thema hast" : "Themen hast"} du schon angeschaut.` : "";
  return mitEn(
    mailBauen({
      betreff: morgen ? `Morgen: ${d.titel} (${d.kurs})` : `Noch ${d.tage} Tage bis ${d.titel} (${d.kurs})`,
      vorschau: `${d.art} am ${d.datumText}${n ? ` – Stoff: ${d.themen.slice(0, 3).map((t) => t.titel).join(", ")}` : ""}`,
      ueberzeile: `${d.art} · ${d.kurs}`,
      titel: morgen ? `Morgen ist ${artForm(d.art)[0]}. Heute nur wiederholen.` : `Noch ${d.tage} Tage. Das geht sich aus.`,
      unterzeile: `${d.titel} · ${d.datumText}`,
      absaetze: [
        morgen
          ? `Hallo ${d.name}, nichts Neues mehr anfangen. Einmal Lernkarten, einmal den Probetest, dann ab ins Bett.`
          : `Hallo ${d.name}, noch ${d.tage} Tage bis ${artForm(d.art)[1]}.${stand ? ` ${stand}` : ""} ${d.plan?.length ? "Dein Lernplan sagt dir, was heute dran ist." : "Jetzt ist ein guter Zeitpunkt, anzufangen."}`,
      ],
      fortschritt: d.geoeffnet !== undefined && n ? { wert: d.geoeffnet, von: n, text: "Themen angeschaut" } : undefined,
      liste: n ? { eintraege: d.themen.map((t) => ({ text: t.titel, info: t.info, erledigt: t.erledigt })) } : undefined,
      plan: d.plan?.length ? { titel: "Dein Lernplan", zeilen: d.plan, fuss: "Abhaken kannst du in der Checkliste auf der Prüfungsseite." } : undefined,
      hinweis: d.notiz ? [`**Von deiner Lehrkraft:** ${roh(d.notiz)}`, "info", "chat"] : undefined,
      knopf: [d.plan?.length ? "Zum Lernplan" : "Stoff ansehen", d.url],
      linkZeigen: false,
      abmelden: d.abmeldenUrl,
      grund: `Du bekommst diese Erinnerung, weil du im Kurs ${d.kurs} bist.`,
    }),
    pruefungBaldEn(d),
  );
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
  const bsp = (z: number) => `${z} ${z === 1 ? "Beispiel" : "Beispiele"}`;
  const fuss = [offen.length > zeigen.length ? `… und ${offen.length - zeigen.length} weitere.` : "", d.gesamt && d.gesamt !== d.noetig ? `${d.gesamt} Beispiele insgesamt, ${d.noetig} davon nötig.` : ""]
    .filter(Boolean)
    .join(" ");
  return mitEn(
    mailBauen({
      betreff: fehlt ? `Noch ${bsp(fehlt)} für „${d.titel}“ – endet ${d.fristText}` : `Abgabe „${d.titel}“ endet ${d.fristText}`,
      vorschau: `Du hast ${d.erledigt} von ${d.noetig} nötigen Beispielen abgehakt.`,
      ueberzeile: d.kurs ? `Abgabe · ${d.kurs}` : "Abgabe",
      titel: fehlt ? `Noch ${bsp(fehlt)}, dann passt's.` : `„${d.titel}“ endet bald.`,
      unterzeile: `${d.titel} · Frist ${d.fristText}`,
      absaetze: [`Hallo ${d.name}, ${d.erledigt} von ${d.noetig} nötigen Beispielen hast du abgehakt.${zeigen.length ? " Das hier ist noch offen:" : ""}`],
      fortschritt: { wert: d.erledigt, von: d.noetig, text: "Nötige Beispiele" },
      liste: zeigen.length ? { eintraege: zeigen, fuss: fuss || undefined } : undefined,
      knopf: ["Zum Aufgabenblatt", d.url],
      linkZeigen: false,
      abmelden: d.abmeldenUrl,
      grund: d.kurs ? `Du bekommst diese Erinnerung, weil du im Kurs ${d.kurs} bist.` : "Du bekommst diese Erinnerung, weil das Aufgabenblatt für dich gilt.",
    }),
    abgabeBaldEn(d),
  );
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
  const kein = d.themen.length === 0;
  const k = ohneSeiten.length;
  const problem = kein ? "Dieser Prüfung ist noch kein Stoff zugeordnet." : k ? `Zu ${ohneSeiten.map((t) => `„${t.titel}“`).join(", ")} gibt es noch keine freigegebenen Seiten.` : "";
  const bereit = d.themen.length - k;
  return mitEn(
    mailBauen({
    betreff: `${d.titel} in ${d.tage} Tagen: ${kein ? "noch kein Stoff zugeordnet" : k ? `bei ${k} ${k === 1 ? "Thema fehlen" : "Themen fehlen"} Seiten` : "Stoff ist bereit"} (${d.kurs})`,
    vorschau: problem || "Der Stoff ist bereit.",
    ueberzeile: `${d.art} · ${d.kurs}`,
    titel: `In ${d.tage} Tagen ist ${artForm(d.art)[0]}. ${problem ? (kein ? "Stoff fehlt noch." : "Fast alles bereit.") : "Alles bereit."}`,
    unterzeile: `${d.titel} · ${d.datumText}`,
    absaetze: [
      `Hallo ${d.name}, deine Schüler:innen bekommen 7, 3 und 1 Tag vorher eine Erinnerung mit dem Stoff.${kein ? " Zugeordnet ist aber noch nichts." : k ? ` Bei ${k === 1 ? "einem Thema" : `${k} Themen`} fehlen noch Seiten.` : ""}`,
    ],
    fortschritt: d.themen.length ? { wert: bereit, von: d.themen.length, text: "Themen mit Seiten" } : undefined,
    liste: d.themen.length
      ? { eintraege: d.themen.map((t) => ({ text: t.titel, info: t.seiten === 0 ? "noch keine freigegebenen Seiten" : t.seiten === 1 ? "1 Seite" : `${t.seiten} Seiten`, erledigt: t.seiten > 0 })) }
      : undefined,
    hinweis: problem
      ? [`${problem} Lad Material hoch, die KI baut daraus Lernseiten. Du gibst sie dann frei.`, "gefahr", "upload"]
      : ["Der Stoff ist zugeordnet und hat Seiten. Du musst nichts tun.", "erfolg"],
    knopf: [problem ? "Stoff ergänzen" : "Kurs ansehen", d.url],
    linkZeigen: false,
    abmelden: d.abmeldenUrl,
    grund: `Du bekommst diese Erinnerung, weil du ${d.kurs} unterrichtest.`,
    }),
    lehrkraftPruefungEn(d),
  );
}

/** Etappe 3: Vorankündigung „Die Startphase endet“ (einmal pro Person, lib/plaene-mail.ts). Datum immer aus den Daten. */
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
  const tage = `${d.tage} ${d.tage === 1 ? "Tag" : "Tagen"}`;
  return mitEn(
    mailBauen({
      betreff: `Noch ${d.tage === 1 ? "1 Tag" : `${d.tage} Tage`} Startphase – das bleibt danach`,
      vorschau: d.gruenderBisText ? `Als Gründer:in hast du Plus noch bis ${d.gruenderBisText}.` : `Letzter Tag: ${d.bisText}. Lernseiten und Lernkarten bleiben gratis.`,
      ueberzeile: "Dein Plan",
      titel: `Die Startphase endet in ${tage}.`,
      unterzeile: `Letzter Tag: ${d.bisText}`,
      absaetze: [`Hallo ${d.name}, bis dahin ist bei Prepped alles frei, auch Plus. Danach bleibt das Wichtigste gratis: dein Stoff, die Lernseiten und Lernkarten.`],
      nachricht: d.gruenderBisText
        ? { label: "Gründer-Vorteil", text: `Plus bleibt für dich bis ${d.gruenderBisText}.`, gross: true, unter: "Weil du von Anfang an dabei bist. Du musst dafür nichts tun.", farbe: "plus" }
        : undefined,
      liste: d.funktionen.length ? { titel: "Das kann Plus", eintraege: d.funktionen.map((text) => ({ text, erledigt: true })) } : undefined,
      hoehepunkt: "keiner",
      hinweis: d.gruenderBisText ? undefined : ["Wie du Plus danach weiter nutzt, steht auf deiner Plan-Seite.", "plus"],
      knopf: ["Meinen Plan ansehen", d.url],
      linkZeigen: false,
      abmelden: d.abmeldenUrl,
      abmeldenText: "Hinweise zum Plan abbestellen",
      grund: "Du bekommst diese Mail einmal, weil du Prepped in der Startphase nutzt.",
    }),
    startphaseEndetEn(d),
  );
}

/* ---------------------------- Antworten & Rückmeldungen ---------------------------- */

/** Antwort auf Feedback in der App (lib/feedback.ts) */
export function mailFeedbackAntwort(d: { name: string; text: string; antwort: string; url: string }): MailInhalt {
  const kurz = d.text.length > 300 ? `${d.text.slice(0, 300)} …` : d.text;
  return mitEn(
    mailBauen({
      betreff: "Wir haben dein Feedback gelesen",
      vorschau: d.antwort.slice(0, 120),
      ueberzeile: "Feedback",
      titel: "Danke fürs Feedback!",
      absaetze: [`Hallo ${roh(d.name)}, hier ist unsere Antwort.`],
      zitat: kurz ? { label: "Du hast geschrieben", text: roh(kurz) } : undefined,
      nachricht: { label: "Unsere Antwort", text: roh(d.antwort) },
      knopf: ["Zum Postfach", d.url],
      linkZeigen: false,
      grund: "Du bekommst diese Mail, weil du in Prepped Feedback geschickt hast.",
    }),
    feedbackAntwortEn(d),
  );
}

/** Antwort aufs Kontaktformular (ohne Account, lib/feedback.ts) */
export function mailKontaktAntwort(d: { name: string; text: string; antwort: string }): MailInhalt {
  const kurz = d.text.length > 300 ? `${d.text.slice(0, 300)} …` : d.text;
  return mitEn(
    mailBauen({
      betreff: "Antwort auf deine Nachricht an Prepped",
      vorschau: d.antwort.slice(0, 120),
      ueberzeile: "Kontakt",
      titel: "Danke für deine Nachricht.",
      absaetze: [`Hallo ${roh(d.name)}, hier ist unsere Antwort. Wenn noch etwas offen ist: einfach auf diese Mail antworten.`],
      zitat: kurz ? { label: "Du hast geschrieben", text: roh(kurz) } : undefined,
      nachricht: { label: "Unsere Antwort", text: roh(d.antwort) },
      grund: "Du bekommst diese Mail, weil du uns über das Kontaktformular auf der Website von Prepped geschrieben hast.",
    }),
    kontaktAntwortEn(d),
  );
}

/** Ergebnis einer Fehlermeldung (lib/meldungen.ts) */
export function mailMeldungAntwort(d: { name: string; text: string; status: "ausgeblendet" | "erledigt" | "abgelehnt"; antwort: string; url: string }): MailInhalt {
  const kurz = d.text.length > 300 ? `${d.text.slice(0, 300)} …` : d.text;
  const titel = { erledigt: "Gut gesehen. Ist korrigiert.", ausgeblendet: "Danke! Die Seite ist ausgeblendet.", abgelehnt: "Danke fürs Melden." }[d.status];
  const satz = {
    erledigt: "wir haben uns die Stelle angesehen und korrigiert. Danke fürs Melden!",
    ausgeblendet: "wir haben die Seite ausgeblendet, bis sie überarbeitet ist.",
    abgelehnt: "wir haben uns die Stelle angesehen und lassen sie so. Warum, steht unten.",
  }[d.status];
  return mitEn(
    mailBauen({
      betreff: "Zu deinem gemeldeten Fehler",
      vorschau: d.antwort.slice(0, 120),
      ueberzeile: "Fehler gemeldet",
      titel,
      absaetze: [`Hallo ${roh(d.name)}, ${satz}`],
      zitat: kurz ? { label: "Du hast gemeldet", text: roh(kurz) } : undefined,
      nachricht: { label: "Begründung", text: roh(d.antwort) },
      knopf: ["Zum Postfach", d.url],
      linkZeigen: false,
      grund: "Du bekommst diese Mail, weil du in Prepped einen Fehler gemeldet hast.",
    }),
    meldungAntwortEn(d),
  );
}

/**
 * Kinderschutz (DSA Art. 17, lib/meldungen.ts): Entscheidung zu einer Meldung über eine Person, eine Gruppe oder einen
 * Gruppeninhalt. rolle „meldend“: an die Person, die gemeldet hat; „betroffen“: an die Person, deren Inhalt entfernt wurde
 * (ohne zu sagen, wer gemeldet hat). was = kurz, worum es ging (z. B. „die Datei „Mitschrift.pdf““).
 */
export function mailMeldungEntscheidung(d: {
  name: string;
  rolle: "meldend" | "betroffen";
  was: string;
  status: "ausgeblendet" | "erledigt" | "abgelehnt";
  antwort: string;
  url: string;
}): MailInhalt {
  const betroffen = d.rolle === "betroffen";
  const satz = betroffen
    ? `wir haben ${roh(d.was)} nach einer Meldung geprüft und entfernt. Warum, steht unten. Wenn du findest, dass das falsch ist, antworte einfach auf diese Mail.`
    : {
        ausgeblendet: `danke für deine Meldung zu ${roh(d.was)}. Wir haben es geprüft und entfernt.`,
        erledigt: `danke für deine Meldung zu ${roh(d.was)}. Wir haben es geprüft und uns darum gekümmert.`,
        abgelehnt: `danke für deine Meldung zu ${roh(d.was)}. Wir haben es geprüft und nichts entfernt. Warum, steht unten.`,
      }[d.status];
  const satzEn = betroffen
    ? `after a report we checked ${roh(d.was)} and removed it. The reason is below. If you think this is wrong, just reply to this email.`
    : {
        ausgeblendet: `thanks for your report about ${roh(d.was)}. We checked it and removed it.`,
        erledigt: `thanks for your report about ${roh(d.was)}. We checked it and took care of it.`,
        abgelehnt: `thanks for your report about ${roh(d.was)}. We checked it and didn't remove anything. The reason is below.`,
      }[d.status];
  return mitEn(
    mailBauen({
      betreff: betroffen ? "Wir haben etwas von dir entfernt" : "Zu deiner Meldung",
      vorschau: d.antwort.slice(0, 120),
      ueberzeile: betroffen ? "Entscheidung" : "Meldung",
      titel: betroffen ? "Etwas von dir wurde entfernt." : "Danke fürs Melden.",
      absaetze: [`Hallo ${roh(d.name)}, ${satz}`],
      nachricht: d.antwort ? { label: "Begründung", text: roh(d.antwort) } : undefined,
      knopf: ["Zum Postfach", d.url],
      linkZeigen: false,
      grund: betroffen ? "Du bekommst diese Mail, weil wir nach einer Meldung etwas von dir entfernt haben." : "Du bekommst diese Mail, weil du in Prepped etwas gemeldet hast.",
    }),
    {
      sprache: "en",
      betreff: betroffen ? "We removed something of yours" : "About your report",
      vorschau: d.antwort.slice(0, 120),
      ueberzeile: betroffen ? "Decision" : "Report",
      titel: betroffen ? "Something of yours was removed." : "Thanks for reporting.",
      absaetze: [`Hi ${roh(d.name)}, ${satzEn}`],
      nachricht: d.antwort ? { label: "Reason", text: roh(d.antwort) } : undefined,
      knopf: ["Go to inbox", d.url],
      linkZeigen: false,
      grund: betroffen ? "You're getting this email because we removed something of yours after a report." : "You're getting this email because you reported something in Prepped.",
    },
  );
}

/** Einreichung angenommen / nicht übernommen (lib/einreichungen.ts) */
export function mailEinreichungEntschieden(d: { name: string; dateiname: string; angenommen: boolean; antwort: string; url: string }): MailInhalt {
  return mitEn(
    mailBauen({
      betreff: d.angenommen ? `„${d.dateiname}“ ist angenommen – danke!` : `„${d.dateiname}“ wurde diesmal nicht übernommen`,
      vorschau: d.angenommen ? "Daraus kann jetzt Lernstoff für alle werden." : d.antwort ? "Mit einer kurzen Nachricht von deiner Lehrkraft." : "Deine Lehrkraft hat sich die Datei angesehen.",
      ueberzeile: "Einreichung",
      titel: d.angenommen ? "Angenommen. Danke dir!" : "Diesmal nicht übernommen.",
      absaetze: [
        d.angenommen
          ? `Hallo ${roh(d.name)}, deine Lehrkraft hat „${roh(d.dateiname)}“ übernommen. Daraus kann jetzt Lernstoff für die ganze Klasse werden.`
          : `Hallo ${roh(d.name)}, deine Lehrkraft hat sich „${roh(d.dateiname)}“ angesehen und nicht übernommen.`,
      ],
      hinweis: d.antwort ? [`**Nachricht:** ${roh(d.antwort)}`, d.angenommen ? "erfolg" : "info", "chat"] : undefined,
      knopf: ["Meine Uploads", d.url],
      linkZeigen: false,
    }),
    einreichungEntschiedenEn(d),
  );
}

/** Mail an Lehrkräfte eines Kurses (Einreichung, Stoff-Wunsch – lib/einreichungen.ts anKursLehrkraefte) */
export function mailAnLehrkraft(d: {
  name: string;
  betreff: string;
  ueberzeile: string;
  titel: string;
  absaetze: string[];
  fakten?: [string, string][];
  zitat?: string;
  knopf: [string, string];
  /** englische Fassung (Empfänger mit Englisch); ohne: nur Deutsch */
  en?: AnLehrkraftEn;
}): MailInhalt {
  const de = mailBauen({
    betreff: d.betreff,
    vorschau: d.absaetze[0],
    ueberzeile: d.ueberzeile,
    titel: d.titel,
    absaetze: [`Hallo ${roh(d.name)}, ${d.absaetze[0]}`, ...d.absaetze.slice(1)],
    fakten: d.fakten,
    nachricht: d.zitat ? { label: "Wunsch", text: `„${roh(d.zitat)}“`, gross: true } : undefined,
    knopf: d.knopf,
    linkZeigen: false,
  });
  return d.en ? mitEn(de, anLehrkraftEn({ name: d.name, zitat: d.zitat, url: d.knopf[1], en: d.en })) : de;
}

/* ---------------------------- Bezahlen für Plus (lib/zahlung-dienst.ts) ---------------------------- */

/** Daten der Bestätigung nach dem Kauf von Plus (lib/zahlung-stripe.ts, Webhook checkout.session.completed) */
export type PlusBestaetigungDaten = {
  /** Anrede (Vorname bzw. Benutzername); bei Eltern leer */
  name: string;
  /** Eltern zahlen für ihr Kind (Sie-Form, Verwalten-Link statt Konto) */
  eltern: boolean;
  /** Vorname des Kindes (nur Eltern) */
  kind?: string;
  preis: string;
  intervall: string;
  /** Beginn, z. B. „13.12.2026“ */
  beginnText: string;
  /** bezahlt bis, z. B. „13.1.2027“ */
  bisText: string | null;
  /** wann die beiden Häkchen gesetzt wurden, z. B. „13.12.2026, 14:05“ */
  zustimmungText: string;
  /** Selbst: Konto → Mitgliedschaft; Eltern: /eltern/plus/verwalten?t=… */
  url: string;
  testmodus: boolean;
  managedPayments: boolean;
};

const TESTMODUS_TEXT = "Testmodus: Es wurde kein echtes Geld abgebucht (Stripe-Testkarte).";

/**
 * Bestätigung des Kaufs auf einem dauerhaften Datenträger (FAGG § 7 Abs 3): was gekauft wurde, Preis, Laufzeit,
 * Kündigung und die Zustimmung zum sofortigen Beginn samt Verlust des Rücktrittsrechts (§ 18 Abs 1 Z 11 FAGG).
 * Selbst zahlend mit englischer Fassung; an Eltern nur Deutsch (wie die Eltern-Zustimmung).
 */
export function mailPlusBestaetigung(d: PlusBestaetigungDaten): MailInhalt {
  const sie = d.eltern;
  const wer = sie ? `Plus für ${roh(d.kind ?? "Ihr Kind")}` : "Plus";
  const verzicht = sie
    ? `Sie haben vor dem Kauf ausdrücklich verlangt, dass Plus sofort beginnt, und bestätigt, dass Sie wissen: Damit verlieren Sie Ihr Rücktrittsrecht (Widerrufsrecht) nach § 18 Abs. 1 Z 11 FAGG. Zugestimmt am ${d.zustimmungText}.`
    : `Du hast vor dem Kauf ausdrücklich verlangt, dass Plus sofort beginnt, und bestätigt, dass du weißt: Damit verlierst du dein Rücktrittsrecht (Widerrufsrecht) nach § 18 Abs. 1 Z 11 FAGG. Zugestimmt am ${d.zustimmungText}.`;
  const zahlung = d.managedPayments
    ? "Die Zahlung wickelt Stripe als Verkäufer (Merchant of Record) ab; Rechnung und Zahlungsbelege kommen von Stripe."
    : "Die Zahlung wickelt unser Zahlungsdienstleister Stripe ab; Zahlungsbelege kommen von Stripe.";
  const de = mailBauen({
    betreff: sie ? `Bestätigung: Plus für ${roh(d.kind ?? "Ihr Kind")} ist aktiv` : "Bestätigung: Plus ist aktiv",
    vorschau: `${d.preis} ${d.intervall}, jederzeit zum Ende der Laufzeit kündbar.`,
    ueberzeile: d.testmodus ? "Plus · Testmodus" : "Plus",
    titel: sie ? `Danke! ${roh(d.kind ?? "Ihr Kind")} hat jetzt Plus.` : "Danke! Du hast jetzt Plus.",
    absaetze: [
      sie
        ? `Guten Tag! Hier ist die Bestätigung Ihres Kaufs. Bitte heben Sie diese Mail auf – über den Knopf unten können Sie das Abo jederzeit verwalten (kündigen, Zahlungsmittel ändern, Belege ansehen).`
        : `Hallo ${roh(d.name)}, hier ist die Bestätigung deines Kaufs. Bitte heb diese Mail auf. Verwalten (kündigen, Karte ändern, Belege) kannst du das Abo unter „Mein Konto → Mitgliedschaft“.`,
    ],
    fakten: [
      ["Was", wer],
      ["Preis", `${d.preis} ${d.intervall} (inkl. USt.)`],
      ["Beginn", d.beginnText],
      ...(d.bisText ? ([["Bezahlt bis", d.bisText]] as [string, string][]) : []),
      ["Laufzeit", "verlängert sich automatisch; jederzeit zum Ende der laufenden Periode kündbar"],
    ],
    hoehepunkt: "fakten",
    hinweis: [d.testmodus ? `${TESTMODUS_TEXT} ${verzicht}` : verzicht, "info", "schild"],
    knopf: [sie ? "Abo verwalten" : "Meine Mitgliedschaft", d.url],
    nachsatz: sie ? `${zahlung} Der Link ist persönlich – bitte nicht weitergeben. Klappt der Knopf nicht? Diese Adresse in den Browser kopieren:` : zahlung,
    linkZeigen: sie,
    grund: sie ? "Sie bekommen diese Mail, weil Sie bei Prepped Plus für Ihr Kind gekauft haben." : "Du bekommst diese Mail, weil du bei Prepped Plus gekauft hast.",
  });
  return sie ? de : mitEn(de, plusBestaetigungEn(d));
}

/**
 * Doppelt bezahlt (lib/zahlung-stripe.ts → doppeltesAboBeenden): Die Person hatte schon ein laufendes Plus-Abo, das
 * zweite wurde sofort beendet und die Zahlung erstattet. Geht an die Person, die das zweite Abo bezahlt hat.
 */
export function mailPlusDoppelt(d: { name: string; eltern: boolean; kind?: string; erstattet: boolean; testmodus: boolean; url: string }): MailInhalt {
  const sie = d.eltern;
  const kind = roh(d.kind ?? "Ihr Kind");
  const geld = d.erstattet
    ? sie
      ? "Den Betrag haben wir Ihnen vollständig zurückerstattet. Je nach Bank dauert es ein paar Tage, bis er wieder auf Ihrem Konto ist."
      : "Den Betrag haben wir dir vollständig zurückerstattet. Je nach Bank dauert es ein paar Tage, bis er wieder da ist."
    : "Es wurde nichts abgebucht.";
  return mailBauen({
    betreff: sie ? `Plus für ${kind} war schon bezahlt – Geld zurück` : "Plus war schon bezahlt – Geld zurück",
    vorschau: sie ? "Das zweite Abo ist beendet, Plus läuft über das erste weiter." : "Das zweite Abo ist beendet, dein Plus läuft weiter.",
    ueberzeile: d.testmodus ? "Plus · Testmodus" : "Plus",
    titel: sie ? `${kind} hatte Plus schon.` : "Du hattest Plus schon.",
    absaetze: [
      sie
        ? `Guten Tag! Für ${kind} lief bereits ein Plus-Abo, als Sie bezahlt haben. Damit nichts doppelt abgebucht wird, haben wir Ihr neues Abo sofort beendet. ${geld} Plus bleibt über das bestehende Abo aktiv.`
        : `Hallo ${roh(d.name)}, für dein Konto lief schon ein Plus-Abo, als du bezahlt hast. Damit nichts doppelt abgebucht wird, haben wir das neue Abo sofort beendet. ${geld} Dein Plus läuft über das bestehende Abo weiter.`,
    ],
    hinweis: d.testmodus ? [TESTMODUS_TEXT, "info"] : undefined,
    knopf: ["Fragen? Zur Hilfe", d.url],
    linkZeigen: false,
    grund: sie ? "Sie bekommen diese Mail, weil Sie bei Prepped Plus für Ihr Kind bezahlt haben." : "Du bekommst diese Mail, weil du bei Prepped Plus bezahlt hast.",
  });
}

/**
 * Bitte an die Eltern, Plus für ihr Kind zu bezahlen (lib/zahlung-dienst.ts → elternZahlungAnfragen). Der Knopf führt
 * zur Seite /eltern/plus – bezahlt wird erst dort (Häkchen, dann Stripe-Kasse), nicht schon beim Öffnen des Links.
 */
export function mailElternPlusAnfrage(d: { kind: string; preis: string; intervall: string; funktionen: string[]; url: string; tage: number; testmodus: boolean }): MailInhalt {
  const kind = roh(d.kind);
  return mailBauen({
    betreff: `${kind} fragt: Würden Sie Prepped Plus bezahlen?`,
    vorschau: `${d.preis} ${d.intervall}, monatlich kündbar. Bezahlt wird erst auf der Seite, nicht mit dem Klick.`,
    ueberzeile: d.testmodus ? "Plus · Testmodus" : "Plus",
    titel: `${kind} möchte Prepped Plus.`,
    absaetze: [
      `Guten Tag! ${kind} lernt mit Prepped, einer Lernplattform für die Schule, und hat Sie gebeten, Plus zu bezahlen. Das Wichtigste bleibt auch ohne Plus gratis (Stoff, Lernseiten, Lernkarten). Plus schaltet zusätzliche Funktionen frei.`,
    ],
    liste: d.funktionen.length ? { titel: "Das kann Plus", eintraege: d.funktionen.map((text) => ({ text, erledigt: true })) } : undefined,
    fakten: [
      ["Preis", `${d.preis} ${d.intervall} (inkl. USt.)`],
      ["Laufzeit", "verlängert sich automatisch; jederzeit zum Ende der laufenden Periode kündbar"],
      ["Zahlung", "über Stripe (Karte u. a.) – Prepped sieht keine Kartendaten"],
    ],
    hoehepunkt: d.funktionen.length ? "liste" : "fakten",
    hinweis: d.testmodus ? [`${TESTMODUS_TEXT} Zum Ausprobieren: Karte 4242 4242 4242 4242.`, "info"] : undefined,
    knopf: ["Ansehen und entscheiden", d.url],
    nachsatz: `Bezahlt wird erst auf der Seite, nicht schon mit dem Klick. Der Link gilt ${d.tage} Tage. Wissen Sie nichts davon oder möchten Sie nicht? Dann ignorieren Sie diese Mail einfach. Klappt der Knopf nicht? Diese Adresse in den Browser kopieren:`,
    grund: "Sie bekommen diese Mail, weil Ihr Kind Ihre Adresse bei Prepped eingetragen und um Plus gebeten hat.",
  });
}
