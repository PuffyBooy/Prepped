/**
 * Freie Bilder (lib/freie-bilder-lizenz.ts): Lizenz-Filter, Urheber-Pflicht, NASA-Credit, Suchbegriffe, Commons-Kategorien.
 *
 *   npx tsx tests/einheit/freie-bilder-lizenz.ts
 *
 * Ohne Datenbank und ohne Netz.
 */
import assert from "node:assert/strict";
import { enthaeltSperrwort, htmlZuText, kategorienGesperrt, lizenzPruefen, nasaPruefen, openverseLizenzName, sichereUrl, suchbegriffPruefen } from "@/lib/freie-bilder-lizenz";

const ok = (kurzname: string, urheber = "Max Muster", extra: Partial<Parameters<typeof lizenzPruefen>[0]> = {}) => lizenzPruefen({ kurzname, urheber, ...extra });

// 1. Erlaubt: PD, PDM, CC0, CC BY / BY-SA 2.0–4.0 (auch portiert)
for (const [k, art, kurz] of [
  ["CC BY-SA 4.0", "by-sa", "CC BY-SA 4.0"],
  ["CC BY 2.0", "by", "CC BY 2.0"],
  ["CC BY 2.5", "by", "CC BY 2.5"],
  ["CC BY-SA 3.0 de", "by-sa", "CC BY-SA 3.0"],
  ["cc-by-sa-3.0", "by-sa", "CC BY-SA 3.0"],
  ["CC0", "cc0", "CC0 1.0"],
  ["Public domain", "pd", "Public Domain"],
  ["Public Domain Mark", "pd", "Public Domain"],
  ["PD-US", "pd", "Public Domain"],
] as const) {
  const r = ok(k);
  assert.ok(r.ok, `${k} sollte erlaubt sein`);
  if (r.ok) {
    assert.equal(r.art, art, k);
    assert.equal(r.kurz, kurz, k);
    assert.match(r.url, /^https:\/\//);
  }
}

// 2. Verboten: NC, ND, GFDL allein, Fair Use, unbekannt, alte/zu neue Versionen, non-free
for (const k of ["CC BY-NC 2.0", "CC BY-NC-SA 4.0", "CC BY-ND 4.0", "GFDL", "GFDL 1.2", "Fair use", "Copyrighted", "All rights reserved", "CC BY 1.0", "CC BY-SA 5.0", "CC BY", "Unbekannt", "", "Attribution only", "ARR"])
  assert.equal(ok(k).ok, false, `${k || "(leer)"} sollte verworfen werden`);
assert.equal(ok("CC BY-SA 4.0", "Max", { nichtFrei: true }).ok, false, "NonFree");
assert.equal(ok("CC BY 4.0", "Max", { nutzung: "Creative Commons Attribution-NonCommercial" }).ok, false, "NC in UsageTerms");

// 3. Urheber: bei CC BY/BY-SA Pflicht (nicht „unknown“), bei PD darf er „unbekannt“ sein, aber nicht fehlen
assert.equal(ok("CC BY-SA 4.0", "").ok, false);
assert.equal(ok("CC BY 4.0", "Unknown author").ok, false);
assert.equal(ok("CC BY 4.0", "<a href='//commons.wikimedia.org/wiki/User:X'>X</a>").ok, true);
const pd = ok("Public domain", "Unknown");
assert.ok(pd.ok && pd.urheber === "unbekannt");
assert.equal(ok("Public domain", "").ok, false);

// 4. HTML aus den Metadaten wird Text; Lizenz-Adressen nur http(s) bekannter Stellen
assert.equal(htmlZuText('<a href="x">Hans &amp; Grete</a><br/>Wien'), "Hans & Grete Wien");
assert.equal(sichereUrl("javascript:alert(1)"), "");
assert.equal(sichereUrl("//upload.wikimedia.org/a.jpg"), "https://upload.wikimedia.org/a.jpg");
const fremd = ok("CC BY 4.0", "Max", { url: "https://boese.example/lizenz" });
assert.ok(fremd.ok && fremd.url === "https://creativecommons.org/licenses/by/4.0/");

// 5. Openverse-Namen
assert.equal(openverseLizenzName("by-sa", "4.0"), "CC BY-SA 4.0");
assert.equal(openverseLizenzName("cc0", "1.0"), "CC0");
assert.equal(openverseLizenzName("pdm", ""), "Public Domain Mark");
assert.ok(ok(openverseLizenzName("by-nc", "2.0")).ok === false);

// 6. NASA: gemeinfrei, außer Dritte haben Rechte
assert.ok(nasaPruefen({ titel: "Saturn", beschreibung: "Image of Saturn. Credit: NASA/JPL-Caltech" }).ok);
assert.equal(nasaPruefen({ titel: "Erde", beschreibung: "Credit: ESA/Hubble" }).ok, false);
assert.equal(nasaPruefen({ titel: "Start", beschreibung: "© Getty Images" }).ok, false);
assert.equal(nasaPruefen({ titel: "Crew", fotograf: "Bill Ingalls" }).ok, false);
const n = nasaPruefen({ titel: "Mond", fotograf: "NASA/Bill Ingalls" });
assert.ok(n.ok && n.urheber === "NASA/Bill Ingalls" && n.art === "pd");

// 7. Suchbegriffe und Kategorien (Kinderschutz)
assert.equal(suchbegriffPruefen("Pflanzenzelle Aufbau Schema"), null);
assert.equal(suchbegriffPruefen("Blutkreislauf Herz"), null);
assert.ok(suchbegriffPruefen("nude statue"));
assert.ok(suchbegriffPruefen("Leichen Schlachtfeld"));
assert.ok(suchbegriffPruefen("x"));
assert.ok(enthaeltSperrwort("Pornography in art"));
assert.equal(enthaeltSperrwort("Sextant"), false);
assert.ok(kategorienGesperrt("Nude women|Paintings"));
assert.ok(kategorienGesperrt("Corpses in art"));
assert.equal(kategorienGesperrt("Plant cells|Diagrams"), false);

console.log("freie-bilder-lizenz: alles ok");
