#!/usr/bin/env node
// Welche Browser-Tests muss die CI für eine Änderung laufen lassen? (ohne zusätzliche Pakete, nur Node)
//
//   node tests/e2e/auswahl.mjs --basis <commit> --kopf <commit>   geänderte Dateien aus „git diff basis...kopf“
//   node tests/e2e/auswahl.mjs --dateien lib/x.ts app/y/page.tsx   zum Ausprobieren mit einer festen Liste
//   node tests/e2e/auswahl.mjs --alle "Grund"                      alle Tests (Push auf main, Label „alle-tests“ …)
//   node tests/e2e/auswahl.mjs --teil 2/4 7 8 9 …                  nur die Nummern von Teil 2 von 4 ausgeben (für lauf.sh)
//
// So wird entschieden (Einzelheiten bei den Regeln unten):
//   - nur Doku und Dateien, die die laufende App nicht benutzt (*.md, docs/, demo/, Server-Skripte …) → keine Browser-Tests
//   - geänderter Test tests/e2e/pNN.js → dieser Test
//   - Code → einfacher Import-Graph: von der Datei aufwärts bis zu den Seiten und Routen unter app/, deren Adresse
//     (z. B. /admin/kurse) → alle Tests, in deren Quelltext diese Adresse vorkommt
//   - Sicherheitsnetz → ALLE Tests: Pakete, Migrationen, Next-/TS-Einstellungen, proxy.ts, instrumentation, Test-Server,
//     alles, was das Root-Layout, proxy.ts oder instrumentation (auch über Umwege) importieren, Dateien, die über 40 %
//     der Tests treffen würden, und Code, der keiner Seite zugeordnet werden kann (im Zweifel lieber alle)
//
// In GitHub Actions schreibt es nach $GITHUB_OUTPUT: noetig (true/false), nummern ("7 8 …"), anzahl (Teile),
// teile (JSON-Liste für die Matrix) – und eine lesbare Begründung nach $GITHUB_STEP_SUMMARY.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HIER = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HIER, "../..");
const MAX_TEILE = 4;
const SEKUNDEN_PRO_TEIL = 240; // so viele Sekunden Tests pro Teil, bevor sich ein weiterer Teil lohnt
const UNBEKANNT_SEKUNDEN = 30;
const ANTEIL_ALLE = 0.4; // trifft eine Datei mehr Tests als das, laufen gleich alle

// ---------- Laufzeiten und Teile ----------

function dauerLesen() {
  try { return JSON.parse(fs.readFileSync(path.join(HIER, "dauer.json"), "utf8")); } catch { return {}; }
}
const DAUER = dauerLesen();
const sekunden = (n) => (typeof DAUER["p" + n] === "number" ? DAUER["p" + n] : UNBEKANNT_SEKUNDEN);

/** Verteilt die Nummern auf n Teile: längste zuerst in den jeweils kürzesten Teil; in jedem Teil aufsteigend. */
export function verteilen(nummern, n) {
  const teile = Array.from({ length: n }, () => ({ summe: 0, nummern: [] }));
  const sortiert = [...new Set(nummern.map(Number))].sort((a, b) => sekunden(b) - sekunden(a) || a - b);
  for (const nr of sortiert) {
    const ziel = teile.reduce((min, t) => (t.summe < min.summe ? t : min), teile[0]);
    ziel.nummern.push(nr);
    ziel.summe += sekunden(nr);
  }
  for (const t of teile) t.nummern.sort((a, b) => a - b);
  return teile;
}

function alleTests() {
  return fs.readdirSync(HIER).map((d) => /^p(\d+)\.js$/.exec(d)?.[1]).filter(Boolean).map(Number).sort((a, b) => a - b);
}

// ---------- Regeln für einzelne Dateien ----------

/** Diese Dateien betreffen alle Tests (Umgebung, Datenbank, Test-Server, Grundgerüst der App). */
const ALLE_MUSTER = [
  [/^package(-lock)?\.json$/, "Pakete"],
  [/^drizzle\//, "Datenbank-Migration"],
  [/^drizzle\.config\./, "Datenbank-Einstellungen"],
  [/^next\.config\./, "Next.js-Einstellungen"],
  [/^proxy\.ts$/, "proxy.ts (läuft vor jeder Anfrage)"],
  [/^instrumentation/, "instrumentation (Serverstart)"],
  [/^messen-node\.ts$/, "Messung beim Serverstart"],
  [/^tsconfig/, "TypeScript-Einstellungen"],
  [/^Dockerfile$/, "Dockerfile"],
  [/^tests\/e2e\/(lauf\.sh|mock\.js|eleven\.js|smtp\.js|auswahl\.mjs)$/, "Test-Werkzeug"],
  [/^tests\/e2e\/basis\//, "Grunddaten der Tests"],
  [/^\.github\/workflows\/tests\.yml$/, "CI-Ablauf der Tests"],
  [/^scripts\/migrate\.ts$/, "Migrationen einspielen"],
  [/^inhalte\//, "Lerninhalte (von vielen Seiten zur Laufzeit gelesen)"],
  [/^public\//, "statische Dateien (Schriften, Service Worker …)"],
  [/^app\/globals\.css$/, "globales CSS"],
];

/** Diese Dateien benutzt die laufende App nicht → keine Browser-Tests nötig. */
const OHNE_TESTS = [
  /^inhalte\//, // nie: steht oben schon bei „alle“ (hier nur, damit *.md darin nicht durchrutscht)
  /\.md$/i,
  /^docs\//,
  /^demo\//,
  /^vorlagen\//,
  /^eingang\//,
  /^weiche\//,
  /^LICENSE/,
  /^Caddyfile$/,
  /^docker-compose[^/]*\.ya?ml$/,
  /^\.env\.example$/,
  /(^|\/)\.gitignore$/,
  /^\.dockerignore$/,
  /^eslint\.config\./, // nur Lint (eigener Job)
  /^\.github\/dependabot\.yml$/,
  /^\.github\/workflows\/(?!tests\.yml$)/,
  /^scripts\/[^/]+\.sh$/, // Server-Skripte (Installation, Backup, Updates …)
  /^scripts\/(demo-bauen|uebersetzung-bauen)\.mjs$/,
  /^scripts\/(create-admin|schluessel-wechseln)\.ts$/,
  /^tests\/e2e\/(basis-sichern\.sh|dauer\.json)$/,
];

/**
 * Feste Zuordnung zusätzlich zum Import-Graph: Dateien → Tests, die sie sicher prüfen (auch wenn der Graph sie nicht findet,
 * z. B. weil eine neue Datei noch nicht in git ist, oder weil eine geteilte Datei sonst „alle“ auslöst).
 */
const FESTE_TESTS = [
  [/^(lib\/hq\/|app\/api\/intern\/hq\/|app\/admin\/sicherheit\/|lib\/hq\/einsicht\.ts)/, [226], "HQ-Schnittstelle: Schlüssel, Lese-Routen, Aktionen, Notfall-Einsicht"],
  [/^(lib\/stoff-bau\.ts|app\/admin\/hochladen\/|app\/unterricht\/stoff\/hochladen\/|components\/StoffHochladen|components\/StoffBauKarten)/, [17, 19, 74, 75, 89], "Stoff hochladen → KI macht Themen (mit Chat)"],
  [/^(lib\/vorpruefung\.ts|lib\/schueler-upload\.ts|app\/gruppen\/\[id\]\/hochladen\/|app\/api\/material\/(hochladen|teile)\/|lib\/browser\/bild\.ts)/, [89], "Schüler-Upload in Gruppen (Vorprüfung, Gruppen-Stoff)"],
  [/^(lib\/schueler-stoff-admin\.ts|app\/admin\/schueler-stoff\/)/, [144], "Selbst bauen: Admin gibt Lernseiten von Schüler:innen frei, Postfach der Lehrkraft"],
  [/^(lib\/ki-klaeren\.ts|app\/unterricht\/stoff\/klaeren-aktionen\.ts|app\/unterricht\/stoff\/NeueSeite\.tsx)$/, [75], "Mit der KI klären, bevor sie baut"],
  [/^(lib\/kostenbremse\.ts|lib\/tutor-kontingent\.ts|app\/admin\/nutzung\/|app\/api\/zeitplan\/)/, [81], "KI-Kostenbremse (Drosselung, Admin → Nutzung)"],
  [/^(lib\/plaene-admin\.ts|app\/admin\/plaene\/)/, [80], "Admin → Pläne (Startphase, Pläne, Zuweisungen, Einlösecodes)"],
  [/^(lib\/plaene(-katalog|-mail)?\.ts|components\/(PlusAbzeichen|PlusSperre|StartphaseHinweis)\.tsx|app\/konto\/(Plan\.tsx|plan-aktionen\.ts))$/, [82], "Plus für Nutzer (Sperre, Code einlösen, Startphase-Banner)"],
  [/^(lib\/passkeys\.ts|app\/konto\/Passkeys\.tsx)$/, [88], "Passkeys (Konto, Anmelden, Admin entfernt)"],
  [/^(app\/konto\/|lib\/konto-bereiche\.ts|lib\/geraete\.ts)/, [92], "Konto neu (Übersicht, Bereiche, Code, Geräte)"],
  [/^(lib\/meldungen\.ts|app\/admin\/meldungen\/|components\/(FehlerMelden\.tsx|fehler-melden\.css)|app\/\[fach\]\/\[thema\]\/\[bereich\]\/melden-aktion\.ts)/, [90], "Fehler melden (Lernseite, Admin → Meldungen, Postfach)"],
  [/^(lib\/zahlung[^/]*\.ts|lib\/meine-daten\.ts|app\/konto\/(plan\/|bezahlen-aktionen\.ts)|app\/eltern\/plus\/|app\/api\/zahlung\/|app\/admin\/plaene\/BezahlenBereich\.tsx)/, [150, 168], "Bezahlen für Plus (Stripe-Attrappe in mock.js: Minderjährige, Doppel-Abos, Export, Löschfristen)"],
  [/^tests\/e2e\/bilder\/p114\//, [114], "Referenzbilder der Layout-Prüfung"],
  [/\.css$/, [114], "Aussehen (Layout-Regeln und Bildvergleich)"],
];

const CODE = /\.(tsx?|jsx?|mjs|cjs|mts|css)$/;
const ENDUNGEN = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".mts", ".json", ".css"];

// ---------- Import-Graph ----------

function repoDateien() {
  return execFileSync("git", ["ls-files", "-z"], { cwd: REPO, maxBuffer: 64 << 20 }).toString().split("\0").filter(Boolean)
    .filter((d) => !d.startsWith("demo/") && !d.startsWith("node_modules/"));
}

function aufloesen(von, spez, vorhanden) {
  let basis;
  if (spez.startsWith("@/")) basis = spez.slice(2);
  else if (spez.startsWith("./") || spez.startsWith("../")) basis = path.posix.join(path.posix.dirname(von), spez);
  else return null; // Paket aus node_modules
  basis = basis.split("?")[0];
  const kandidaten = [basis, ...ENDUNGEN.map((e) => basis + e), ...ENDUNGEN.map((e) => basis + "/index" + e)];
  // ESM-Stil: „./x.js“ meint „./x.ts“
  if (/\.(m?js|jsx)$/.test(basis)) { const ohne = basis.replace(/\.(m?js|jsx)$/, ""); kandidaten.push(ohne + ".ts", ohne + ".tsx", ohne + ".mts"); }
  return kandidaten.find((k) => vorhanden.has(k)) ?? null;
}

/** Was eine Datei importiert (reine Typ-Importe zählen nicht – die gibt es zur Laufzeit nicht). */
function importe(text) {
  const spez = [];
  const muster = [
    /\b(?:import|export)\s+(type\s+)?[\w*{}\s,$]*?\s*from\s*["']([^"']+)["']/g,
    /\bimport\s*["']([^"']+)["']/g,
    /\bimport\s*\(\s*(?:\/\*.*?\*\/\s*)?["']([^"']+)["']\s*\)/g,
    /\brequire\s*\(\s*["']([^"']+)["']\s*\)/g,
    /@import\s+(?:url\(\s*)?["']([^"']+)["']/g,
  ];
  for (const [i, m] of muster.entries()) {
    for (const t of text.matchAll(m)) {
      if (i === 0) { if (!t[1]) spez.push(t[2]); } else spez.push(t[1]);
    }
  }
  return spez;
}

function graphBauen() {
  const dateien = repoDateien();
  const vorhanden = new Set(dateien);
  const text = new Map();
  const nutzer = new Map(); // datei → Dateien, die sie importieren
  for (const d of dateien) {
    if (!CODE.test(d)) continue;
    let t;
    try { t = fs.readFileSync(path.join(REPO, d), "utf8"); } catch { continue; }
    text.set(d, t);
    for (const s of importe(t)) {
      const ziel = aufloesen(d, s, vorhanden);
      if (!ziel || ziel === d) continue;
      if (!nutzer.has(ziel)) nutzer.set(ziel, new Set());
      nutzer.get(ziel).add(d);
    }
  }
  return { dateien, vorhanden, text, nutzer };
}

// ---------- Seiten und Adressen ----------

const SEITEN_DATEI = /^(page|route|layout|template|loading|error|not-found|default|global-error|forbidden|unauthorized)\.(tsx?|jsx?|mdx)$/;
const META_DATEI = /^(robots|sitemap|manifest|opengraph-image|twitter-image|icon|apple-icon)\.[a-z]+$/;
const META_ADRESSE = { robots: "/robots.txt", sitemap: "/sitemap.xml", manifest: "/manifest.webmanifest" };

/** Dateien, die jede Seite betreffen: was sie (auch über Umwege) importieren → alle Tests */
const WURZELN = ["app/layout.tsx", "app/error.tsx", "app/global-error.tsx", "app/not-found.tsx", "proxy.ts",
  "instrumentation.ts", "instrumentation-node.ts", "messen-node.ts", "next.config.ts"];

function faecher() {
  try { return fs.readdirSync(path.join(REPO, "inhalte"), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name); } catch { return []; }
}

/**
 * Adresse einer Datei unter app/ (oder null, wenn sie keine Seite/Route ist).
 * Gruppen „(xyz)“ fallen weg; beim ersten [dynamischen] Teil wird abgeschnitten (dann zählt alles darunter mit).
 * Ausnahme: ein [fach] ganz vorne wird durch die Fächer aus inhalte/ ersetzt (/mathematik …).
 * Ergebnis: Liste von { adresse, darunter } – darunter = auch Unterseiten (/admin → /admin/kurse) zählen.
 */
function adressen(datei) {
  if (!datei.startsWith("app/")) return null;
  const teile = datei.split("/").slice(1);
  const name = teile.pop();
  let art;
  if (SEITEN_DATEI.test(name)) art = name.split(".")[0];
  else if (META_DATEI.test(name)) art = "meta";
  else return null;
  let darunter = !["page", "route", "meta"].includes(art);
  let pfade = [""];
  for (const t of teile) {
    if (/^\(.*\)$/.test(t) || t.startsWith("@")) continue;
    if (t.startsWith("[")) {
      if (t === "[fach]" && pfade.length === 1 && pfade[0] === "") { pfade = faecher().map((f) => "/" + f); if (!pfade.length) return []; continue; }
      darunter = true;
      break;
    }
    pfade = pfade.map((p) => p + "/" + t);
  }
  if (art === "meta") {
    const stamm = name.split(".")[0];
    pfade = pfade.map((p) => p + (META_ADRESSE[stamm] ?? "/" + stamm));
    darunter = !META_ADRESSE[stamm];
  }
  return pfade.map((adresse) => ({ adresse: adresse || "/", darunter, art }));
}

const regEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function adressMuster({ adresse, darunter }) {
  return new RegExp(`(?<![\\w-])${regEsc(adresse)}(?![\\w-${darunter ? "" : "/"}])`);
}

// ---------- Auswahl ----------

function auswaehlen(geaendert) {
  const tests = alleTests();
  const testText = new Map(tests.map((n) => [n, fs.readFileSync(path.join(HIER, `p${n}.js`), "utf8")]));
  const gewaehlt = new Map(); // nr → Set(Gründe)
  const zeilen = []; // { datei, ergebnis }
  let alle = null;
  let graph = null;
  const g = () => (graph ??= graphBauen());

  const waehle = (nr, grund) => { if (!gewaehlt.has(nr)) gewaehlt.set(nr, new Set()); gewaehlt.get(nr).add(grund); };
  const testsMit = (muster) => tests.filter((n) => muster.test(testText.get(n)));

  for (const datei of geaendert) {
    const alleRegel = ALLE_MUSTER.find(([m]) => m.test(datei));
    if (alleRegel) { zeilen.push({ datei, ergebnis: `alle – ${alleRegel[1]}` }); alle ??= `${datei} (${alleRegel[1]})`; continue; }

    const test = /^tests\/e2e\/p(\d+)\.js$/.exec(datei);
    if (test) {
      const nr = Number(test[1]);
      if (tests.includes(nr)) { waehle(nr, "Test geändert"); zeilen.push({ datei, ergebnis: `p${nr}` }); }
      else zeilen.push({ datei, ergebnis: "gelöscht – nichts" });
      continue;
    }

    if (OHNE_TESTS.some((m) => m.test(datei))) { zeilen.push({ datei, ergebnis: "keine (nicht von der App benutzt)" }); continue; }

    const fest = FESTE_TESTS.filter(([m]) => m.test(datei)).flatMap(([, nummern, grund]) => nummern.filter((n) => tests.includes(n)).map((n) => [n, grund]));
    for (const [n, grund] of fest) waehle(n, grund);

    // sonstige Dateien in tests/e2e (Testdateien, Hilfsskripte): Tests, die sie beim Namen nennen
    if (datei.startsWith("tests/e2e/") && !CODE.test(datei)) {
      if (fest.length) { zeilen.push({ datei, ergebnis: [...new Set(fest.map(([n]) => "p" + n))].join(" ") }); continue; }
      const name = path.posix.basename(datei);
      const treffer = testsMit(new RegExp(regEsc(name)));
      if (treffer.length) { treffer.forEach((n) => waehle(n, name)); zeilen.push({ datei, ergebnis: treffer.map((n) => "p" + n).join(" ") }); }
      else { zeilen.push({ datei, ergebnis: "alle – Testdatei ohne erkennbaren Nutzer" }); alle ??= datei; }
      continue;
    }

    if (!CODE.test(datei)) { zeilen.push({ datei, ergebnis: "alle – unbekannte Dateiart" }); alle ??= datei; continue; }

    const { vorhanden, nutzer, text } = g();
    if (!vorhanden.has(datei)) {
      // gelöschte Datei: wer sie importiert hat, ist mitgeändert. Nur gelöschte Seiten zählen selbst.
      const a = adressen(datei);
      if (!a) { zeilen.push({ datei, ergebnis: "gelöscht – über die geänderten Nutzer erfasst" }); continue; }
    }

    // aufwärts: alle Dateien, die (auch über Umwege) von dieser abhängen
    const erreicht = new Set([datei]);
    const offen = [datei];
    const routenGesehen = new Set();
    while (offen.length) {
      const d = offen.pop();
      for (const n of nutzer.get(d) ?? []) if (!erreicht.has(n)) { erreicht.add(n); offen.push(n); }
      // eine API-Route hängt an den Dateien, die ihre Adresse aufrufen (fetch("/api/…"), action=…)
      const a = /\/route\.[jt]sx?$/.test(d) ? adressen(d) : null;
      if (a && !routenGesehen.has(d)) {
        routenGesehen.add(d);
        for (const x of a) {
          if (x.adresse === "/") continue;
          const m = adressMuster(x);
          // nur Seiten-Code ruft Routen auf; proxy.ts & Co. nennen Adressen nur als Einstellung, lib/ meist als Link in Mails
          for (const [f, t] of text) {
            if (erreicht.has(f) || WURZELN.includes(f) || !/^(app|components)\//.test(f) || !m.test(t)) continue;
            erreicht.add(f); offen.push(f);
          }
        }
      }
    }

    const wurzel = WURZELN.find((w) => erreicht.has(w));
    if (wurzel) { zeilen.push({ datei, ergebnis: `alle – wird von ${wurzel} benutzt` }); alle ??= `${datei} (über ${wurzel})`; continue; }

    const treffer = new Map(); // nr → Grund
    const seiten = [];
    let unzuordenbar = false;
    for (const d of erreicht) {
      if (d.startsWith("tests/e2e/")) {
        // Hilfsdatei eines Tests (z. B. mail42.ts) oder ein Test selbst
        const p = /^tests\/e2e\/p(\d+)\.js$/.exec(d);
        if (p) { treffer.set(Number(p[1]), `importiert ${datei}`); continue; }
        const stamm = path.posix.basename(d).replace(/\.[^.]+$/, "");
        for (const n of testsMit(new RegExp(`(?<![\\w-])${regEsc(stamm)}(?![\\w-])`))) treffer.set(n, `über ${path.posix.basename(d)}`);
        continue;
      }
      const a = adressen(d);
      if (!a) continue;
      for (const x of a) {
        if (x.adresse === "/") { unzuordenbar = true; seiten.push("/ (Startseite)"); continue; }
        seiten.push(x.adresse + (x.darunter ? "/…" : ""));
        for (const n of testsMit(adressMuster(x))) if (!treffer.has(n)) treffer.set(n, x.adresse);
      }
    }
    // Tests, die die Datei beim Pfad nennen (z. B. p73 liest lib/stile/faecher.ts)
    for (const n of testsMit(new RegExp(regEsc(datei)))) treffer.set(n, "nennt die Datei");

    const seitenKurz = [...new Set(seiten)].sort();
    if (unzuordenbar) { zeilen.push({ datei, ergebnis: "alle – betrifft die Startseite /" }); alle ??= `${datei} (Startseite)`; continue; }
    if (!seitenKurz.length && !treffer.size && fest.length) { zeilen.push({ datei, ergebnis: fest.map(([n]) => "p" + n).join(" ") + " (feste Zuordnung)" }); continue; }
    if (!seitenKurz.length && !treffer.size) { zeilen.push({ datei, ergebnis: "alle – keiner Seite zuzuordnen" }); alle ??= `${datei} (keiner Seite zuzuordnen)`; continue; }
    if (treffer.size > ANTEIL_ALLE * tests.length) {
      zeilen.push({ datei, ergebnis: `alle – träfe ${treffer.size} von ${tests.length} Tests` }); alle ??= `${datei} (träfe über 40 % der Tests)`; continue;
    }
    for (const [n, grund] of treffer) waehle(n, grund);
    const liste = [...treffer.keys()].sort((a, b) => a - b).map((n) => "p" + n).join(" ") || "keine (kein Test ruft diese Seiten auf)";
    zeilen.push({ datei, ergebnis: liste, seiten: seitenKurz });
  }

  const nummern = alle ? tests : [...gewaehlt.keys()].filter((n) => tests.includes(n)).sort((a, b) => a - b);
  return { alle, nummern, zeilen, gewaehlt };
}

// ---------- Ausgabe ----------

function teileFuer(nummern, voll) {
  if (!nummern.length) return 0;
  if (voll) return MAX_TEILE;
  const summe = nummern.reduce((s, n) => s + sekunden(n), 0);
  return Math.max(1, Math.min(MAX_TEILE, Math.ceil(summe / SEKUNDEN_PRO_TEIL)));
}

function ausgeben({ nummern, voll, grund, zeilen = [] }) {
  const anzahl = teileFuer(nummern, voll);
  const ergebnis = {
    noetig: nummern.length > 0,
    nummern: nummern.join(" "),
    anzahl,
    teile: Array.from({ length: anzahl }, (_, i) => i + 1),
    grund,
  };
  console.log(JSON.stringify(ergebnis, null, 2));
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT,
      `noetig=${ergebnis.noetig}\nnummern=${ergebnis.nummern}\nanzahl=${anzahl}\nteile=${JSON.stringify(ergebnis.teile)}\n`);
  }
  const md = [];
  md.push("## Auswahl der Browser-Tests", "");
  if (!nummern.length) md.push(`**Keine Browser-Tests nötig** – ${grund}.`);
  else {
    const summe = nummern.reduce((s, n) => s + sekunden(n), 0);
    md.push(`**${voll ? `Alle ${nummern.length}` : nummern.length} Test${nummern.length === 1 ? "" : "s"}** (zusammen etwa ${summe < 120 ? `${summe} s` : `${Math.round(summe / 60)} min`}) in ${anzahl} Teil${anzahl === 1 ? "" : "en"} – ${grund}.`, "");
    for (const [i, t] of verteilen(nummern, anzahl).entries()) md.push(`- Teil ${i + 1}/${anzahl} (~${t.summe} s): ${t.nummern.map((n) => "p" + n).join(" ")}`);
  }
  if (zeilen.length) {
    md.push("", "<details><summary>Geänderte Dateien und was sie auslösen</summary>", "", "| Datei | Tests | Seiten |", "|---|---|---|");
    for (const z of zeilen.slice(0, 300)) md.push(`| \`${z.datei}\` | ${z.ergebnis} | ${(z.seiten ?? []).slice(0, 8).join(", ")}${(z.seiten?.length ?? 0) > 8 ? " …" : ""} |`);
    if (zeilen.length > 300) md.push(`| … und ${zeilen.length - 300} weitere | | |`);
    md.push("", "</details>");
  }
  md.push("", "Alle Tests erzwingen: Label `alle-tests` an den Pull Request hängen.");
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md.join("\n") + "\n");
  else console.error(md.join("\n"));
}

function wert(args, name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

function main() {
  const args = process.argv.slice(2);

  if (args[0] === "--teil") {
    const m = /^(\d+)\/(\d+)$/.exec(args[1] ?? "");
    if (!m || +m[1] < 1 || +m[1] > +m[2]) { console.error("Aufruf: --teil K/N nummern …"); process.exit(2); }
    const nummern = args.slice(2).length ? args.slice(2).map(Number) : alleTests();
    console.log(verteilen(nummern, +m[2])[+m[1] - 1].nummern.join(" "));
    return;
  }

  if (args[0] === "--alle") {
    ausgeben({ nummern: alleTests(), voll: true, grund: args[1] || "alle Tests verlangt" });
    return;
  }

  let geaendert;
  if (args[0] === "--dateien") geaendert = args.slice(1);
  else {
    const basis = wert(args, "--basis"), kopf = wert(args, "--kopf") ?? "HEAD";
    if (!basis) { console.error("Aufruf: --basis <commit> [--kopf <commit>] | --dateien … | --alle [grund] | --teil K/N …"); process.exit(2); }
    try {
      geaendert = execFileSync("git", ["diff", "--name-only", "--no-renames", `${basis}...${kopf}`], { cwd: REPO, maxBuffer: 64 << 20 })
        .toString().split("\n").filter(Boolean);
    } catch (e) {
      ausgeben({ nummern: alleTests(), voll: true, grund: `Änderungen nicht lesbar (${String(e.message).split("\n")[0]}) – sicherheitshalber alle` });
      return;
    }
  }

  const { alle, nummern, zeilen } = auswaehlen(geaendert);
  if (alle) ausgeben({ nummern, voll: true, grund: `Sicherheitsnetz: ${alle}`, zeilen });
  else if (!nummern.length) ausgeben({ nummern, voll: false, grund: geaendert.length ? "nichts Betroffenes geändert" : "keine Dateien geändert", zeilen });
  else ausgeben({ nummern, voll: false, grund: "nur die betroffenen Tests", zeilen });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
