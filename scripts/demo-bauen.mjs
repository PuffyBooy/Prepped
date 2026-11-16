/**
 * Baut die Klick-Demo für GitHub Pages in den Ordner demo-dist/.
 *
 *   node scripts/demo-bauen.mjs
 *
 * In die Demo kommen:
 *   - die erfundenen Beispiel-Themen aus demo/inhalte/
 *   - echte Themen aus inhalte/ NUR, wenn in ihrer thema.json  "demo": true  steht
 *     (die Demo ist öffentlich – echte Inhalte sind sonst nur für eingeloggte Nutzer!)
 *
 * Braucht keine zusätzlichen Pakete (nur Node.js).
 */
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PROJEKT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ZIEL = path.join(PROJEKT, "demo-dist");
const SLUG = /^[a-z0-9][a-z0-9-]*$/;
const RESERVIERT = new Set(["admin", "api", "konto", "login", "registrieren"]);

async function jsonLesen(datei) {
  try {
    return JSON.parse(await readFile(datei, "utf8"));
  } catch {
    return null;
  }
}

async function ordnerIn(ordner) {
  try {
    return (await readdir(ordner, { withFileTypes: true })).filter((e) => e.isDirectory() && SLUG.test(e.name)).map((e) => e.name);
  } catch {
    return [];
  }
}

/** Sammelt die Themen (mit ihren Bereichen) aus einem Inhalte-Ordner. nurDemo = nur Themen mit "demo": true */
async function sammeln(basis, nurDemo, faecher) {
  for (const fachSlug of await ordnerIn(basis)) {
    if (RESERVIERT.has(fachSlug)) continue;
    const fachInfo = (await jsonLesen(path.join(basis, fachSlug, "fach.json"))) ?? {};
    for (const themaSlug of await ordnerIn(path.join(basis, fachSlug))) {
      const themaOrdner = path.join(basis, fachSlug, themaSlug);
      const thema = await jsonLesen(path.join(themaOrdner, "thema.json"));
      if (!thema) continue; // kein Thema
      if (typeof thema.titel !== "string") {
        console.warn(`! ${fachSlug}/${themaSlug}: thema.json ist fehlerhaft – übersprungen`);
        continue;
      }
      if (nurDemo && thema.demo !== true) continue;

      // Bereiche einsammeln und kopieren (ohne meta.json und versteckte Dateien)
      const bereiche = [];
      for (const bereichSlug of await ordnerIn(themaOrdner)) {
        const quelle = path.join(themaOrdner, bereichSlug);
        const meta = await jsonLesen(path.join(quelle, "meta.json"));
        try {
          await stat(path.join(quelle, "index.html"));
        } catch {
          continue;
        }
        if (!meta || typeof meta.titel !== "string") {
          console.warn(`! ${fachSlug}/${themaSlug}/${bereichSlug}: meta.json fehlt oder ist fehlerhaft – übersprungen`);
          continue;
        }
        await cp(quelle, path.join(ZIEL, "inhalte", fachSlug, themaSlug, bereichSlug), {
          recursive: true,
          filter: (q) => {
            const name = path.basename(q);
            return name !== "meta.json" && !name.startsWith(".");
          },
        });
        // Wie in der echten Seite: das Farbschema „Prepped“ an die Inhaltsseite anhängen
        const htmlPfad = path.join(ZIEL, "inhalte", fachSlug, themaSlug, bereichSlug, "index.html");
        const html = await readFile(htmlPfad, "utf8");
        const link = '<link rel="stylesheet" href="../../../../prepped-inhalt.css">';
        // Selbst ausgelieferte Schriften und KaTeX: in der App unter /fonts und /katex, in der Demo relativ
        const relativ = html.replaceAll('"/fonts/', '"../../../../fonts/').replaceAll('"/katex/', '"../../../../katex/');
        const ende = relativ.search(/<\/head\s*>/i);
        await writeFile(htmlPfad, ende >= 0 ? relativ.slice(0, ende) + link + relativ.slice(ende) : link + relativ);
        bereiche.push({
          id: `${fachSlug}/${themaSlug}/${bereichSlug}`,
          slug: bereichSlug,
          titel: meta.titel,
          beschreibung: typeof meta.beschreibung === "string" ? meta.beschreibung : "",
          symbol: typeof meta.symbol === "string" ? meta.symbol : null,
          reihenfolge: typeof meta.reihenfolge === "number" ? meta.reihenfolge : 100,
          sichtbar: meta.sichtbar !== false,
          pfad: `inhalte/${fachSlug}/${themaSlug}/${bereichSlug}/index.html`,
        });
      }
      if (!bereiche.length) continue;
      bereiche.sort((a, b) => a.reihenfolge - b.reihenfolge || a.titel.localeCompare(b.titel, "de"));

      if (!faecher.has(fachSlug)) {
        faecher.set(fachSlug, {
          slug: fachSlug,
          name: typeof fachInfo.name === "string" ? fachInfo.name : fachSlug.charAt(0).toUpperCase() + fachSlug.slice(1),
          symbol: typeof fachInfo.symbol === "string" ? fachInfo.symbol : null,
          reihenfolge: typeof fachInfo.reihenfolge === "number" ? fachInfo.reihenfolge : 100,
          themen: [],
        });
      }
      const fach = faecher.get(fachSlug);
      if (fach.themen.some((t) => t.slug === themaSlug)) continue;
      fach.themen.push({
        id: `${fachSlug}/${themaSlug}`,
        slug: themaSlug,
        titel: thema.titel,
        datum: typeof thema.datum === "string" ? thema.datum : "1970-01-01",
        beschreibung: typeof thema.beschreibung === "string" ? thema.beschreibung : "",
        sichtbar: thema.sichtbar !== false,
        bereiche,
      });
      console.log(`+ ${fachSlug}/${themaSlug} (${bereiche.length} Bereiche)${nurDemo ? "  echtes Thema mit \"demo\": true" : "  Beispiel-Thema"}`);
    }
  }
}

async function main() {
  await rm(ZIEL, { recursive: true, force: true });
  await mkdir(ZIEL, { recursive: true });

  const faecher = new Map();
  await sammeln(path.join(PROJEKT, "demo", "inhalte"), false, faecher);
  await sammeln(path.join(PROJEKT, "inhalte"), true, faecher);

  const liste = [...faecher.values()].sort((a, b) => a.reihenfolge - b.reihenfolge || a.name.localeCompare(b.name, "de"));
  await writeFile(path.join(ZIEL, "inhalte.json"), JSON.stringify({ faecher: liste }, null, 2));

  // Demo-App und dieselbe CSS-Datei wie die echte Seite
  for (const datei of ["index.html", "demo.js", "demo.css"]) await cp(path.join(PROJEKT, "demo", datei), path.join(ZIEL, datei));
  await cp(path.join(PROJEKT, "app", "globals.css"), path.join(ZIEL, "globals.css"));
  await cp(path.join(PROJEKT, "public", "prepped-inhalt.css"), path.join(ZIEL, "prepped-inhalt.css"));
  await cp(path.join(PROJEKT, "public", "fonts"), path.join(ZIEL, "fonts"), { recursive: true });
  await cp(path.join(PROJEKT, "public", "katex"), path.join(ZIEL, "katex"), { recursive: true });
  // GitHub Pages: keine Jekyll-Verarbeitung
  await writeFile(path.join(ZIEL, ".nojekyll"), "");

  const anzahl = liste.reduce((s, f) => s + f.themen.length, 0);
  console.log(`\nDemo gebaut: ${anzahl} Themen in ${liste.length} Fächern → demo-dist/`);
}

main().catch((e) => {
  console.error("Fehler beim Bauen der Demo:", e);
  process.exit(1);
});
