/**
 * Erzeugt alle Logo-Dateien aus lib/logo.ts (der einzigen Quelle der Logo-Form):
 *   app/icon.svg                  Favicon (Next.js liefert es als <link rel="icon"> aus)
 *   app/favicon.ico               Favicon für Browser, die trotzdem /favicon.ico abfragen (16, 32, 48 px)
 *   app/icon1.png                 Favicon als PNG, 96 px (Google zeigt es im Suchergebnis; will ein Vielfaches von 48 px)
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

/** ICO-Datei mit PNG-Bildern (von allen aktuellen Browsern unterstützt) */
async function ico(svg: string, groessen: number[], datei: string) {
  const bilder = await Promise.all(
    groessen.map((g) => sharp(Buffer.from(svg), { density: 72 * Math.max(1, g / 32) * 2 }).resize(g, g).png().toBuffer()),
  );
  const kopf = Buffer.alloc(6 + 16 * bilder.length);
  kopf.writeUInt16LE(0, 0);
  kopf.writeUInt16LE(1, 2);
  kopf.writeUInt16LE(bilder.length, 4);
  let versatz = kopf.length;
  bilder.forEach((b, i) => {
    const o = 6 + 16 * i;
    kopf.writeUInt8(groessen[i] % 256, o);
    kopf.writeUInt8(groessen[i] % 256, o + 1);
    kopf.writeUInt16LE(1, o + 4);
    kopf.writeUInt16LE(32, o + 6);
    kopf.writeUInt32LE(b.length, o + 8);
    kopf.writeUInt32LE(versatz, o + 12);
    versatz += b.length;
  });
  writeFileSync(join(REPO, datei), Buffer.concat([kopf, ...bilder]));
  console.log(datei);
}

async function main() {
  writeFileSync(join(REPO, "app/icon.svg"), symbolSvg(FAVICON, { groesse: 32 }) + "\n");
  console.log("app/icon.svg");
  await ico(symbolSvg(FAVICON, { groesse: 48 }), [16, 32, 48], "app/favicon.ico");
  await sharp(Buffer.from(symbolSvg(FAVICON, { groesse: 96 })), { density: 72 * 2 })
    .resize(96, 96)
    .png({ compressionLevel: 9 })
    .toFile(join(REPO, "app/icon1.png"));
  console.log("app/icon1.png");
  await png(symbolSvg(SYMBOL, { groesse: 192 }), 192, "icon-192.png");
  await png(symbolSvg(SYMBOL, { groesse: 512 }), 512, "icon-512.png");
  await png(symbolSvg(SYMBOL, { groesse: 512, vollflaeche: true, massstab: 0.7 }), 512, "icon-maskable-512.png");
  await png(symbolSvg(SYMBOL, { groesse: 180, vollflaeche: true }), 180, "apple-touch-icon.png");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
