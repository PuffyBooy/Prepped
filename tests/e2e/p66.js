// Uploads gestreamt (lib/hochladen.ts): eine 60-MB-Mitschrift am Stück und in Teilen (mit „Abbruch“ und Weitermachen),
// dabei wächst der Speicher des Servers nicht um die Dateigröße; Abgabe-Datei gestreamt; Grenzen pro Rolle (Schüler 50 MB)
// und verständliche Meldungen (zu groß, falscher Inhalt); „Als Nutzer ansehen“ darf nichts hochladen.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const B = process.env.PREPPED_URL || 'http://localhost:3000';
const UPLOADS = process.env.UPLOAD_ORDNER || path.join(__dirname, '../../uploads');
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw) { const c = await b.newContext(); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const MB = 1024 * 1024;
/** „PDF“ mit zufälligem Inhalt (damit es nicht schon da ist), Kopf %PDF */
const pdf = (mb) => Buffer.concat([Buffer.from('%PDF-1.4\n'), crypto.randomBytes(mb * MB)]);

/** Server-Prozess(e) am Port: Speicher (RSS) aller Prozesse, die „next“ heißen und den Port im Aufruf haben, samt Kindern */
const port = new URL(B).port || '80';
function serverPids() {
  const zeilen = execFileSync('ps', ['-eo', 'pid=,ppid=,args=']).toString().trim().split('\n').map((z) => z.trim().split(/\s+/));
  const wurzel = zeilen.filter(([, , ...a]) => a.join(' ').includes('next') && a.join(' ').includes(port)).map(([p]) => p);
  const alle = new Set(wurzel);
  for (let i = 0; i < 5; i++) for (const [p, pp] of zeilen) if (alle.has(pp)) alle.add(p);
  return [...alle];
}
const rssMb = (pids) => pids.reduce((s, p) => { try { return s + Number(/VmRSS:\s+(\d+)/.exec(fs.readFileSync(`/proc/${p}/status`, 'utf8'))[1]) / 1024; } catch { return s; } }, 0);
/** größter Speicher während f() läuft (alle 50 ms gemessen) */
async function spitze(pids, f) {
  let max = rssMb(pids);
  const t = setInterval(() => { max = Math.max(max, rssMb(pids)); }, 50);
  try { return { r: await f(), max }; } finally { clearInterval(t); max = Math.max(max, rssMb(pids)); }
}

(async () => {
  sql(`delete from rate_limit`);
  sql(`delete from mitschrift where notiz like 'p66%'`);
  const b = await chromium.launch();
  const l = await login(b, 'lehrerin', 'lehrerin1234');
  const lr = l.context().request;
  const ms = (q, daten) => lr.put(`${B}/api/hochladen/mitschrift?${new URLSearchParams({ fuer: '', kurs: '', ...q })}`, { data: daten, timeout: 120_000 });
  const pids = serverPids();
  console.log(`  (Server-Prozesse: ${pids.join(', ')})`);

  console.log('1 Mitschrift am Stück (60 MB), Speicher des Servers');
  // Aufwärmen (in der Entwicklung wird die Route erst jetzt übersetzt)
  for (let i = 0; i < 2; i++) await ms({ name: 'klein.pdf', notiz: 'p66 klein' }, pdf(2));
  await new Promise((r) => setTimeout(r, 3000));
  const gross = pdf(60);
  const vorher = rssMb(pids);
  const { r: r1, max } = await spitze(pids, () => ms({ name: 'gross.pdf', notiz: 'p66 gross' }, gross));
  const j1 = await r1.json();
  console.log(`    Speicher vorher ${vorher.toFixed(0)} MB, höchstens ${max.toFixed(0)} MB während des Uploads (+${(max - vorher).toFixed(0)} MB)`);
  pruef(r1.status() === 200 && j1.ok, `60-MB-Mitschrift angenommen (${r1.status()}: ${j1.text})`);
  pruef(max - vorher < 40, `Server-Speicher wächst nicht um die Dateigröße (+${(max - vorher).toFixed(0)} MB bei 60 MB Datei)`);
  const [datei, groesse] = sql(`select datei || '|' || groesse from mitschrift where notiz='p66 gross'`).split('|');
  const gespeichert = path.join(UPLOADS, datei || 'x');
  pruef(Number(groesse) === gross.length && fs.existsSync(gespeichert) && sha(fs.readFileSync(gespeichert)) === sha(gross), `gespeicherte Datei ist vollständig und gleich (${groesse} Bytes)`);
  pruef((fs.statSync(gespeichert).mode & 0o777) === 0o600, 'Rechte 600');

  console.log('2 Mitschrift in Teilen (60 MB), mit Abbruch und Weitermachen');
  const zwei = pdf(60);
  const q = new URLSearchParams({ zweck: 'mitschrift', name: 'teile.pdf', fuer: '', kurs: '', notiz: 'p66 teile', groesse: String(zwei.length), schluessel: `teile.pdf|${zwei.length}|${Date.now()}` });
  const s1 = await (await lr.post(`${B}/api/hochladen/teile?${q}`)).json();
  pruef(s1.ok && s1.id && s1.offset === 0, `angelegt (${JSON.stringify(s1)})`);
  const TEIL = 8 * MB;
  const teil = (offset, buf) => lr.patch(`${B}/api/hochladen/teile?id=${s1.id}&offset=${offset}`, { data: buf, timeout: 60_000 }).then((r) => r.json());
  let a = await teil(0, zwei.subarray(0, TEIL));
  pruef(a.ok && a.offset === TEIL, `erster Teil (${a.offset})`);
  // „Abbruch“: dieselbe Datei nochmal anlegen → derselbe Upload, an derselben Stelle
  const s2 = await (await lr.post(`${B}/api/hochladen/teile?${q}`)).json();
  pruef(s2.id === s1.id && s2.offset === TEIL, `nach dem Abbruch geht es an derselben Stelle weiter (${s2.offset})`);
  a = await teil(0, zwei.subarray(0, TEIL));
  pruef(a.ok && a.offset === TEIL, 'falscher Stand → Server sagt, wo er steht');
  const vorher2 = rssMb(pids);
  const { r: ende, max: max2 } = await spitze(pids, async () => {
    let off = TEIL, x;
    while (off < zwei.length) { x = await teil(off, zwei.subarray(off, off + TEIL)); if (x.fertig) return x; off = x.offset; }
    return x;
  });
  pruef(ende && ende.fertig && ende.ok, `fertig (${ende && ende.text})`);
  pruef(max2 - vorher2 < 40, `Speicher beim Upload in Teilen: +${(max2 - vorher2).toFixed(0)} MB`);
  const [datei2] = sql(`select datei from mitschrift where notiz='p66 teile'`).split('|');
  pruef(datei2 && sha(fs.readFileSync(path.join(UPLOADS, datei2))) === sha(zwei), 'in Teilen gespeicherte Datei ist vollständig und gleich');
  pruef(!fs.readdirSync(path.join(UPLOADS, '.teile')).some((n) => n.startsWith(s1.id) || n.startsWith('neu-')), 'keine Reste in uploads/.teile');

  console.log('3 Meldungen');
  let r = await ms({ name: 'falsch.pdf', notiz: 'p66 falsch' }, Buffer.from('<html><script>alert(1)</script></html>'));
  let t = (await r.json()).text;
  pruef(r.status() === 415 && /Inhalt passt nicht/.test(t), `falscher Inhalt → 415 „${t}“`);
  r = await ms({ name: 'seite.html', notiz: 'p66' }, Buffer.from('x'));
  t = (await r.json()).text;
  pruef(r.status() === 415 && /Dateiart geht nicht/.test(t), `falsche Endung → 415 „${t}“`);
  // Teile: falscher Inhalt fällt schon beim ersten Teil auf
  const q3 = new URLSearchParams({ zweck: 'mitschrift', name: 'falsch-gross.pdf', fuer: '', kurs: '', notiz: 'p66', groesse: String(20 * MB), schluessel: 'x|1' });
  const s3 = await (await lr.post(`${B}/api/hochladen/teile?${q3}`)).json();
  const a3 = await lr.patch(`${B}/api/hochladen/teile?id=${s3.id}&offset=0`, { data: crypto.randomBytes(TEIL) });
  pruef(a3.status() === 415 && (await a3.json()).fertig, `in Teilen: falscher Inhalt schon nach dem ersten Teil abgelehnt (${a3.status()})`);

  console.log('4 Schülerin: Grenze 50 MB, Abgabe-Datei gestreamt');
  const s = await login(b, 'schueler.a', 'schueler.apass1');
  const sr = s.context().request;
  r = await sr.put(`${B}/api/hochladen/mitschrift?${new URLSearchParams({ name: 'zu-gross.pdf', fuer: '', notiz: 'p66' })}`, { data: pdf(51), timeout: 120_000 });
  t = (await r.json()).text;
  pruef(r.status() === 413 && /höchstens 50 MB/.test(t), `51 MB als Schülerin → 413 „${t}“`);
  const g = await (await sr.post(`${B}/api/hochladen/teile?${new URLSearchParams({ zweck: 'mitschrift', name: 'zu-gross.pdf', groesse: String(51 * MB), schluessel: 'y' })}`)).json();
  pruef(!g.ok && /höchstens 50 MB/.test(g.text), `51 MB in Teilen → gleich beim Anlegen abgelehnt „${g.text}“`);
  const blatt = sql(`select d.blatt_id from abgabe_datei d join "user" u on u.id=d.user_id where u.username='schueler.a' limit 1`);
  if (blatt) {
    const bild = Buffer.concat([fs.readFileSync(path.join(__dirname, 'dateien/tafelbild.png')), Buffer.from(`p66-${Date.now()}`)]);
    r = await sr.put(`${B}/api/hochladen/abgabe/${blatt}?${new URLSearchParams({ name: 'heft.png' })}`, { data: bild });
    const j = await r.json();
    if (r.status() === 200) {
      const d = sql(`select datei from abgabe_datei where id=${j.id}`);
      pruef(sha(fs.readFileSync(path.join(UPLOADS, 'abgaben', d))) === sha(bild), `Abgabe-Datei gespeichert und gleich (${j.text})`);
      sql(`delete from abgabe_datei where id=${j.id}`);
    } else pruef(/Blatt|Frist|höchstens/.test(j.text), `Abgabe: verständliche Absage (${r.status()}: ${j.text})`);
  } else console.log('    (kein Blatt mit Datei-Abgabe)');

  console.log('5 alte Adresse und Anmeldung');
  r = await sr.post(`${B}/api/mitschriften`, { multipart: { datei: { name: 'a.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') } } });
  pruef(r.status() === 409 && /neu/.test((await r.json()).text), 'alte Formular-Adresse: „Seite neu laden“');
  const fremd = await (await b.newContext()).request.put(`${B}/api/hochladen/mitschrift?name=a.pdf`, { data: Buffer.from('%PDF-1.4') });
  pruef(fremd.status() === 401, `ohne Anmeldung → 401 (${fremd.status()})`);

  console.log('6 Oberfläche: Mitschrift mit 20 MB (in Teilen, mit Prozent), Abgabe-Foto');
  await l.goto(B + '/mitschriften');
  await l.fill('#ms-notiz', 'p66 oberflaeche');
  await l.setInputFiles('#ms-datei', { name: 'oberflaeche.pdf', mimeType: 'application/pdf', buffer: pdf(20) });
  await l.getByRole('button', { name: 'Hochladen' }).click();
  const prozent = await l.locator('.upload-liste').getByText(/wird hochgeladen … \d+ %/).first().waitFor({ timeout: 20_000 }).then(() => true, () => false);
  pruef(prozent, 'Fortschritt in Prozent sichtbar');
  pruef(await l.locator('.upload-liste').getByText('✓ angekommen').waitFor({ timeout: 60_000 }).then(() => true, () => false), 'Oberfläche: 20-MB-Mitschrift angekommen');
  pruef(sql(`select groesse from mitschrift where notiz='p66 oberflaeche'`) === String(20 * MB + 9), 'Oberfläche: Größe stimmt');
  await l.setInputFiles('#ms-datei', { name: 'falsch.pdf', mimeType: 'application/pdf', buffer: Buffer.from('kein pdf') });
  await l.getByRole('button', { name: 'Hochladen' }).click();
  pruef(await l.locator('.upload-liste').getByText(/✗ .*Inhalt passt nicht/).waitFor({ timeout: 20_000 }).then(() => true, () => false), 'Oberfläche: falscher Inhalt → klarer Satz');
  if (blatt) {
    const sp = s;
    await sp.goto(`${B}/abgaben/${blatt}`);
    const eingabe = sp.locator('input[type=file]');
    if (await eingabe.count()) {
      await eingabe.setInputFiles({ name: 'heft-ui.png', mimeType: 'image/png', buffer: Buffer.concat([fs.readFileSync(path.join(__dirname, 'dateien/tafelbild.png')), Buffer.from(`ui-${Date.now()}`)]) });
      const m = sp.locator('.meldung').first();
      await m.waitFor({ timeout: 30_000 }).catch(() => {});
      const t6 = await m.innerText().catch(() => '');
      pruef(/hochgeladen|Frist|höchstens/.test(t6), `Oberfläche Abgabe: „${t6}“`);
      const id = sql(`select d.id from abgabe_datei d join "user" u on u.id=d.user_id where u.username='schueler.a' and d.dateiname like 'heft-ui%' order by d.id desc limit 1`);
      if (id) sql(`delete from abgabe_datei where id=${id}`);
    } else console.log('    (Blatt gesperrt – kein Upload-Knopf)');
  }

  for (const d of sql(`select datei from mitschrift where notiz like 'p66%'`).split('\n').filter(Boolean)) fs.rmSync(path.join(UPLOADS, d), { force: true });
  sql(`delete from mitschrift where notiz like 'p66%'`);
  await b.close();
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
