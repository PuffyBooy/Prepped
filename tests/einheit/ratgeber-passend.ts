/**
 * Ratgeber-Karten auf der Lernseite (Schalter ratgeber_karten): Auswahl der Artikel (lib/ratgeber/passend.ts).
 *
 *   npx tsx tests/einheit/ratgeber-passend.ts
 */
import assert from "node:assert/strict";
import { fachArtikelSlug, passendeArtikel, type PassendEingabe } from "@/lib/ratgeber/passend";
import { ARTIKEL, ARTIKEL_EN } from "@/lib/ratgeber";

let fehler = 0;
function fall(name: string, f: () => void) {
  try {
    f();
    console.log("  ✓", name);
  } catch (e) {
    fehler++;
    console.log("  ✗", name, "\n   ", (e as Error).message);
  }
}
const slugs = (e: PassendEingabe) => passendeArtikel(e).map((a) => a.slug);
const stoff = { art: "stoff", slug: "stoff" };

fall("Fach-Slugs inkl. Varianten", () => {
  assert.equal(fachArtikelSlug({ slug: "mathematik" }), "mathematik");
  assert.equal(fachArtikelSlug({ slug: "mathe" }), "mathematik");
  assert.equal(fachArtikelSlug({ slug: "mathe-7b" }), "mathematik");
  assert.equal(fachArtikelSlug({ slug: "deutsch" }), "deutsch");
  assert.equal(fachArtikelSlug({ slug: "english" }), "englisch");
  assert.equal(fachArtikelSlug({ slug: "latein" }), "latein");
  assert.equal(fachArtikelSlug({ slug: "franz" }), "franzoesisch");
  assert.equal(fachArtikelSlug({ slug: "x1", name: "Französisch" }), "franzoesisch");
  assert.equal(fachArtikelSlug({ slug: "bu" }), "biologie");
  assert.equal(fachArtikelSlug({ slug: "bio" }), "biologie");
  assert.equal(fachArtikelSlug({ slug: "geschichte", name: "Geschichte" }), null);
  assert.equal(fachArtikelSlug({ slug: "physik" }), null);
});

fall("Fach-Seite ohne Prüfung: Fach-Artikel vorne, Rest allgemein", () => {
  assert.deepEqual(slugs({ fach: { slug: "mathematik" }, bereich: stoff, sprache: "de" }), ["mathematik", "schularbeit-vorbereiten", "aus-mitschrift-lernen"]);
});

fall("Schularbeit: Vorbereiten, Fach, Notenschlüssel", () => {
  assert.deepEqual(slugs({ fach: { slug: "mathe" }, pruefung: { art: "Schularbeit", titel: "1. Schularbeit" }, bereich: stoff, sprache: "de" }), [
    "schularbeit-vorbereiten",
    "mathematik",
    "notenschluessel-schularbeit",
  ]);
});

fall("Test: Vorbereiten, kein Notenschlüssel", () => {
  assert.deepEqual(slugs({ fach: { slug: "biologie" }, pruefung: { art: "Test", titel: "Zelltest" }, bereich: stoff, sprache: "de" }), ["schularbeit-vorbereiten", "biologie", "aus-mitschrift-lernen"]);
});

fall("Matura: Fach-Matura-Artikel und Lernplan", () => {
  assert.deepEqual(slugs({ fach: { slug: "mathematik" }, pruefung: { art: "Sonstiges", titel: "Zentralmatura" }, bereich: stoff, sprache: "de" }), [
    "zentralmatura-mathematik",
    "matura-lernplan",
    "mathematik",
  ]);
  assert.deepEqual(slugs({ fach: { slug: "deutsch" }, pruefung: { art: "Sonstiges", titel: "Matura Deutsch" }, sprache: "de" })[0], "deutsch-matura-textsorten");
  assert.deepEqual(slugs({ fach: { slug: "englisch" }, pruefung: { art: "Sonstiges", titel: "Matura" }, sprache: "de" })[0], "matura-englisch-writing");
  assert.deepEqual(slugs({ fach: { slug: "geschichte" }, pruefung: { art: "Sonstiges", titel: "Matura" }, sprache: "de" })[0], "matura-lernplan");
});

fall("Lernkarten und Vokabeln", () => {
  assert.ok(slugs({ fach: { slug: "geschichte" }, bereich: { art: "lernkarten", slug: "lernkarten" }, sprache: "de" }).includes("lernkarten-lernen"));
  assert.ok(slugs({ fach: { slug: "englisch" }, bereich: { art: "lernkarten", slug: "vokabeln" }, sprache: "de" }).includes("vokabeln-lernen"));
  assert.ok(slugs({ fach: { slug: "spanisch", name: "Spanisch" }, bereich: { art: "lernkarten", slug: "lernkarten" }, sprache: "de" }).includes("vokabeln-lernen"));
});

fall("Ohne Fach und Prüfung: allgemeine Tipps", () => {
  assert.deepEqual(slugs({ fach: { slug: "physik" }, bereich: stoff, sprache: "de" }), ["schularbeit-vorbereiten", "aus-mitschrift-lernen", "ki-zum-lernen"]);
});

fall("Höchstens 3, keine Doppelten, stabil, alle Artikel gibt es", () => {
  for (const sprache of ["de", "en"] as const)
    for (const fach of ["mathematik", "deutsch", "englisch", "latein", "franzoesisch", "biologie", "physik"])
      for (const pruefung of [null, { art: "Schularbeit", titel: "SA" }, { art: "Test", titel: "T" }, { art: "Sonstiges", titel: "Matura" }])
        for (const bereich of [stoff, { art: "lernkarten", slug: "lernkarten" }, { art: "uebungen", slug: "uebungen" }]) {
          const e = { fach: { slug: fach }, pruefung, bereich, sprache };
          const a = slugs(e);
          assert.ok(a.length >= 2 && a.length <= 3, `${sprache} ${fach}: ${a}`);
          assert.equal(new Set(a).size, a.length);
          assert.deepEqual(slugs(e), a);
          const liste = sprache === "de" ? ARTIKEL : ARTIKEL_EN;
          assert.ok(a.every((s) => liste.some((x) => x.slug === s)));
        }
});

fall("Englisch: Gegenstücke, keine deutschen Artikel", () => {
  assert.deepEqual(slugs({ fach: { slug: "mathematik" }, pruefung: { art: "Schularbeit", titel: "SA" }, bereich: stoff, sprache: "en" }), [
    "study-for-a-test-in-a-week",
    "notes-to-flashcards",
    "study-with-ai-without-cheating",
  ]);
  assert.equal(slugs({ fach: { slug: "englisch" }, bereich: { art: "lernkarten", slug: "vokabeln" }, sprache: "en" })[0], "learn-vocabulary-fast");
});

console.log(fehler ? `\n${fehler} fehlgeschlagen` : "\nalles ok");
process.exit(fehler ? 1 : 0);
