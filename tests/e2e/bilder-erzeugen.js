// Erzeugt die 24 Test-Fotos für p52 (je ~1,6 MB, 1000×700, zufälliges Rauschen – lässt sich nicht komprimieren)
const fs = require('fs');
const zlib = require('zlib');
const crypto = require('crypto');

const crcTabelle = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTabelle[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const block = (typ, daten) => {
  const laenge = Buffer.alloc(4);
  laenge.writeUInt32BE(daten.length);
  const td = Buffer.concat([Buffer.from(typ), daten]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([laenge, td, crc]);
};

function png(breite, hoehe, rauschZeilen) {
  const zeile = breite * 3 + 1;
  const roh = Buffer.alloc(zeile * hoehe);
  for (let y = 0; y < rauschZeilen; y++) crypto.randomFillSync(roh, y * zeile + 1, breite * 3);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(breite, 0);
  ihdr.writeUInt32BE(hoehe, 4);
  ihdr[8] = 8; // Bit
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    block('IHDR', ihdr),
    block('IDAT', zlib.deflateSync(roh)),
    block('IEND', Buffer.alloc(0)),
  ]);
}

module.exports = function bilderErzeugen(ordner) {
  fs.mkdirSync(ordner, { recursive: true });
  for (let i = 1; i <= 24; i++) {
    const datei = `${ordner}/seite-${i}.png`;
    if (!fs.existsSync(datei)) fs.writeFileSync(datei, png(1000, 700, 560));
  }
};

if (require.main === module) module.exports(process.argv[2] || __dirname + '/p52-bilder');
