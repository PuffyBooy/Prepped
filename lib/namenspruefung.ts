/**
 * Namenscheck: Benutzernamen und Vor-/Nachnamen, die nicht auf eine Lernplattform für Schüler:innen passen –
 * Beleidigungen, Sexuelles, Hass und Rassismus, NS-Codes, Gewalt, Drogen und Namen, die nach Admin, Lehrkraft oder
 * Prepped-Team klingen. Reine Funktionen ohne Datenbank (laufen am Server und im Browser, Test: tests/einheit/namenspruefung.ts).
 *
 * So wird verglichen (für Name UND Wortliste gleich, damit beide Seiten zusammenpassen):
 *   1. klein, ä→ae/ä→a (beide Formen), ß→ss, Akzente weg (é→e)
 *   2. Leetspeak: 0→o, 1→i/l, 3→e, 4→a, 5→s, 7→t, 8→b, 9→g, @→a, $→s, !→i, |→l, €→e
 *   3. gleich klingend: ph→f, ck→k, c→k, q→k, y→i
 *   4. Punkt, Unterstrich, Bindestrich, Leerzeichen weg (a.r.s.c.h = arsch) und eine Form ohne Ziffern
 *   5. doppelte Buchstaben zusammen (fiiick → fik), zusätzlich ohne Zusammenziehen
 *
 * Zwei Arten von Einträgen:
 *   TEIL – trifft auch mitten im Namen (lena.arschloch, xxfickxx). Harmlose Wörter, in denen so ein Teil steckt
 *          (Marschall, Torpedo, Schwarzenegger …), stehen in HARMLOS und werden vorher herausgenommen.
 *   GANZ – nur als ganzer Name oder ganzes Wortstück (zwischen . _ - Leerzeichen und Ziffern): „ass“ sperrt the_ass
 *          und ass99, aber nicht klasse oder passwort.
 *
 * Bei Vor-/Nachnamen (echte Namen!) zählen nur ganze Wörter, keine Rollen und es gibt Ausnahmen für echte
 * Familiennamen (Fick, Depp, Dick …) – siehe klarnameUnpassend.
 */

export type NamensGrund = "rolle" | "beleidigung" | "sexuell" | "hass" | "extremismus" | "gewalt" | "drogen";
export type NamensTreffer = { grund: NamensGrund; wort: string; text: string };

export const NAMENS_GRUND_NAME: Record<NamensGrund, string> = {
  rolle: "Rolle (Admin/Lehrkraft/Team)",
  beleidigung: "Beleidigung",
  sexuell: "Sexuell",
  hass: "Hass/Rassismus",
  extremismus: "Extremismus/NS",
  gewalt: "Gewalt",
  drogen: "Drogen",
};

export const ROLLE_TEXT = "Namen wie „admin“, „lehrer“ oder „prepped“ sind für das Team und Lehrkräfte reserviert. Nimm bitte einen anderen.";
export const UNPASSEND_TEXT = "Dieser Name passt leider nicht zu Prepped. Nimm bitte einen anderen.";
export const KLARNAME_TEXT =
  "Bitte gib deinen echten Namen ein. Falls das wirklich dein Name ist, schreib uns kurz über „Feedback“ – wir schalten ihn frei.";

type Liste = { teil?: string[]; ganz?: string[] };

const LISTEN: Record<NamensGrund, Liste> = {
  rolle: {
    teil: [
      "admin",
      "administrator",
      "lehrer",
      "lehrkraft",
      "prepped",
      "support",
      "moderator",
      "direktor",
      "direktion",
      "schulleit",
      "sekretariat",
      "offiziell",
      "official",
      "teacher",
      "sacrecoeur",
      "kundendienst",
      "betreiber",
      "bildungsdirektion",
      "ministerium",
      "polizei",
      "police",
      "professor",
    ],
    ganz: [
      "mod",
      "mods",
      "root",
      "system",
      "sysop",
      "staff",
      "owner",
      "hilfe",
      "help",
      "login",
      "konto",
      "profil",
      "preise",
      "matura",
      "gruppen",
      "schule",
      "team",
      "null",
      "undefined",
      "anonym",
      "anonymous",
      "prof",
      "kontakt",
      "datenschutz",
      "impressum",
    ],
  },
  beleidigung: {
    teil: [
      "arsch",
      "oasch",
      "fick",
      "fikk",
      "fiken",
      "fotze",
      "hure",
      "huso",
      "nutte",
      "wichs",
      "wixer",
      "wixxer",
      "schlampe",
      "missgeburt",
      "spast",
      "spacko",
      "behindert",
      "scheiss",
      "scheis",
      "pisser",
      "bastard",
      "arschloch",
      "idiot",
      "trottel",
      "kacke",
      "opfer",
      "gschissn",
      "beidl",
      "fuck",
      "fuk",
      "bitch",
      "biatch",
      "shit",
      "cunt",
      "asshole",
      "arsehole",
      "dumbass",
      "jackass",
      "bigass",
      "wanker",
      "motherf",
      "bullshit",
      "bollocks",
      "loser",
      "dummkopf",
      "hurensohn",
      // Türkisch (häufig an Wiener Schulen)
      "orospu",
      "siktir",
      "sikerim",
      "sikeyim",
      "aminakoy",
      "aminakoi",
      "amina koy",
      "dalyarak",
      "pezevenk",
      "kahpe",
      "serefsiz",
      "yavsak",
      "kaltak",
      "amcik",
      "gotveren",
      // Bosnisch/Kroatisch/Serbisch, Polnisch
      "picka",
      "pizda",
      "jebem",
      "jebote",
      "jebiga",
      "jebac",
      "kurva",
      "kurwa",
      "govno",
      "sranje",
      "pederu",
      "pierdol",
      "spierdal",
      // Arabisch
      "sharmuta",
      "sharmouta",
      "kussomak",
      "kusomak",
    ],
    ganz: ["sau", "depp", "dick", "dicks", "cock", "ass", "arse", "fut", "twat", "fck", "fik", "stfu", "kurac", "yarak", "yarrak", "amk", "sik", "ibne", "peder", "chuj", "debil", "kreten", "gavat"],
  },
  sexuell: {
    teil: [
      "porno",
      "porn",
      "penis",
      "vagina",
      "sexy",
      "titten",
      "boobs",
      "dildo",
      "orgasm",
      "masturb",
      "blowjob",
      "hentai",
      "nackt",
      "nudes",
      "horny",
      "erotik",
      "erotic",
      "fetisch",
      "fetish",
      "onlyfans",
      "xxx",
      "sperma",
      "vibrator",
      "bordell",
      "stripper",
      "pussy",
      "pussi",
      "milf",
      "pedo",
      "paedo",
      "paedophil",
      "kinderporn",
      "vergewaltig",
      "rapist",
      "schwanz",
      "muschi",
      "bumsen",
      "puff",
      "slut",
      "whore",
      "sexsklav",
      "deepthroat",
      "analsex",
      "cumshot",
    ],
    ganz: ["sex", "sexx", "tits", "titty", "anal", "cum", "nude", "rape", "hoe", "hoes", "bums", "ficki", "geil", "geiler", "milfs"],
  },
  hass: {
    teil: [
      "neger",
      "nigger",
      "nigga",
      "nigg",
      "kanake",
      "kanacke",
      "zigeuner",
      "schlitzauge",
      "kameltreiber",
      "judensau",
      "judenschwein",
      "schwuchtel",
      "faggot",
      "tranny",
      "untermensch",
      "siptar",
      "shiptar",
      "spasti",
      "retard",
      "mongo",
      "kuffar",
      "kartoffelfresser",
      "kopftuchmaedchen",
      "islamist",
      "auslaender raus",
      "auslaenderraus",
      "ausländerraus",
      "whitepower",
      "whitepride",
    ],
    ganz: ["fag", "fags", "homo", "transe", "jew", "kkk"],
  },
  extremismus: {
    teil: [
      "hitler",
      "heilhitl",
      "siegheil",
      "sieg heil",
      "goebbels",
      "himmler",
      "nsdap",
      "neonazi",
      "naziboy",
      "nazigirl",
      "nazischwein",
      "grammarnazi",
      "1488",
      "14words",
      "hh88",
      "ss88",
      "88hh",
      "combat18",
      "auschwitz",
      "holocaust",
      "gaskammer",
      "zyklonb",
      "reichsbuerger",
      "reichsbürger",
      "kukluxklan",
      "alqaida",
      "dschihad",
      "jihad",
      "taliban",
      "hamas",
      "hisbollah",
      "terrorist",
      "fuehrer",
      "führer",
      "swastika",
      "hakenkreuz",
      "ustasa",
      "ustase",
      "waffenss",
      "volksgemeinschaft",
      "endsieg",
    ],
    ganz: ["nazi", "nazis", "isis", "c18", "nsu", "sieg", "arier", "aryan"],
  },
  gewalt: {
    teil: [
      "amok",
      "schoolshoot",
      "schoolshooter",
      "schulmassaker",
      "massaker",
      "killyourself",
      "kysnow",
      "toetedich",
      "tötedich",
      "selbstmord",
      "suizid",
      "suicide",
      "abschlachten",
      "mörder",
      "moerder",
      "murderer",
      "bombenleger",
      "kinderschaender",
      "kinderschänder",
    ],
    ganz: ["kys", "murder", "mord"],
  },
  drogen: {
    teil: ["kokain", "cocain", "cocaine", "crystalmeth", "drogendealer", "methhead", "kiffer", "crackhead"],
    ganz: ["koks", "heroin", "meth", "weed", "drugs", "ecstasy", "mdma", "lsd"],
  },
};

/** Harmlose Wörter, in denen ein TEIL steckt – werden vor der Prüfung aus dem Namen genommen */
const HARMLOS = [
  // Fehlalarme aus einer großen Wortliste (de/en/tr/bks/it/fr/es)
  "brochure",
  "embouchure",
  "sehitler",
  "sandwich",
  "tapisser",
  "traffick",
  "grafick",
  "grafik",
  "hurrem",
  "huerrem",
  "stepenis",
  "cuenta",
  // arsch
  "marsch",
  "barsch",
  "harsch",
  "darsch",
  // opfer
  "kopfer",
  "topfer",
  "dopfer",
  "stopfer",
  "sopfer",
  "hopfer",
  "opferkerze",
  // pedo
  "torpedo",
  "pedometer",
  "pedologie",
  "speedo",
  // neger / nigg
  "schwarzenegger",
  "negeri",
  "niggli",
  // hure
  "churer",
  "arthur",
  // puff
  "puffer",
  "puffy",
  "puffin",
  "puffbohne",
  // shit
  "shitake",
  "shiitake",
  // cunt
  "scunthorpe",
  // spast / pisser / sexy
  "gaspast",
  "essexy",
  // mongo
  "mongoose",
  "mongolei",
  "mongolia",
  "mongodb",
  // arier
  "parier",
  "barier",
  "barriere",
  "karier",
  "karriere",
  "warier",
  "ariergarde",
  "variieren",
  "arieren",
  // hamas
  "hamast",
  // muschi
  "muschel",
  // schwanz (Schwanzer, Familienname) – nur mit Endung erlaubt
  "schwanzer",
  // idiot
  "idiotensicher",
  // massaker? keine Ausnahme
  // amok
  "amokka",
  // kacke
  "kackerla",
  // loser
  "closer",
  "kloser",
  // admin (Familienname Badminton …)
  "badminton",
  // professor ok, lehrer: Lehrerkind ist gewollt gesperrt
  // porn
  "pornic",
  // fick (Ortsname Fickmühlen? sehr selten)
  // betreiber
  // ministerium
  // titten? keine
  // horny
  "thorny",
  // nackt
  // xxx
  // erotik
  // fuk / fuck
  "fukushima",
  "fukuoka",
  // arsch in Namen
  "warschau",
  "barschel",
];

const KLARNAME_AUSNAHMEN = new Set(["peder", "debil", "sik", "gavat", "kreten", "fick", "fik", "fikk", "fiken", "depp", "dick", "dicks", "cock", "sau", "neger", "puff", "fut", "koks", "joint", "mord", "hoe", "homo", "jew", "sa", "ss", "ns", "hh", "bums", "info", "dumm", "arier", "killer", "transe", "crack", "noob", "spast", "geil", "bomb", "bombe", "kill", "fag", "isis"]);

/* ------------------------------------------------------------------ */
/* Normalisieren                                                       */
/* ------------------------------------------------------------------ */

const LEET_FEST: Record<string, string> = { "0": "o", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b", "9": "g", "@": "a", $: "s", "!": "i", "|": "l", "€": "e" };

/** Grundform: klein, ß→ss, Akzente weg (ä/ö/ü bleiben hier noch, siehe umlaute) */
function grund(s: string): string {
  // ı (türkisch, Yıldız) und İ vorher auf i, sonst fällt der Buchstabe bei den Akzenten weg
  return s.replace(/İ/g, "i").toLowerCase().replace(/ı/g, "i").replace(/ß/g, "ss");
}

/** ä → ae und ä → a als zwei Formen, danach Akzente (é, ñ …) weg */
function umlaute(s: string): string[] {
  const ohneAkzent = (t: string) => t.normalize("NFKD").replace(/[̀-ͯ]/g, "");
  const ae = s.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue");
  const a = s.replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u");
  return [...new Set([ohneAkzent(ae), ohneAkzent(a)])];
}

/** Leetspeak zurück in Buchstaben; „1“ als i und als l */
function entleeten(s: string): string[] {
  const fest = s.replace(/[0345789@$!|€]/g, (z) => LEET_FEST[z] ?? z);
  return [...new Set([fest.replace(/1/g, "i"), fest.replace(/1/g, "l")])];
}

/** gleich klingende Schreibweisen zusammen: phuck = fuck, fikk = fick, nigga = niga, hentay = hentai */
function klang(s: string): string {
  return s.replace(/ph/g, "f").replace(/ck/g, "k").replace(/c/g, "k").replace(/q/g, "k").replace(/y/g, "i");
}

/** doppelte Buchstaben zusammenziehen: fiiiick → fik */
function einfach(s: string): string {
  return s.replace(/(.)\1+/g, "$1");
}

const TRENNER = /[\s._\-'’,;:+*#~^"/\\()[\]{}<>=?&%]+/g;

/**
 * Alle Vergleichsformen eines Textes. Trenner bleiben als „.“ stehen (für die Wortgrenzen, siehe teilTrifft);
 * ohneTrenner() macht daraus die flache Form.
 */
function formen(text: string, mitLeet = true): string[] {
  const g = grund(text).replace(TRENNER, ".").replace(/^\.|\.$/g, "");
  const out = new Set<string>();
  for (const u of umlaute(g)) {
    const basen = mitLeet ? [u, ...entleeten(u), u.replace(/\d+/g, "")] : [u];
    for (const b of basen) {
      const k = klang(b);
      out.add(b);
      out.add(einfach(b));
      out.add(k);
      out.add(einfach(k));
    }
  }
  return [...out].filter((f) => f.replace(/\./g, ""));
}

const ohneTrenner = (s: string) => s.replace(/\./g, "");

/** Ein Listeneintrag in der Vergleichsform (flach, zusammengezogen und nicht) */
function eintragFormen(wort: string): string[] {
  // umgeschriebene Formen (klang, zusammengezogen) nur, wenn genug übrig bleibt: xxx → x, nutte → nute (minute),
  // fck → fk wären sonst überall. Die Schreibweise aus der Liste selbst gilt immer.
  const roh = new Set(umlaute(grund(wort)).map((u) => u.replace(TRENNER, "")));
  return [...new Set(formen(wort, false).map(ohneTrenner))].filter((f) => roh.has(f) || f.length >= 5);
}

/** Wortstücke: getrennt an Trennern und an Wechseln zwischen Ziffern und Buchstaben (ass99 → ass, 99) */
function stuecke(text: string): string[] {
  const g = grund(text);
  const roh = g.split(TRENNER).flatMap((t) => t.split(/(?<=\d)(?=\D)|(?<=\D)(?=\d)/));
  const out = new Set<string>();
  for (const t of roh) {
    if (!t) continue;
    for (const u of umlaute(t)) {
      for (const v of [u, ...entleeten(u)]) {
        out.add(v);
        out.add(klang(v));
        // zusammengezogen nur, wenn genug übrig bleibt (mood ≠ mod)
        const e = einfach(klang(v));
        if (e.length >= 4) out.add(e);
      }
    }
  }
  // auch der ganze Name ohne Trenner (a.s.s = ass)
  for (const f of formen(text)) {
    const flach = ohneTrenner(f);
    if (flach.length >= 4 || !/(.)\1/.test(grund(text))) out.add(flach);
  }
  return [...out].filter(Boolean);
}

type Vorbereitet = { grund: NamensGrund; wort: string; formen: string[] };

let cache: { teil: Vorbereitet[]; ganz: Vorbereitet[]; harmlos: string[] } | null = null;

function vorbereiten() {
  if (cache) return cache;
  const teil: Vorbereitet[] = [];
  const ganz: Vorbereitet[] = [];
  for (const [g, l] of Object.entries(LISTEN) as [NamensGrund, Liste][]) {
    for (const w of l.teil ?? []) teil.push({ grund: g, wort: w, formen: eintragFormen(w) });
    for (const w of l.ganz ?? []) ganz.push({ grund: g, wort: w, formen: eintragFormen(w) });
  }
  // längere harmlose Wörter zuerst herausnehmen
  const harmlos = [...new Set(HARMLOS.flatMap((h) => eintragFormen(h)))].sort((a, b) => b.length - a.length);
  cache = { teil, ganz, harmlos };
  return cache;
}

type Flach = { text: string; anfang: Set<number>; ende: Set<number> };

/**
 * Flache Form mit gemerkten Wortgrenzen; harmlose Wörter werden durch „_“ gleicher Länge ersetzt (Stellen bleiben).
 */
function flachMachen(form: string, harmlos: string[]): Flach {
  const anfang = new Set<number>([0]);
  const ende = new Set<number>();
  let text = "";
  for (const z of form) {
    if (z === ".") {
      ende.add(text.length);
      anfang.add(text.length);
    } else text += z;
  }
  ende.add(text.length);
  for (const h of harmlos) {
    let i = text.indexOf(h);
    while (i >= 0) {
      text = text.slice(0, i) + "_".repeat(h.length) + text.slice(i + h.length);
      i = text.indexOf(h, i + h.length);
    }
  }
  return { text, anfang, ende };
}

/**
 * Steckt das Wort in der flachen Form? Innerhalb eines Wortstücks immer; über Trenner hinweg nur, wenn der Treffer an
 * einer Wortgrenze beginnt oder endet (a.r.s.c.h, ar.sch ja – lars.chen, arthur.eder nein).
 */
function teilTrifft(f: Flach, wort: string): boolean {
  let i = f.text.indexOf(wort);
  while (i >= 0) {
    const e = i + wort.length;
    let quer = false;
    for (const a of f.anfang) if (a > i && a < e) quer = true;
    if (!quer || f.anfang.has(i) || f.ende.has(e)) return true;
    i = f.text.indexOf(wort, i + 1);
  }
  return false;
}

/** Reihenfolge, wenn mehrere passen: das Schwerste zuerst */
const RANG: NamensGrund[] = ["extremismus", "hass", "sexuell", "gewalt", "beleidigung", "drogen", "rolle"];

function treffer(grundArt: NamensGrund, wort: string, klarname = false): NamensTreffer {
  return { grund: grundArt, wort, text: klarname ? KLARNAME_TEXT : grundArt === "rolle" ? ROLLE_TEXT : UNPASSEND_TEXT };
}

function schwerster(liste: NamensTreffer[]): NamensTreffer | null {
  if (!liste.length) return null;
  return [...liste].sort((a, b) => RANG.indexOf(a.grund) - RANG.indexOf(b.grund))[0];
}

/**
 * Passt dieser Benutzername nicht? Treffer mit Grund und freundlichem Text, sonst null.
 * Gilt für neue Namen (Registrieren, „Fast fertig“, Umbenennen) und für den Admin-Check bestehender Konten.
 */
export function benutzernameUnpassend(name: string): NamensTreffer | null {
  const n = String(name ?? "").trim();
  if (!n) return null;
  const { teil, ganz, harmlos } = vorbereiten();
  const gefunden: NamensTreffer[] = [];
  const fs = formen(n).map((f) => flachMachen(f, harmlos));
  for (const e of teil) if (e.formen.some((w) => fs.some((f) => teilTrifft(f, w)))) gefunden.push(treffer(e.grund, e.wort));
  const st = new Set(stuecke(n));
  for (const e of ganz) if (e.formen.some((w) => st.has(w))) gefunden.push(treffer(e.grund, e.wort));
  return schwerster(gefunden);
}

/** Rollen, die auch als Vor-/Nachname nicht gehen („Admin Prepped“) */
const KLARNAME_ROLLEN = new Set(["admin", "administrator", "moderator", "prepped", "support", "system", "team", "official", "offiziell"]);

/**
 * Passt dieser Vor- oder Nachname nicht? Strenger auf ganze Wörter (echte Namen wie „Fick“, „Lehrer“, „Dick“ gibt es),
 * dafür ohne Teilwort-Treffer außer bei eindeutigen Wörtern (Hurensohn, Arschloch …, siehe unten).
 */
export function klarnameUnpassend(teilName: string): NamensTreffer | null {
  return wortPruefung(teilName, { rollen: true, ausnahmen: KLARNAME_AUSNAHMEN, teilwoerter: KLARNAME_TEIL, klarname: true });
}

/** Ganze Wörter eines Textes in allen Vergleichsformen (Leetspeak, Umlaute, Klang; zusammengezogen ab 4 Zeichen) */
function ganzeWoerter(n: string): Set<string> {
  const woerter = new Set<string>();
  for (const w of grund(n).split(TRENNER)) {
    if (!w) continue;
    for (const u of umlaute(w)) {
      for (const v of [u, ...entleeten(u)]) {
        woerter.add(v);
        woerter.add(klang(v));
        const e = einfach(klang(v));
        if (e.length >= 4) woerter.add(e);
      }
    }
  }
  return woerter;
}

type WortOptionen = { rollen: boolean; ausnahmen: Set<string>; teilwoerter: Set<string>; ohneGruende?: NamensGrund[]; klarname: boolean };

/** Prüfung auf ganze Wörter (Vor-/Nachname, Gruppennamen) plus eindeutige Teilwörter */
function wortPruefung(roh: string, o: WortOptionen): NamensTreffer | null {
  const n = String(roh ?? "").trim();
  if (!n) return null;
  const { teil, ganz, harmlos } = vorbereiten();
  const gefunden: NamensTreffer[] = [];
  const woerter = ganzeWoerter(n);
  if (o.rollen) for (const w of grund(n).split(TRENNER)) if (KLARNAME_ROLLEN.has(umlaute(w)[0])) gefunden.push(treffer("rolle", w, o.klarname));
  // ganzes Wort trifft einen Eintrag (TEIL oder GANZ), außer Ausnahmen
  for (const e of [...teil, ...ganz]) {
    if (e.grund === "rolle" || o.ausnahmen.has(e.wort) || o.ohneGruende?.includes(e.grund)) continue;
    if (e.formen.some((f) => woerter.has(f))) gefunden.push(treffer(e.grund, e.wort, o.klarname));
  }
  // eindeutige Teilwörter auch mitten im Wort („Lenahurensohn“) – ohne harmlose Wörter
  const fs = formen(n).map((f) => flachMachen(f, harmlos));
  for (const e of teil) {
    if (!o.teilwoerter.has(e.wort)) continue;
    if (e.formen.some((w) => fs.some((f) => teilTrifft(f, w)))) gefunden.push(treffer(e.grund, e.wort, o.klarname));
  }
  return schwerster(gefunden);
}

/**
 * Sachbegriffe, die in Gruppennamen erlaubt sind (Holocaust-Referat, Sexualkunde, Drogenprävention, Hitler und der
 * Zweite Weltkrieg). Parolen und Codes (Sieg Heil, 1488, White Power) bleiben gesperrt.
 */
const GRUPPE_SACHBEGRIFFE = new Set([
  "hitler",
  "nazi",
  "nazis",
  "neonazi",
  "holocaust",
  "auschwitz",
  "gaskammer",
  "nsdap",
  "goebbels",
  "himmler",
  "fuehrer",
  "führer",
  "hakenkreuz",
  "swastika",
  "taliban",
  "hamas",
  "hisbollah",
  "alqaida",
  "isis",
  "jihad",
  "dschihad",
  "terrorist",
  "nsu",
  "ustasa",
  "ustase",
  "reichsbuerger",
  "reichsbürger",
  "kukluxklan",
  "kkk",
  "volksgemeinschaft",
  "arier",
  "aryan",
  "islamist",
  "sex",
  "penis",
  "vagina",
  "sperma",
  "orgasm",
  "masturb",
  "homo",
  "anal",
  "nackt",
  "erotik",
  "rape",
  "vergewaltig",
  "pedo",
  "paedo",
  "paedophil",
  "bordell",
  "puff",
  "loser",
  "opfer",
  "idiot",
  "dumm",
  "behindert",
  "zigeuner",
  "neger",
]);

/** Teilwörter, die auch in Gruppennamen mitten im Wort zählen */
const GRUPPE_TEIL = new Set(["hurensohn", "arschloch", "fotze", "wichs", "nigger", "nigga", "heilhitl", "siegheil", "1488", "schwuchtel", "judensau", "fuck", "motherf", "bitch", "porno", "onlyfans", "hentai", "orospu", "siktir", "aminakoy", "pizda", "jebem"]);

/**
 * Passt dieser Gruppenname nicht? Nur ganze Wörter (Sachbegriffe wie „Holocaust-Referat“, „Sexualkunde“, „Bio SS 2026“
 * gehen), Gewalt- und Drogen-Wörter zählen hier nicht (Referate darüber), Rollen auch nicht.
 */
export function gruppennameUnpassend(name: string): NamensTreffer | null {
  const t = wortPruefung(name, { rollen: false, ausnahmen: GRUPPE_SACHBEGRIFFE, teilwoerter: GRUPPE_TEIL, ohneGruende: ["gewalt", "drogen"], klarname: false });
  return t ? { ...t, text: "Dieser Gruppenname passt leider nicht zu Prepped. Nimm bitte einen anderen." } : null;
}

/** Teilwörter, die in keinem echten Namen vorkommen – gelten bei Vor-/Nachnamen auch mitten im Wort */
const KLARNAME_TEIL = new Set([
  "orospu",
  "siktir",
  "aminakoy",
  "pizda",
  "jebem",
  "hurensohn",
  "arschloch",
  "fotze",
  "wichs",
  "nigger",
  "nigga",
  "hitler",
  "heilhitl",
  "siegheil",
  "1488",
  "schwuchtel",
  "judensau",
  "kanake",
  "porno",
  "fuck",
  "motherf",
  "bitch",
  "penis",
  "vagina",
  "missgeburt",
  "nsdap",
  "neonazi",
  "hentai",
  "onlyfans",
  "vergewaltig",
]);

/** Für die Hinweise im Formular (Browser): nur der Text oder null */
export function benutzernameHinweis(name: string): string | null {
  return benutzernameUnpassend(name)?.text ?? null;
}

/** Vor- und Nachname zusammen prüfen (Registrieren, „Fast fertig“, Konto): Fehlertext oder null */
export function klarnameFehler(vorname: string, nachname: string): string | null {
  return klarnameUnpassend(vorname)?.text ?? klarnameUnpassend(nachname)?.text ?? null;
}
