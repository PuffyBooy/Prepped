/**
 * Freie Bilder (Schalter freie_bilder): die harten Regeln als reiner Code – ohne Datenbank, ohne Netz, ohne KI.
 * Lizenz und Urheber kommen IMMER aus den Metadaten der Quelle und werden hier geprüft; die KI hat dabei nichts zu sagen.
 *
 * Erlaubt: gemeinfrei (Public Domain, Public Domain Mark), CC0, CC BY und CC BY-SA in den Versionen 2.0 bis 4.0
 * (auch portierte wie „CC BY-SA 3.0 de“). Alles andere – NC, ND, GFDL allein, Fair Use, „non-free“, unbekannt, ohne
 * Urheber – fällt weg. Getestet in tests/einheit/freie-bilder-lizenz.ts.
 */

export type LizenzArt = "pd" | "cc0" | "by" | "by-sa";

export type LizenzOk = { ok: true; art: LizenzArt; kurz: string; url: string; urheber: string };
export type LizenzErgebnis = LizenzOk | { ok: false; grund: string };

/** Standard-Adressen, wenn die Quelle keine Lizenz-Adresse mitliefert */
export const LIZENZ_URL = {
  cc0: "https://creativecommons.org/publicdomain/zero/1.0/",
  pd: "https://creativecommons.org/publicdomain/mark/1.0/",
  by: (v: string) => `https://creativecommons.org/licenses/by/${v}/`,
  "by-sa": (v: string) => `https://creativecommons.org/licenses/by-sa/${v}/`,
};

/** HTML aus den Metadaten (Commons „Artist“ ist oft ein Link) zu einfachem Text, Leerzeichen zusammengefasst */
export function htmlZuText(html: string | null | undefined): string {
  return String(html ?? "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Math.min(0x10ffff, Number(n))))
    .replace(/\s+/g, " ")
    .trim();
}

/** Urheber, die eigentlich keiner sind */
const UNBEKANNT = /^(unknown|unbekannt|anonym(ous)?|n\/?a|none|-|\?|unknown author|author unknown|not provided|see (above|below|source))\.?$/i;

/** Kein brauchbarer Urheber (leer oder „unknown“)? */
export function urheberFehlt(u: string) {
  const t = u.trim();
  return !t || UNBEKANNT.test(t);
}

/** Nur http(s)-Adressen weitergeben */
export function sichereUrl(u: string | null | undefined): string {
  const t = String(u ?? "").trim();
  if (t.startsWith("//")) return `https:${t}`;
  return /^https?:\/\/[^\s"'<>]+$/i.test(t) ? t : "";
}

/**
 * Lizenz prüfen. `kurzname` wie bei Commons (LicenseShortName, z. B. „CC BY-SA 4.0“, „Public domain“, „CC0“),
 * `nutzung` = UsageTerms, `nichtFrei` = Commons „NonFree“ gesetzt. Urheber: bei CC BY/BY-SA Pflicht (echter Name),
 * bei gemeinfrei/CC0 darf er „unbekannt“ sein, aber nicht ganz fehlen.
 */
export function lizenzPruefen(d: { kurzname: string; url?: string; urheber?: string; nutzung?: string; nichtFrei?: boolean }): LizenzErgebnis {
  const kurz = htmlZuText(d.kurzname);
  const alles = `${kurz} ${htmlZuText(d.nutzung)}`.toLowerCase();
  const urheber = htmlZuText(d.urheber).slice(0, 300);
  if (d.nichtFrei) return { ok: false, grund: "nicht frei (non-free)" };
  if (!kurz) return { ok: false, grund: "keine Lizenz angegeben" };
  if (/fair[ -]?use|non[- ]?free|all rights reserved|alle rechte vorbehalten|©|copyright(ed)?\b(?! free)/.test(alles) && !/public domain|cc0|gemeinfrei/.test(alles))
    return { ok: false, grund: "urheberrechtlich geschützt / Fair Use" };
  if (/\bnc\b|non-?commercial|nicht[- ]?kommerziell/.test(alles)) return { ok: false, grund: "nicht kommerziell (NC)" };
  if (/\bnd\b|no-?deriv|keine bearbeitung/.test(alles)) return { ok: false, grund: "keine Bearbeitung (ND)" };
  const k = kurz.toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (/gfdl|gnu free documentation/.test(k) && !/\bcc\b|creative commons/.test(k)) return { ok: false, grund: "nur GFDL" };

  let art: LizenzArt | null = null;
  let version = "";
  if (/^(cc ?0|cc zero|creative commons zero)\b/.test(k)) art = "cc0";
  else if (/^(public domain|pd\b|pdm\b|gemeinfrei|no restrictions|no known copyright restrictions)/.test(k)) art = "pd";
  else {
    const m = /^(?:cc|creative commons) (?:attribution )?(by sa|by|attribution share ?alike|share ?alike)(?: ([0-9](?:\.[0-9])?))?/.exec(k);
    if (m) {
      art = /sa|share/.test(m[1]) ? "by-sa" : "by";
      version = m[2] ?? "";
    }
  }
  if (!art) return { ok: false, grund: `unbekannte Lizenz („${kurz.slice(0, 60)}“)` };
  if (art === "by" || art === "by-sa") {
    if (!/^(2(\.[05])?|3(\.0)?|4(\.0)?)$/.test(version)) return { ok: false, grund: `Version nicht erlaubt („${kurz.slice(0, 60)}“)` };
    if (!version.includes(".")) version += ".0";
    if (urheberFehlt(urheber)) return { ok: false, grund: "Urheber fehlt" };
  } else if (!urheber) return { ok: false, grund: "Urheber fehlt" };

  const urlRoh = sichereUrl(d.url);
  const url = urlRoh && /creativecommons\.org|wikimedia\.org|wikipedia\.org|nasa\.gov|si\.edu|metmuseum\.org/.test(urlRoh) ? urlRoh : art === "by" || art === "by-sa" ? LIZENZ_URL[art](version) : LIZENZ_URL[art];
  const anzeige = art === "cc0" ? "CC0 1.0" : art === "pd" ? "Public Domain" : `CC ${art === "by" ? "BY" : "BY-SA"} ${version}`;
  return { ok: true, art, kurz: anzeige, url, urheber: urheber && !urheberFehlt(urheber) ? urheber : "unbekannt" };
}

/** Openverse liefert „by-sa“ + „4.0“, „cc0“, „pdm“ … → Kurzname wie bei Commons */
export function openverseLizenzName(license: string, version: string | null | undefined): string {
  const l = String(license ?? "").toLowerCase();
  if (l === "cc0") return "CC0";
  if (l === "pdm") return "Public Domain Mark";
  return `CC ${l.toUpperCase()} ${version ?? ""}`.trim();
}

/** Lizenz-Kürzel, die wir bei Openverse überhaupt anfragen (license=…) */
export const OPENVERSE_LIZENZEN = "cc0,pdm,by,by-sa";

/**
 * Suchbegriffe, die für Kinder und Jugendliche nicht passen – dann wird gar nicht gesucht. Kurz und streng; Schulbegriffe
 * wie „Blutkreislauf“ oder „Fortpflanzung“ bleiben erlaubt.
 */
const SPERRWOERTER = [
  "porn", "porno", "sex", "sexy", "nackt", "nackte", "nude", "nudes", "naked", "nudity", "nsfw", "erotik", "erotic", "erotisch", "hentai",
  "fetisch", "fetish", "bdsm", "leiche", "leichen", "corpse", "corpses", "cadaver", "gore", "beheading", "enthauptung", "hinrichtung",
  "execution", "suicide", "selbstmord", "suizid", "lynching", "folter", "torture", "hakenkreuz", "swastika", "isis", "kkk", "bikini", "lingerie",
  "dessous", "topless", "oben ohne", "drogen", "cocaine", "kokain",
];

function normal(s: string) {
  return s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9äöüß ]+/g, " ").replace(/\s+/g, " ").trim();
}

/** null = Suchbegriff ok; sonst der Grund (für die Lehrkraft) */
export function suchbegriffPruefen(q: string): string | null {
  const n = normal(q);
  if (n.length < 2) return "Bitte gib einen Suchbegriff ein.";
  if (n.length > 120) return "Der Suchbegriff ist zu lang.";
  if (enthaeltSperrwort(q)) return "Nach diesem Begriff suchen wir keine Bilder.";
  return null;
}

/** Steht ein gesperrtes Wort im Text (Suchbegriff, Titel eines Treffers)? */
export function enthaeltSperrwort(text: string): boolean {
  const n = normal(text);
  const woerter = ` ${n} `;
  return SPERRWOERTER.some((w) => woerter.includes(` ${w} `) || (w.length >= 5 && n.split(" ").some((x) => x.startsWith(w))));
}

/** Commons-Kategorien (extmetadata „Categories“, mit | getrennt), bei denen ein Bild nicht in Frage kommt */
const GESPERRTE_KATEGORIEN = /nud(e|ity|ism)|naked|porn|sexual|sex_|erotic|genital|penis|vagin|breasts?\b|nipple|corpse|dead_bod|cadaver|human_remains|gore|execution|lynching|beheading|suicide|swastika|nazi_symbol|hate_symbol|hentai|fetish|bdsm|lingerie|topless|graphic_violence|injur(y|ies)_photo|wounds?\b|blood_on/i;

export function kategorienGesperrt(kategorien: string | null | undefined): boolean {
  return GESPERRTE_KATEGORIEN.test(String(kategorien ?? "").replace(/\s+/g, "_"));
}

/**
 * NASA Image and Video Library: Bilder der NASA sind gemeinfrei – außer ein Dritter hält die Rechte (Credit/Copyright).
 * Nennen Fotograf, zweiter Urheber oder Beschreibung jemand anderen als die NASA (oder „©“/„Copyright“), fällt das Bild weg.
 */
export function nasaPruefen(d: { titel?: string; beschreibung?: string; fotograf?: string; zweiterUrheber?: string; center?: string }): LizenzErgebnis {
  const text = `${htmlZuText(d.titel)} ${htmlZuText(d.beschreibung)}`;
  if (/©|\(c\)|copyright|all rights reserved|getty|reuters|associated press|\bap photo\b|afp\b/i.test(text)) return { ok: false, grund: "Rechte bei Dritten (Copyright)" };
  const credit = /(?:image |photo )?credit[s]?\s*:\s*([^\n.;]{2,120})/i.exec(text);
  if (credit && !/^\s*nasa\b/i.test(credit[1])) return { ok: false, grund: `Credit nennt Dritte („${credit[1].trim().slice(0, 60)}“)` };
  const personen = [d.fotograf, d.zweiterUrheber].map((x) => htmlZuText(x)).filter(Boolean);
  for (const p of personen) if (!/\bnasa\b/i.test(p)) return { ok: false, grund: `Urheber ist nicht die NASA („${p.slice(0, 60)}“)` };
  const urheber = personen[0] || "NASA";
  return { ok: true, art: "pd", kurz: "Public Domain (NASA)", url: "https://www.nasa.gov/nasa-brand-center/images-and-media/", urheber };
}

/** Bildtypen, die wir holen (SVG nur als PNG-Vorschau der Quelle) */
export const ERLAUBTE_MIME = ["image/jpeg", "image/png", "image/webp", "image/svg+xml"];
