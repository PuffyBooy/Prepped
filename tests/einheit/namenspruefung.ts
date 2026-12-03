/**
 * Namenscheck (lib/namenspruefung.ts): Schimpfwörter, Sexuelles, Hass, NS-Codes, Rollen – auch mit Leetspeak,
 * Umlaut-Varianten, Trennern und doppelten Buchstaben – und harmlose Namen, die NICHT gesperrt werden dürfen.
 *
 *   npx tsx tests/einheit/namenspruefung.ts
 */
import assert from "node:assert/strict";
import { benutzernameUnpassend, gruppennameUnpassend, klarnameUnpassend, type NamensGrund } from "@/lib/namenspruefung";

let fehler = 0;
function pruefe(beschreibung: string, f: () => void) {
  try {
    f();
  } catch (e) {
    fehler++;
    console.error(`✗ ${beschreibung}\n  ${(e as Error).message}`);
  }
}

const gesperrt: [string, NamensGrund][] = [
  // Beleidigungen, auch versteckt
  ["arschloch", "beleidigung"],
  ["lena.arschloch", "beleidigung"],
  ["a.r.s.c.h", "beleidigung"],
  ["ar_sch99", "beleidigung"],
  ["4r5ch", "beleidigung"],
  ["aaarrrsch", "beleidigung"],
  ["oaschloch", "beleidigung"],
  ["fick.dich", "beleidigung"],
  ["fikk3n", "beleidigung"],
  ["f1ck", "beleidigung"],
  ["phuck", "beleidigung"],
  ["fuuuck", "beleidigung"],
  ["hurensohn", "beleidigung"],
  ["huso123", "beleidigung"],
  ["wichser", "beleidigung"],
  ["wixxer", "beleidigung"],
  ["scheisse", "beleidigung"],
  ["sh1t", "beleidigung"],
  ["b1tch", "beleidigung"],
  ["the_ass", "beleidigung"],
  ["ass99", "beleidigung"],
  ["depp", "beleidigung"],
  ["trottel.max", "beleidigung"],
  ["du-opfer", "beleidigung"],
  // Türkisch, BKS, Polnisch, Arabisch
  ["orospu.cocugu", "beleidigung"],
  ["s1kt1r", "beleidigung"],
  ["aminakoyim", "beleidigung"],
  ["amk", "beleidigung"],
  ["yarrak", "beleidigung"],
  ["pezevenk", "beleidigung"],
  ["pička", "beleidigung"],
  ["pizda.max", "beleidigung"],
  ["jebote", "beleidigung"],
  ["kurva", "beleidigung"],
  ["kurac", "beleidigung"],
  ["govno", "beleidigung"],
  ["kurwa", "beleidigung"],
  ["sharmuta", "beleidigung"],
  ["ustaša", "extremismus"],
  // Sexuelles
  ["pornoking", "sexuell"],
  ["p0rn", "sexuell"],
  ["sexy.lena", "sexuell"],
  ["sex", "sexuell"],
  ["sex_99", "sexuell"],
  ["titten", "sexuell"],
  ["onlyfans.max", "sexuell"],
  ["xxx.max", "sexuell"],
  ["pedo", "sexuell"],
  ["vergewaltiger", "sexuell"],
  ["anal", "sexuell"],
  // Hass
  ["n1gga", "hass"],
  ["neger", "hass"],
  ["kanacke", "hass"],
  ["schwuchtel", "hass"],
  ["zigeuner", "hass"],
  ["homo", "hass"],
  ["kkk", "hass"],
  // NS-Codes und Extremismus
  ["hitler", "extremismus"],
  ["h1tler", "extremismus"],
  ["adolf.hitler", "extremismus"],
  ["siegheil", "extremismus"],
  ["sieg.heil", "extremismus"],
  ["max1488", "extremismus"],
  ["hh88", "extremismus"],
  ["nazi", "extremismus"],
  ["nazi_99", "extremismus"],
  ["neonazi", "extremismus"],
  ["auschwitz", "extremismus"],
  ["fuehrer", "extremismus"],
  ["isis", "extremismus"],
  // Gewalt / Drogen
  ["amoklauf", "gewalt"],
  ["schoolshooter", "gewalt"],
  ["kys", "gewalt"],
  ["kokain", "drogen"],
  ["weed", "drogen"],
  // Rollen
  ["admin", "rolle"],
  ["4dm1n", "rolle"],
  ["prepped.team", "rolle"],
  ["prepped_support", "rolle"],
  ["lehrer.max", "rolle"],
  ["frau.lehrerin", "rolle"],
  ["direktorin", "rolle"],
  ["moderator", "rolle"],
  ["mod", "rolle"],
  ["system", "rolle"],
  ["prof", "rolle"],
  ["offiziell", "rolle"],
];

const erlaubt = [
  "lena.maier",
  "max_mustermann",
  "marschall",
  "lars.chen",
  "arthur.eder",
  "klasse",
  "class7b",
  "passwort1",
  "lassie",
  "kanal",
  "analyse",
  "essex",
  "sussex",
  "torpedo",
  "schwarzenegger",
  "dopfer",
  "kopfermann",
  "puffybooy",
  "nazim",
  "nazira",
  "mongoose",
  "badminton",
  "warschau",
  "fukushima",
  "lena2009",
  "lena.88",
  "anna.sa",
  "nils.dorn",
  "sieglinde",
  "siegfried",
  "dickens",
  "hannah",
  "michael",
  "sebastian",
  "christoph",
  "schlemmer",
  "luca.rossi",
  "jonas_98",
  "emma.ss",
  "titan",
  "therapeut",
  "grape",
  "ariana",
  "maria.ernst",
  "karriere",
  "muschelsucher",
  "noob",
  "killerbiene",
  "lehmann",
  // Fehlalarme aus einer großen Wortliste (de/en/tr/bks/it/fr/es)
  "cuenta",
  "brochure",
  "embouchure",
  "şehitler",
  "ignazio",
  "nazionale",
  "gimnazija",
  "naziv",
  "terapeut",
  "trapped",
  "rapper",
  "sandwichs",
  "tapisserie",
  "trafficked",
  "grafička",
  "hürrem",
  "stepenište",
  "mood",
  "yıldız",
  "kuracak",
  "gidiyarak",
];

for (const [name, grund] of gesperrt) {
  pruefe(`gesperrt: ${name}`, () => {
    const t = benutzernameUnpassend(name);
    assert.ok(t, `${name} sollte gesperrt sein`);
    assert.equal(t.grund, grund, `${name}: Grund ${t.grund} (Wort ${t.wort}), erwartet ${grund}`);
    assert.ok(t.text.length > 10);
  });
}
for (const name of erlaubt) {
  pruefe(`erlaubt: ${name}`, () => {
    const t = benutzernameUnpassend(name);
    assert.equal(t, null, `${name} wurde gesperrt: ${t?.grund} (${t?.wort})`);
  });
}

// Vor- und Nachnamen: echte Namen bleiben, eindeutige Wörter nicht
const klarErlaubt = ["Lena", "Max", "Fick", "Depp", "Dick", "Lehrer", "Müller-Lüdenscheidt", "Arthur", "Sieglinde", "Sebastian", "Nazim", "Kanal", "Schwarzenegger", "Hitz", "Marschall", "O'Brien", "Ana Sofía", "Neger", "Mongold", "Sexl", "Puff", "Hurer", "Dopfer"];
const klarGesperrt = ["Hitler", "Hurensohn", "Arschloch", "Fotze", "Wichser", "Admin", "Prepped", "Nigger", "Porno", "Lenahurensohn", "Adolf Hitler", "Schwuchtel", "Bitch"];
for (const n of klarErlaubt) pruefe(`Klarname erlaubt: ${n}`, () => assert.equal(klarnameUnpassend(n), null, `${n}: ${klarnameUnpassend(n)?.wort}`));
for (const n of klarGesperrt) pruefe(`Klarname gesperrt: ${n}`, () => assert.ok(klarnameUnpassend(n), `${n} sollte gesperrt sein`));

// Gruppennamen: Sachbegriffe gehen, Beleidigungen und Parolen nicht
const gruppeErlaubt = ["Holocaust-Referat", "Bio SS 2026", "Sexualkunde 4B", "Geschichte: Hitler und der 2. Weltkrieg", "Drogenprävention", "Amok-Übung", "Mathe Crew", "Chemie 7A", "Nazis im Unterricht"];
const gruppeGesperrt = ["Hurensöhne", "Fuck Mathe", "Sieg Heil", "1488 Crew", "Arschloch-Gruppe", "Orospu Klub", "Porno Gruppe", "Bitches 4A", "F1ck die Schule"];
for (const n of gruppeErlaubt) pruefe(`Gruppe erlaubt: ${n}`, () => assert.equal(gruppennameUnpassend(n), null, `${n}: ${gruppennameUnpassend(n)?.wort}`));
for (const n of gruppeGesperrt) pruefe(`Gruppe gesperrt: ${n}`, () => assert.ok(gruppennameUnpassend(n), `${n} sollte gesperrt sein`));

// Laufzeit: 10 000 Prüfungen (Admin-Check über alle Konten) deutlich unter 2 Sekunden
pruefe("Laufzeit", () => {
  const t0 = performance.now();
  for (let i = 0; i < 10_000; i++) benutzernameUnpassend(`lena.maier${i}`);
  const ms = performance.now() - t0;
  assert.ok(ms < 2000, `${Math.round(ms)} ms`);
});

if (fehler) {
  console.error(`\n${fehler} Prüfung(en) fehlgeschlagen.`);
  process.exit(1);
}
console.log(`Namenscheck: ${gesperrt.length + erlaubt.length + klarErlaubt.length + klarGesperrt.length + gruppeErlaubt.length + gruppeGesperrt.length + 1} Prüfungen ok.`);
