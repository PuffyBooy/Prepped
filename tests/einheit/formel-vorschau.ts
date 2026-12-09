/**
 * Formel-Vorschau beim Tippen (lib/formel-vorschau.ts): einfache Schreibweisen werden zu LaTeX, normaler Text bekommt
 * keine Vorschau (sonst flackert sie bei jedem Satz).
 *
 *   npx tsx tests/einheit/formel-vorschau.ts
 */
import assert from "node:assert/strict";
import { formelNachLatex, formelTeile } from "@/lib/formel-vorschau";

let fehler = 0;
function pruefe(beschreibung: string, f: () => void) {
  try {
    f();
  } catch (e) {
    fehler++;
    console.error(`✗ ${beschreibung}\n  ${(e as Error).message}`);
  }
}

const mitVorschau: [string, string[]][] = [
  ["x^2", ["x^{2}"]],
  ["Was ist x^2?", ["x^{2}"]],
  ["x^(n+1)", ["x^{n + 1}"]],
  ["e^-x", ["e^{-x}"]],
  ["sqrt(2)", ["\\sqrt{2}"]],
  ["wurzel(x+1)", ["\\sqrt{x + 1}"]],
  ["√2", ["\\sqrt{2}"]],
  ["1/3", ["\\frac{1}{3}"]],
  ["(a+b)/(c)", ["\\frac{a + b}{c}"]],
  ["Wie rechne ich 2x/3 + 1?", ["\\frac{2 x}{3} + 1"]],
  ["2*3", ["2 \\cdot 3"]],
  ["2,5 * 4", ["2{,}5 \\cdot 4"]],
  ["pi*r^2", ["\\pi \\cdot r^{2}"]],
  ["x <= 3", ["x \\le 3"]],
  ["x >= 3", ["x \\ge 3"]],
  ["a != b", ["a \\ne b"]],
  ["z.B. x^2 + 1", ["x^{2} + 1"]],
  ["(siehe x^2)", ["x^{2}"]],
  ["Erst x^2, dann 1/2.", ["x^{2}", "\\frac{1}{2}"]],
  ["$\\frac{1}{2}$ und so", ["\\frac{1}{2}"]],
  ["$$\\int_0^1 x\\,dx$$", ["\\int_0^1 x\\,dx"]],
];
for (const [ein, aus] of mitVorschau) pruefe(`Vorschau für „${ein}“`, () => assert.deepEqual(formelTeile(ein), aus));

const ohne = [
  "",
  "Hallo, wie geht das?",
  "Ich verstehe die Aufgabe nicht",
  "3 Äpfel",
  "Seite 12",
  "Kapitel 3 und 4",
  "und/oder",
  "12/2024",
  "10.11.",
  "x = 3",
  "Ich hab 2+3=5",
  "*wichtig*",
  "Was ist ein Integral?",
  "COVID-19",
];
for (const t of ohne) pruefe(`keine Vorschau für „${t}“`, () => assert.deepEqual(formelTeile(t), []));

pruefe("beim Tippen von „x^“ bleibt die Vorschau stehen", () => assert.equal(formelNachLatex("x^"), "x^{}"));
pruefe("sehr langer Text: keine Vorschau", () => assert.deepEqual(formelTeile("x^2 ".repeat(600)), []));
pruefe("höchstens 6 Stücke", () => assert.equal(formelTeile(Array.from({ length: 10 }, (_, i) => `x^${i} und`).join(" ")).length, 6));

if (fehler) {
  console.error(`\n${fehler} Fehler`);
  process.exit(1);
}
console.log("ok");
