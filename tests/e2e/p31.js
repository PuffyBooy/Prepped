// Uploads: Typ (Endung UND Inhalt) und Größe am Server, Speicherort ohne Ausführung
const REPO = require('path').resolve(__dirname, '../..');
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = 'http://localhost:3000';
const UPLOADS = REPO + '/uploads';
const D = __dirname + '/dateien/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw) { const c = await b.newContext(); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }
const dateienIn = (o) => (fs.existsSync(o) ? fs.readdirSync(o).filter((f) => !f.startsWith('.')).length : 0);

const HTML = Buffer.from('<!doctype html><html><body><script>alert(document.cookie)</script></body></html>');
const EXE = Buffer.concat([Buffer.from('MZ'), Buffer.alloc(200, 0x90)]);
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>');
// ein paar Bytes hinter dem Bildende: sonst wäre es dieselbe Datei wie das Tafelbild der Grunddaten, und die Mediathek
// würde dessen Datei wiederverwenden (lib/material.ts) – hier geht es aber darum, wie eine neue Datei abgelegt wird
const PNG = Buffer.concat([fs.readFileSync(D + 'tafelbild.png'), Buffer.from(`p31-${process.pid}-${Date.now()}`)]);
const PDF = fs.readFileSync(D + 'arbeitsblatt.pdf');

(async () => {
  sql(`delete from rate_limit`);
  const b = await chromium.launch();
  const l = await login(b, 'lehrerin', 'lehrerin1234');
  const lr = l.context().request;
  const put = (name, daten) => lr.put(`${B}/api/material/hochladen?${new URLSearchParams({ name, urheberrecht: '1' })}`, { data: daten });

  console.log('1 Material (Lehrkraft)');
  const vorher = dateienIn(UPLOADS + '/material');
  for (const [name, daten, was] of [['blatt.pdf', HTML, 'HTML-Seite als .pdf'], ['foto.png', EXE, 'Programm (.exe) als .png'], ['bild.jpg', SVG, 'SVG mit Skript als .jpg'], ['video.mp4', HTML, 'HTML als .mp4'], ['text.txt', EXE, 'Binärdatei als .txt'], ['doku.docx', PDF, 'PDF als .docx']]) {
    const r = await put(name, daten);
    pruef(r.status() === 415, `${was} → 415 (${r.status()}: ${(await r.json()).text})`);
  }
  for (const [name, was] of [['seite.html', 'HTML'], ['bild.svg', 'SVG'], ['skript.js', 'JavaScript'], ['programm.exe', 'EXE'], ['ohneendung', 'ohne Endung']]) {
    const r = await put(name, HTML);
    pruef(r.status() === 415, `Endung ${was} nicht erlaubt → 415 (${r.status()})`);
  }
  pruef(dateienIn(UPLOADS + '/material') === vorher, 'abgelehnte Dateien liegen danach nicht auf der Platte');
  const pfad = await put('../../../etc/tafel.png', PNG);
  pruef(pfad.status() === 400 && dateienIn(UPLOADS + '/material') === vorher, `Dateiname mit ../ → 400, nichts gespeichert (${pfad.status()})`);
  const echt = await put('tafel.png', PNG);
  const echtJson = await echt.json();
  pruef(echt.status() === 200 && echtJson.id, `echtes PNG wird angenommen (${echt.status()})`);
  const zeile = sql(`select datei || '|' || dateiname from material where id=${echtJson.id || 0}`);
  const [intern, anzeigename] = zeile.split('|');
  pruef(/^[0-9a-f-]{36}\.png$/.test(intern || ''), `gespeichert unter zufälligem Namen (${intern}), Original-Name nur als Anzeige („${anzeigename}“)`);
  const voll = path.join(UPLOADS, 'material', intern || 'x');
  pruef(fs.existsSync(voll) && (fs.statSync(voll).mode & 0o777) === 0o600, 'Datei liegt in uploads/material mit Rechten 600 (nicht ausführbar)');
  const ausl = await lr.get(`${B}/api/material/${echtJson.id}`);
  const k = ausl.headers();
  pruef(k['x-content-type-options'] === 'nosniff' && k['content-type'] === 'image/png' && /sandbox/.test(k['content-security-policy'] || ''), `Auslieferung: fester Typ image/png, nosniff, CSP sandbox`);
  const direkt = await lr.get(`${B}/uploads/material/${intern}`);
  const direkt2 = await lr.get(`${B}/material/${intern}`);
  pruef(direkt.status() === 404 && direkt2.status() === 404, `Upload-Ordner ist nicht direkt erreichbar (${direkt.status()}/${direkt2.status()})`);
  // die Datei nur löschen, wenn sie kein anderer Eintrag nutzt (gleiche Dateien teilen sich eine – lib/material.ts)
  if (echtJson.id) { sql(`delete from material where id=${echtJson.id}`); if (sql(`select count(*) from material where datei='${intern}'`) === '0') fs.rmSync(voll, { force: true }); }
  const gross = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(201 * 1024 * 1024, 0x20)]);
  const r6 = await lr.put(`${B}/api/material/hochladen?name=gross.pdf&urheberrecht=1`, { data: gross });
  pruef(r6.status() === 413 && dateienIn(UPLOADS + '/material') === vorher, `PDF mit 201 MB (Grenze Lehrkräfte 200) → 413, nichts gespeichert (${r6.status()})`);

  console.log('2 Mitschriften (Schülerin)');
  const s = await login(b, 'schueler.a', 'schueler.apass1');
  const sr = s.context().request;
  const ms = (name, buffer) => sr.put(`${B}/api/hochladen/mitschrift?${new URLSearchParams({ name, fuer: '' })}`, { data: buffer });
  const vorherMs = dateienIn(UPLOADS) - 2; // ohne die Unterordner
  let r = await ms('heft.pdf', HTML);
  pruef(r.status() === 415, `HTML als .pdf → 415 (${r.status()})`);
  r = await ms('foto.jpg', EXE);
  pruef(r.status() === 415, `EXE als .jpg → 415 (${r.status()})`);
  r = await ms('seite.html', HTML);
  pruef(r.status() === 415, `Endung .html → 415 (${r.status()})`);
  r = await ms('gross.pdf', Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(51 * 1024 * 1024, 0x20)]));
  pruef(r.status() === 413 && /höchstens 50 MB/.test((await r.json()).text), `Mitschrift mit 51 MB (Grenze Schüler 50) → 413 (${r.status()})`);
  pruef(dateienIn(UPLOADS) - 2 === vorherMs, 'nichts gespeichert');

  console.log('3 Abgabe-Dateien (Schülerin)');
  const blatt = sql(`select d.blatt_id from abgabe_datei d join "user" u on u.id=d.user_id where u.username='schueler.a' limit 1`);
  if (blatt) {
    const ab = (name, buffer) => sr.put(`${B}/api/hochladen/abgabe/${blatt}?${new URLSearchParams({ name })}`, { data: buffer });
    r = await ab('foto.png', HTML);
    const t = (await r.json()).text;
    pruef(r.status() === 415 || /Frist|vorbei|höchstens/i.test(t), `HTML als .png → abgelehnt (${r.status()}: ${t})`);
    r = await ab('foto.svg', SVG);
    pruef(r.status() === 415 || r.status() === 403, `Endung .svg → abgelehnt (${r.status()})`);
  } else console.log('    (kein Blatt mit Datei-Abgabe gefunden)');

  console.log('4 Schularbeitsplan auslesen (Lehrkraft, wird nicht gespeichert)');
  r = await lr.post(`${B}/api/termine/auslesen`, { multipart: { datei: { name: 'plan.pdf', mimeType: 'application/pdf', buffer: EXE } } });
  pruef(r.status() === 415, `EXE als .pdf → 415 (${r.status()})`);
  r = await lr.post(`${B}/api/termine/auslesen`, { multipart: { datei: { name: 'plan.xlsx', mimeType: 'application/pdf', buffer: HTML } } });
  pruef(r.status() === 415, `HTML als .xlsx → 415 (${r.status()})`);

  console.log('5 Tutor-Foto (geht nur an die KI)');
  r = await sr.post(`${B}/api/tutor`, { data: { bereich: 'allgemein/start', verlauf: [{ rolle: 'user', text: 'Was ist das?' }], bild: { typ: 'image/png', daten: HTML.toString('base64') } } });
  pruef(r.status() === 400, `HTML als image/png → 400 (${r.status()})`);

  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
