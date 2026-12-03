/**
 * Schulsuche im Speicher: alle Schulen (~2.500) werden einmal mit `suchIndex` vorbereitet, danach sucht
 * `schulenFinden` ohne Datenbank in wenigen Millisekunden.
 *
 *   – Normalisierung beidseitig gleich (`suchNormal`): Akzente, Umlaute (ü = ue = u), ß, „St.“ = Sankt,
 *     „…str.“ = „…straße“.
 *   – Jedes Anfragewort muss irgendwo passen (UND). Passarten: exakt > Abkürzung/Synonym > Wortanfang > Teilwort
 *     > Tippfehler. Zahlen nie fehlertolerant, Schulkennzahl und Kurz-ID nur exakt.
 *   – Wiener Bezirke: der Aufrufer füllt `bezirk`, z. B. `bezirk: "18. Bezirk Währing"` (siehe `wienBezirk`). Dann
 *     finden „wien 18“, „18. bezirk“ und „währing“ die Schule; „1180“ passt ohnehin über `plz`.
 *
 * Ohne „server-only“ und ohne Datenbank, damit Skripte und Tests die Datei benutzen können.
 */

/** Text für den Vergleich: klein, ohne Akzente, Umlaut-Umschreibungen gefaltet, nur [a-z0-9] und einzelne Leerzeichen */
export function suchNormal(text: string): string {
  const flach = text
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    // verlustbehaftet, aber beidseitig gleich: Müller = Mueller = Muller, Cœur = Coeur = Cour
    .replace(/ae/g, "a")
    .replace(/oe/g, "o")
    .replace(/ue/g, "u")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  if (!flach) return "";
  return flach
    .split(" ")
    .map((w) => (w === "st" ? "sankt" : w === "str" ? "strasse" : w.endsWith("str") ? `${w}asse` : w))
    .join(" ");
}

export type SuchSchule = {
  id: number;
  name: string;
  ort: string;
  plz: string;
  strasse: string;
  bundesland: string;
  /** Freitext, den der Aufrufer füllt – für Wien z. B. „18. Bezirk Währing“ */
  bezirk?: string;
  skz: string | null;
  kurzId?: string | null;
  schultyp: string;
  schulart: string;
  /** kleiner = wichtiger (0 offiziell, 1 benutzt, 2 Verzeichnis); nur bei Punktgleichstand */
  rang: number;
};

/** Felder in der Reihenfolge der Kennzahlen unten */
const F_NAME = 0,
  F_ORT = 1,
  F_PLZ = 2,
  F_STRASSE = 3,
  F_BUNDESLAND = 4,
  F_BEZIRK = 5,
  F_SCHULART = 6,
  F_SKZ = 7,
  F_KURZID = 8;
const GEWICHT = [3, 2, 2, 1.5, 1, 1.5, 1, 3, 3];

/** Passarten (größer = besser) und ihre Punkte */
const A_TIPPFEHLER = 1,
  A_TEIL = 2,
  A_PRAEFIX = 3,
  A_SYNONYM = 4,
  A_EXAKT = 5;
const PUNKTE = [0, 2, 4, 7, 9, 10];

/** Gleichwertige Begriffe (Abkürzungen); Einträge werden mit `suchNormal` normalisiert */
const GLEICHWERTIGE: Record<string, string[]> = {
  gym: ["gymnasium", "gym", "bg", "brg", "borg", "bgrg", "bgbrg", "org", "realgymnasium", "oberstufenrealgymnasium"],
  ms: ["mittelschule", "ms", "nms", "neue mittelschule"],
  hak: ["handelsakademie", "hak"],
  has: ["handelsschule", "has"],
  htl: ["htl", "htbla", "htblva", "höhere technische lehranstalt", "höhere technische bundeslehranstalt"],
  hlw: ["hlw", "höhere lehranstalt für wirtschaftliche berufe", "höhere bundeslehranstalt für wirtschaftliche berufe"],
  bafep: ["bafep", "bildungsanstalt für elementarpädagogik", "bildungsanstalt elementarpädagogik"],
};
/** Einwort-Begriff → Schlüssel */
const SYN_WORT = new Map<string, string[]>();
/** Mehrwort-Begriffe (längste zuerst) */
const SYN_PHRASEN: { woerter: string[]; schluessel: string }[] = [];
for (const [schluessel, liste] of Object.entries(GLEICHWERTIGE)) {
  for (const eintrag of liste) {
    const woerter = suchNormal(eintrag).split(" ");
    if (woerter.length === 1) SYN_WORT.set(woerter[0], [...(SYN_WORT.get(woerter[0]) ?? []), schluessel]);
    else SYN_PHRASEN.push({ woerter, schluessel });
  }
}
SYN_PHRASEN.sort((a, b) => b.woerter.length - a.woerter.length);

/** Kanonische Synonym-Wörter eines Namens: „~gym“ für „BRG“, „Bundesrealgymnasium“, „Gymnasium“ … */
function synonymeIn(woerter: string[]): string[] {
  const s = new Set<string>();
  for (const w of woerter) {
    for (const k of SYN_WORT.get(w) ?? []) s.add(k);
    // Zusammensetzungen: „privatgymnasium“, „sportmittelschule“, „bundeshandelsakademie“
    for (const [begriff, ks] of SYN_WORT) if (begriff.length >= 6 && w.length > begriff.length && w.endsWith(begriff)) for (const k of ks) s.add(k);
  }
  for (const p of SYN_PHRASEN) {
    for (let i = 0; i + p.woerter.length <= woerter.length; i++) {
      if (p.woerter.every((w, j) => woerter[i + j] === w)) s.add(p.schluessel);
    }
  }
  return [...s].map((k) => `~${k}`);
}

export type SuchIndexDaten = {
  schulen: SuchSchule[];
  /** alle vorkommenden Wörter (einmal) */
  vokabel: string[];
  /** pro Schule: Wort-Nummern und das Feld, in dem das Wort steht (gleich lang) */
  woerter: Int32Array[];
  felder: Uint8Array[];
};

const ZAHL = /^\d+$/;
const kollator = new Intl.Collator("de");

/** Bereitet die Schulen einmal für schnelle Suchen vor */
export function suchIndex(schulen: SuchSchule[]): SuchIndexDaten {
  const vokabel: string[] = [];
  const nummer = new Map<string, number>();
  const nr = (w: string): number => {
    let n = nummer.get(w);
    if (n === undefined) {
      n = vokabel.length;
      vokabel.push(w);
      nummer.set(w, n);
    }
    return n;
  };
  const woerter: Int32Array[] = [];
  const felder: Uint8Array[] = [];
  for (const s of schulen) {
    const ids: number[] = [];
    const fs: number[] = [];
    const dazu = (feld: number, liste: string[]) => {
      for (const w of liste) if (w) {
        ids.push(nr(w));
        fs.push(feld);
      }
    };
    const teile = (t: string | null | undefined) => (t ? suchNormal(t).split(" ") : []);
    const name = teile(s.name);
    const schulart = teile(s.schulart);
    dazu(F_NAME, name);
    dazu(F_NAME, synonymeIn(name));
    dazu(F_ORT, teile(s.ort));
    dazu(F_PLZ, teile(s.plz));
    dazu(F_STRASSE, teile(s.strasse));
    dazu(F_BUNDESLAND, teile(s.bundesland));
    dazu(F_BEZIRK, teile(s.bezirk));
    dazu(F_SCHULART, schulart);
    dazu(F_SCHULART, synonymeIn(schulart));
    if (s.skz) dazu(F_SKZ, [s.skz.replace(/\D/g, "")]);
    if (s.kurzId) dazu(F_KURZID, [kurzIdNormal(s.kurzId)]);
    woerter.push(Int32Array.from(ids));
    felder.push(Uint8Array.from(fs));
  }
  return { schulen, vokabel, woerter, felder };
}

/** Kurz-ID „S-AB12CD“ → „ab12cd“ (Groß/klein und „S-“ egal) */
function kurzIdNormal(k: string): string {
  return suchNormal(k.replace(/^\s*s-/i, "")).replace(/ /g, "");
}

/** Damerau-Levenshtein (eingeschränkt, „optimal string alignment“) mit Abbruch über `grenze` */
function abstand(a: string, b: string, grenze: number): number {
  const m = a.length,
    n = b.length;
  if (Math.abs(m - n) > grenze) return grenze + 1;
  let vorvor = new Array<number>(n + 1).fill(0);
  let vor = Array.from({ length: n + 1 }, (_, j) => j);
  let jetzt = new Array<number>(n + 1).fill(0);
  for (let i = 1; i <= m; i++) {
    jetzt[0] = i;
    let zeilenMin = i;
    for (let j = 1; j <= n; j++) {
      const kosten = a[i - 1] === b[j - 1] ? 0 : 1;
      let d = Math.min(vor[j] + 1, jetzt[j - 1] + 1, vor[j - 1] + kosten);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, vorvor[j - 2] + 1);
      jetzt[j] = d;
      if (d < zeilenMin) zeilenMin = d;
    }
    if (zeilenMin > grenze) return grenze + 1;
    [vorvor, vor, jetzt] = [vor, jetzt, vorvor];
  }
  return vor[n];
}

/** Ein Anfragebegriff: normales Wort (mit möglichen Synonym-Schlüsseln) oder nur Synonym (aus einer Mehrwort-Phrase) */
type Begriff = { wort: string | null; synonyme: string[] };

/** Wörter, die allein nichts unterscheiden; werden ignoriert, solange andere Wörter bleiben */
const FUELLWOERTER = new Set(["der", "die", "das", "und", "in", "im", "am", "an", "fur", "von", "zu", "bei", "bezirk"]);

function begriffeAus(q: string): Begriff[] {
  // Kurz-ID mit Vorsilbe: „S-AB12CD“ → „AB12CD“
  const roh = suchNormal(q.replace(/(^|[\s,;])s-(?=[a-z0-9]{4,}(?![a-z0-9]))/gi, "$1"));
  if (roh.length < 2) return [];
  let woerter = roh.split(" ").filter((w) => w.length > 1 || ZAHL.test(w));
  const ohneFuell = woerter.filter((w) => !FUELLWOERTER.has(w));
  if (ohneFuell.length) woerter = ohneFuell;
  const begriffe: Begriff[] = [];
  for (let i = 0; i < woerter.length; ) {
    const p = SYN_PHRASEN.find((p) => p.woerter.every((w, j) => woerter[i + j] === w));
    if (p) {
      begriffe.push({ wort: null, synonyme: [`~${p.schluessel}`] });
      i += p.woerter.length;
    } else {
      begriffe.push({ wort: woerter[i], synonyme: (SYN_WORT.get(woerter[i]) ?? []).map((k) => `~${k}`) });
      i++;
    }
  }
  return begriffe.slice(0, 8);
}

/** Passart je Vokabel-Wort für einen Anfragebegriff (0 = passt nicht) */
function passarten(vokabel: string[], b: Begriff): Uint8Array {
  const art = new Uint8Array(vokabel.length);
  const q = b.wort;
  const zahl = q !== null && ZAHL.test(q);
  const fehler = q === null || zahl ? 0 : q.length >= 8 ? 2 : q.length >= 4 ? 1 : 0;
  for (let i = 0; i < vokabel.length; i++) {
    const w = vokabel[i];
    if (w.charCodeAt(0) === 126 /* ~ */) {
      if (b.synonyme.includes(w)) art[i] = A_SYNONYM;
      continue;
    }
    if (q === null) continue;
    if (w === q) art[i] = A_EXAKT;
    else if (w.startsWith(q) && (zahl || q.length >= 2)) art[i] = A_PRAEFIX;
    else if (zahl) continue;
    else if (q.length >= 3 && w.includes(q)) art[i] = A_TEIL;
    else if (fehler && !ZAHL.test(w)) {
      // ganzes Wort oder gleich langer Anfang (halb getippt)
      if (abstand(q, w, fehler) <= fehler) art[i] = A_TIPPFEHLER;
      else if (w.length > q.length) {
        for (const l of [q.length, q.length + 1, q.length - 1]) {
          if (l < w.length && l >= 3 && abstand(q, w.slice(0, l), fehler) <= fehler) {
            art[i] = A_TIPPFEHLER;
            break;
          }
        }
      }
    }
  }
  return art;
}

/** Erlaubte Passart je Feld: Schulkennzahl und Kurz-ID nur exakt, PLZ exakt oder Wortanfang */
function erlaubt(feld: number, art: number): boolean {
  if (feld === F_SKZ || feld === F_KURZID) return art === A_EXAKT;
  if (feld === F_PLZ) return art === A_EXAKT || art === A_PRAEFIX;
  return true;
}

/**
 * Sucht Schulen. Jedes Anfragewort muss passen; sortiert nach: ohne Tippfehler vor mit Tippfehler, Punkte absteigend,
 * `rang` aufsteigend, Name. Höchstens `grenze` Treffer.
 */
export function schulenFinden(index: SuchIndexDaten, q: string, grenze: number): SuchSchule[] {
  const begriffe = begriffeAus(q);
  if (!begriffe.length || grenze <= 0) return [];
  const arten = begriffe.map((b) => passarten(index.vokabel, b));
  const treffer: { s: SuchSchule; punkte: number; tippfehler: boolean }[] = [];
  for (let n = 0; n < index.schulen.length; n++) {
    const ids = index.woerter[n];
    const fs = index.felder[n];
    let summe = 0;
    let tippfehler = false;
    let passt = true;
    for (const art of arten) {
      let besteSauber = 0;
      let besteTipp = 0;
      for (let k = 0; k < ids.length; k++) {
        const a = art[ids[k]];
        if (!a || !erlaubt(fs[k], a)) continue;
        const p = PUNKTE[a] * GEWICHT[fs[k]];
        if (a === A_TIPPFEHLER) {
          if (p > besteTipp) besteTipp = p;
        } else if (p > besteSauber) besteSauber = p;
      }
      if (besteSauber) summe += besteSauber;
      else if (besteTipp) {
        summe += besteTipp;
        tippfehler = true;
      } else {
        passt = false;
        break;
      }
    }
    if (passt) treffer.push({ s: index.schulen[n], punkte: summe, tippfehler });
  }
  treffer.sort(
    (a, b) =>
      Number(a.tippfehler) - Number(b.tippfehler) ||
      b.punkte - a.punkte ||
      a.s.rang - b.s.rang ||
      kollator.compare(a.s.name, b.s.name),
  );
  return treffer.slice(0, grenze).map((t) => t.s);
}

const WIEN_BEZIRKE = [
  "Innere Stadt",
  "Leopoldstadt",
  "Landstraße",
  "Wieden",
  "Margareten",
  "Mariahilf",
  "Neubau",
  "Josefstadt",
  "Alsergrund",
  "Favoriten",
  "Simmering",
  "Meidling",
  "Hietzing",
  "Penzing",
  "Rudolfsheim-Fünfhaus",
  "Ottakring",
  "Hernals",
  "Währing",
  "Döbling",
  "Brigittenau",
  "Floridsdorf",
  "Donaustadt",
  "Liesing",
];

/** Wiener Bezirk zur PLZ 1XX0 (1010 … 1230), sonst null */
export function wienBezirk(plz: string): { nummer: number; name: string } | null {
  const m = /^1(\d\d)0$/.exec(plz.trim());
  if (!m) return null;
  const nummer = Number(m[1]);
  return nummer >= 1 && nummer <= 23 ? { nummer, name: WIEN_BEZIRKE[nummer - 1] } : null;
}

/** PLZ aus der Wiener Gemeindekennziffer 9BB01 (90101 … 92301): „91801“ → „1180“, sonst null */
export function wienPlzAusGemeinde(gmnr: string): string | null {
  const m = /^9(\d\d)01$/.exec(gmnr.trim());
  if (!m) return null;
  const nummer = Number(m[1]);
  return nummer >= 1 && nummer <= 23 ? `1${m[1]}0` : null;
}
