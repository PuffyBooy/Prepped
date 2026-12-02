/**
 * Erzeugt alle Logo-Dateien aus lib/logo.ts (der einzigen Quelle der Logo-Form):
 *   app/icon.svg                  Favicon (Next.js liefert es als <link rel="icon"> aus)
 *   public/icon-192.png, -512.png App-Symbol (abgerundet, Ecken durchsichtig; app/manifest.ts)
 *   public/icon-maskable-512.png  App-Symbol für Android (Fläche bis zum Rand, Zeichen in der Schutzzone)
 *   public/apple-touch-icon.png   iPhone (180 px, Fläche bis zum Rand – iOS rundet selbst)
 * Aufruf: npx tsx scripts/logo-bilder.ts
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { FAVICON, SYMBOL, symbolSvg } from "../lib/logo";

const REPO = join(__dirname, "..");

async function png(svg: string, groesse: number, datei: string) {
  await sharp(Buffer.from(svg), { density: 72 * Math.max(1, groesse / 100) })
    .resize(groesse, groesse)
    .png({ compressionLevel: 9 })
    .toFile(join(REPO, "public", datei));
  console.log("public/" + datei);
}

async function main() {
  writeFileSync(join(REPO, "app/icon.svg"), symbolSvg(FAVICON, { groesse: 32 }) + "\n");
  console.log("app/icon.svg");
  await png(symbolSvg(SYMBOL, { groesse: 192 }), 192, "icon-192.png");
  await png(symbolSvg(SYMBOL, { groesse: 512 }), 512, "icon-512.png");
  await png(symbolSvg(SYMBOL, { groesse: 512, vollflaeche: true, massstab: 0.7 }), 512, "icon-maskable-512.png");
  await png(symbolSvg(SYMBOL, { groesse: 180, vollflaeche: true }), 180, "apple-touch-icon.png");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
