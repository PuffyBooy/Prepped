/**
 * Baut die Klick-Demo für GitHub Pages in den Ordner demo-dist/.
 *
 *   node scripts/demo-bauen.mjs
 *
 * In die Demo kommen:
 *   - die erfundenen Beispiel-Themen aus demo/inhalte/
 *   - echte Themen aus inhalte/ NUR, wenn in ihrer meta.json  "demo": true  steht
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

/** Sammelt die Themen aus einem Inhalte-Ordner. nurDemo = nur Themen mit "demo": true */
async function sammeln(basis, nurDemo, faecher) {
  for (const fachSlug of await ordnerIn(basis)) {
    if (RESERVIERT.has(fachSlug)) continue;
    const fachInfo = (await jsonLesen(path.join(basis, fachSlug, "fach.json"))) ?? {};
    for (const themaSlug of await ordnerIn(path.join(basis, fachSlug))) {
      const quelle = path.join(basis, fachSlug, themaSlug);
      const meta = await jsonLesen(path.join(quelle, "meta.json"));
      try {
        await stat(path.join(quelle, "index.html"));
      } catch {
        continue;
      }
      if (!meta || typeof meta.titel !== "string") {
        console.warn(`! ${fachSlug}/${themaSlug}: meta.json fehlt oder ist fehlerhaft – übersprungen`);
        continue;
      }
      if (nurDemo && meta.demo !== true) continue;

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

      // Themen-Ordner kopieren (ohne meta.json und versteckte Dateien)
      const zielOrdner = path.join(ZIEL, "inhalte", fachSlug, themaSlug);
      await cp(quelle, zielOrdner, {
        recursive: true,
        filter: (q) => {
          const name = path.basename(q);
          return name !== "meta.json" && !name.startsWith(".");
        },
      });
      fach.themen.push({
        id: `${fachSlug}/${themaSlug}`,
        slug: themaSlug,
        titel: meta.titel,
        datum: typeof meta.datum === "string" ? meta.datum : "1970-01-01",
        beschreibung: typeof meta.beschreibung === "string" ? meta.beschreibung : "",
        sichtbar: meta.sichtbar !== false,
        aktuelleSchularbeit: meta.aktuelleSchularbeit === true,
        pfad: `inhalte/${fachSlug}/${themaSlug}/index.html`,
      });
      console.log(`+ ${fachSlug}/${themaSlug}${nurDemo ? "  (echtes Thema mit \"demo\": true)" : "  (Beispiel-Thema)"}`);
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
  // GitHub Pages: keine Jekyll-Verarbeitung
  await writeFile(path.join(ZIEL, ".nojekyll"), "");

  const anzahl = liste.reduce((s, f) => s + f.themen.length, 0);
  console.log(`\nDemo gebaut: ${anzahl} Themen in ${liste.length} Fächern → demo-dist/`);
}

main().catch((e) => {
  console.error("Fehler beim Bauen der Demo:", e);
  process.exit(1);
});
