#!/usr/bin/env node
/**
 * Baut die Daten für einen Übersetzungs-Trainer (z. B. Latein).
 *
 *   node scripts/uebersetzung-bauen.mjs inhalte/latein/christen-im-roemischen-reich/uebersetzen
 *
 * Liest alle Dateien <ordner>/texte/*.json (ein Text pro Datei, Format siehe NEUES-THEMA.md),
 * prüft sie grob und schreibt:
 *   - <ordner>/texte.json      (alle Texte in einer Datei, die die Seite lädt)
 *   - in <ordner>/index.html zwischen <!-- LESETEXT:ANFANG … --> und <!-- LESETEXT:ENDE -->
 *     alle Texte am Stück mit Musterübersetzung. Das ist normaler Seitentext:
 *     So kennt der KI-Tutor die Texte und die Suche findet lateinische Wörter.
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const ordner = process.argv[2];
if (!ordner) {
  console.error("Aufruf: node scripts/uebersetzung-bauen.mjs <bereich-ordner>");
  process.exit(1);
}

const SATZZEICHEN = /^[.,;:!?„“"–\-()…]+$/;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function abstand(vorher, t) {
  if (!vorher) return "";
  if (/^[.,;:!?“)…]/.test(t)) return "";
  if (/[„(]$/.test(vorher)) return "";
  return " ";
}
function satzText(satz) {
  let s = "", vor = "";
  for (const z of satz.zeilen) for (const t of z.w) { s += abstand(vor, t.t) + t.t; vor = t.t; }
  return s;
}

const dateien = (await readdir(path.join(ordner, "texte"))).filter((d) => d.endsWith(".json"));
const texte = [];
const probleme = [];
for (const d of dateien) {
  const t = JSON.parse(await readFile(path.join(ordner, "texte", d), "utf8"));
  for (const f of ["id", "kapitel", "titel", "quelle", "saetze"]) if (!t[f]) probleme.push(`${d}: Feld ${f} fehlt`);
  t.saetze?.forEach((s, i) => {
    if (!s.de) probleme.push(`${d}: Satz ${i + 1} ohne Musterübersetzung`);
    s.zeilen?.forEach((z) => z.w?.forEach((w) => {
      if (!SATZZEICHEN.test(w.t) && (!w.l || !w.b || !w.f)) probleme.push(`${d}: Satz ${i + 1}, „${w.t}“ unvollständig`);
    }));
  });
  texte.push(t);
}
if (probleme.length) {
  console.error("Probleme:\n - " + probleme.slice(0, 30).join("\n - "));
  process.exit(1);
}
texte.sort((a, b) => String(a.kapitel).localeCompare(String(b.kapitel), "de", { numeric: true }));
await writeFile(path.join(ordner, "texte.json"), JSON.stringify(texte));

const lesetext = texte
  .map(
    (t) => `  <h3>${esc(t.kapitel)} · ${esc(t.titel)} <span class="klein leise">(${esc(t.quelle)}, ${/^\d/.test(String(t.seite)) ? "S. " : ""}${esc(t.seite)})</span></h3>
  <p class="la" lang="la">${esc(t.saetze.map(satzText).join(" "))}</p>
  <p class="de">${esc(t.saetze.map((s) => s.de).join(" "))}</p>`,
  )
  .join("\n");
const htmlDatei = path.join(ordner, "index.html");
const html = await readFile(htmlDatei, "utf8");
const neu = html.replace(/(<!-- LESETEXT:ANFANG[^>]*-->)[\s\S]*?(<!-- LESETEXT:ENDE -->)/, `$1\n${lesetext}\n$2`);
if (neu === html && !html.includes("LESETEXT:ANFANG")) console.warn("Hinweis: keine LESETEXT-Markierung in index.html gefunden.");
await writeFile(htmlDatei, neu);
const woerter = texte.reduce((n, t) => n + t.saetze.reduce((m, s) => m + s.zeilen.reduce((k, z) => k + z.w.filter((w) => !SATZZEICHEN.test(w.t)).length, 0), 0), 0);
console.log(`✓ ${texte.length} Texte, ${texte.reduce((n, t) => n + t.saetze.length, 0)} Sätze, ${woerter} Wörter → texte.json und index.html`);
