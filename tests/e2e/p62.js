// Backups aufheben (wenig Platz am Server): Admin stellt ein, wie lange Datenbank-Backups und wie viele Kopien der
// hochgeladenen Dateien bleiben; scripts/backup.sh hält sich daran (mit nachgebautem docker/df), prüft den Platz vorher
// und lässt bei funktionierender verschlüsselter Sicherung auf dem zweiten Server die lokale Kopie weg
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const B = 'http://localhost:3000';
const REPO = path.join(__dirname, '../..');
const U = REPO + '/uploads/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw) { const c = await b.newContext({ viewport: { width: 1200, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }
const DATEIEN = ['.server-status.json', '.backup.conf', '.backup-ziel.conf'];

/* ---------- backup.sh mit nachgebautem docker und df ---------- */
function skriptTests() {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'p62-'));
  const proj = path.join(t, 'proj'), bin = path.join(t, 'bin'), bk = path.join(proj, 'backups');
  fs.mkdirSync(path.join(proj, 'scripts'), { recursive: true });
  fs.mkdirSync(bin);
  fs.mkdirSync(bk);
  fs.copyFileSync(path.join(REPO, 'scripts/backup.sh'), path.join(proj, 'scripts/backup.sh'));
  // Namen der Installation (ohne COMPOSE_PROJECT_NAME: die bisherigen sacrelernen-/mitschriften-)
  fs.copyFileSync(path.join(REPO, 'scripts/installation.sh'), path.join(proj, 'scripts/installation.sh'));
  fs.writeFileSync(path.join(proj, '.env'), 'POSTGRES_USER=u\nPOSTGRES_DB=d\n');
  fs.writeFileSync(path.join(bin, 'docker'), `#!/usr/bin/env bash
case "$*" in
  *pg_dump*) echo DUMP ;;
  *"test -d /app/uploads"*) exit 0 ;;
  *" du -sk"*) printf '%s\\t/app/uploads\\n' "\${FAKE_KB:-1000}" ;;
  *" tar "*) [[ -n \${FAKE_TAR_FAIL:-} ]] && exit 2; echo TARDATEN ;;
  *) exit 9 ;;
esac
`, { mode: 0o755 });
  fs.writeFileSync(path.join(bin, 'df'), `#!/usr/bin/env bash
echo "Filesystem 1024-blocks Used Available Capacity Mounted"; echo "x 100000000 1 \${FAKE_FREI_KB:-50000000} 1% /"
`, { mode: 0o755 });
  let stempel = 0;
  const lauf = (env = {}) => {
    // backup.sh benennt nach der Sekunde – zwischen zwei Läufen warten. Die Sekunde erst NACH dem Lauf merken: Der
    // Stempel im Skript kann schon in der nächsten Sekunde liegen als der Start (sonst überschreibt Lauf 2 Lauf 1).
    while (Math.floor(Date.now() / 1000) <= stempel) execFileSync('sleep', ['0.1']);
    const r = spawnSync('bash', ['scripts/backup.sh'], { cwd: proj, env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, ...env } });
    stempel = Math.floor(Date.now() / 1000);
    const n = (re) => fs.readdirSync(bk).filter((f) => re.test(f)).length;
    return { code: r.status, aus: r.stdout.toString() + r.stderr.toString(), dumps: n(/^sacrelernen-.*\.dump$/), kopien: n(/^mitschriften-.*\.tar\.gz$/), unfertig: n(/\.unfertig$/) };
  };
  const conf = (text) => fs.writeFileSync(path.join(bk, '.backup.conf'), text);
  try {
    console.log('1 backup.sh: Standard (keine Einstellung) – eine Kopie der Dateien');
    let r = lauf(); r = lauf();
    pruef(r.code === 0 && r.dumps === 2 && r.kopien === 1, `2 Datenbank-Backups, 1 Kopie der Dateien (${r.dumps}/${r.kopien})`);
    const neueste = fs.readdirSync(bk).find((f) => f.startsWith('mitschriften-'));
    pruef(execFileSync('gzip', ['-dc', path.join(bk, neueste)]).toString().trim() === 'TARDATEN', 'Archiv ist lesbar (gzip)');

    console.log('2 Drei Kopien');
    conf('DB_TAGE=14\nDATEIEN=3\n');
    for (let i = 0; i < 3; i++) r = lauf();
    pruef(r.kopien === 3, `höchstens 3 Kopien (${r.kopien})`);

    console.log('3 Automatisch + verschlüsselte Sicherung auf dem zweiten Server klappt');
    conf('DATEIEN=auto\n');
    fs.writeFileSync(path.join(bk, '.ziel.conf'), 'AKTIV=1\nRESTIC=1\n');
    fs.writeFileSync(path.join(bk, '.ziel-status'), `RESTIC_ZEIT=${new Date().toISOString()}\nRESTIC_FEHLER=\n`);
    r = lauf();
    pruef(r.code === 0 && r.kopien === 0 && /zweiten Server/.test(r.aus), 'keine Kopie hier, alte gelöscht');
    fs.writeFileSync(path.join(bk, '.ziel-status'), `RESTIC_ZEIT=${new Date().toISOString()}\nRESTIC_FEHLER=Verbindung weg\n`);
    r = lauf();
    pruef(r.kopien === 1, 'klappt sie nicht: wieder eine Kopie hier');
    fs.writeFileSync(path.join(bk, '.ziel-status'), `RESTIC_ZEIT=${new Date(Date.now() - 3 * 86400_000).toISOString()}\nRESTIC_FEHLER=\n`);
    r = lauf();
    pruef(r.kopien === 1, 'zuletzt vor 3 Tagen: auch eine Kopie hier');
    fs.rmSync(path.join(bk, '.ziel.conf'));

    console.log('4 Zu wenig Platz');
    conf('DATEIEN=1\n');
    r = lauf({ FAKE_KB: '2000000', FAKE_FREI_KB: '2000000' });
    pruef(r.code === 1 && r.kopien === 1 && r.dumps > 0 && /Zu wenig Platz/.test(r.aus), 'Löschen würde nicht reichen → alte Kopie bleibt, Fehler gemeldet');
    const alt = fs.readdirSync(bk).find((f) => f.startsWith('mitschriften-'));
    fs.rmSync(path.join(bk, alt));
    execFileSync('fallocate', ['-l', '300M', path.join(bk, alt)]);
    r = lauf({ FAKE_KB: '200000', FAKE_FREI_KB: '1100000' });
    pruef(/alte Kopie gelöscht/.test(r.aus), 'Löschen reicht → alte Kopie zuerst weg');

    console.log('5 Einpacken schlägt fehl, alte Datenbank-Backups, ungültige Werte');
    r = lauf();
    r = lauf({ FAKE_TAR_FAIL: '1' });
    pruef(r.code === 1 && r.unfertig === 0 && r.kopien === 1, 'Fehler gemeldet, nichts Halbes übrig, alte Kopie bleibt');
    conf('DB_TAGE=3\nDATEIEN=1\n');
    fs.writeFileSync(path.join(bk, 'sacrelernen-2020-01-01_000000.dump'), 'x');
    execFileSync('touch', ['-d', '-5 days', path.join(bk, 'sacrelernen-2020-01-01_000000.dump')]);
    r = lauf();
    pruef(!fs.existsSync(path.join(bk, 'sacrelernen-2020-01-01_000000.dump')) && /älter als 3 Tage/.test(r.aus), 'Datenbank-Backup älter als 3 Tage gelöscht');
    conf('DB_TAGE=abc; touch /tmp/p62-boese\nDATEIEN=$(touch /tmp/p62-boese)\n');
    r = lauf();
    pruef(r.code === 0 && r.kopien === 1 && !fs.existsSync('/tmp/p62-boese'), 'ungültige Werte → Standard, nichts ausgeführt');

    console.log('5b Zweite Installation (COMPOSE_PROJECT_NAME=prepped): eigene Namen, die von Sacré Coeur bleiben unberührt');
    conf('DB_TAGE=3\nDATEIEN=1\n');
    fs.writeFileSync(path.join(proj, '.env'), 'COMPOSE_PROJECT_NAME=prepped\nPOSTGRES_USER=u\nPOSTGRES_DB=d\n');
    const vorher = fs.readdirSync(bk).filter((f) => /^(sacrelernen|mitschriften)-/.test(f)).sort();
    r = lauf();
    const eigene = fs.readdirSync(bk);
    pruef(r.code === 0 && eigene.filter((f) => /^prepped-\d{4}-\d\d-\d\d_\d{6}\.dump$/.test(f)).length === 1 && eigene.filter((f) => /^prepped-mitschriften-\d{4}-.*\.tar\.gz$/.test(f)).length === 1, 'prepped-<zeit>.dump und prepped-mitschriften-<zeit>.tar.gz');
    pruef(JSON.stringify(fs.readdirSync(bk).filter((f) => /^(sacrelernen|mitschriften)-/.test(f)).sort()) === JSON.stringify(vorher), 'Dateien mit den bisherigen Namen nicht angefasst');
  } finally {
    fs.rmSync(t, { recursive: true, force: true });
  }
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  for (const f of DATEIEN) fs.rmSync(U + f, { force: true });
  try {
    skriptTests();
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  }
  const b = await chromium.launch();
  try {
    console.log('6 Admin: Anzeige und Einstellung');
    const status = { zeit: new Date().toISOString(), commit: 'abc', commitZeit: '', commitText: 'x', updateFehler: '', backupAnzahl: 14, backupLetztes: new Date().toISOString(), backupDbGroesse: 4e6, backupUploadsGroesse: 3.2e9, backupDateienAnzahl: 1, backupOrdnerGroesse: 3.5e9, backupFehler: '', platteGesamt: 47e9, platteFrei: 6e9, ramGesamt: 1e9, ramFrei: 5e8, swapGesamt: 0, betriebszeit: 'up' };
    fs.mkdirSync(U, { recursive: true });
    fs.writeFileSync(U + '.server-status.json', JSON.stringify(status));
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(B + '/admin/system');
    const text = await a.locator('section:has(h2:text-is("Backups"))').innerText();
    pruef(/1 Kopie der Dateien \(3,0 GB\)/.test(text), 'zeigt: 1 Kopie der Dateien mit Größe');
    pruef(/Platz für Backups am Server: 3,3 GB/.test(text) && /frei auf der Platte: 5,6 GB/.test(text), 'zeigt Platz der Backups und freien Platz');
    pruef(/14 Datenbank-Backups \(14 Tage\)/.test(text), 'Standard: 14 Tage');

    await a.locator('#a-dateien').selectOption('0');
    pruef(await a.getByText('Ohne Kopie hier sind die hochgeladenen Dateien dann gar nicht gesichert').isVisible(), 'keine Kopie ohne zweiten Server → Warnung');
    await a.locator('#a-dateien').selectOption('auto');
    await a.fill('#a-tage', '7');
    await a.locator('#aufheben').getByRole('button', { name: 'Speichern' }).click();
    await a.locator('#aufheben .meldung.ok').waitFor();
    pruef(fs.readFileSync(U + '.backup.conf', 'utf8') === 'DB_TAGE=7\nDATEIEN=auto\n', 'gespeichert in uploads/.backup.conf (für backup.sh)');
    pruef(sql(`select count(*) from protokoll where text = 'Backups aufheben: Datenbank 7 Tage, Dateien automatisch'`) >= '1', 'steht im Protokoll');
    await a.reload();
    pruef((await a.locator('#a-tage').inputValue()) === '7', 'nach dem Neuladen: 7 Tage');
    pruef(/14 Datenbank-Backups \(7 Tage\)/.test(await a.locator('section:has(h2:text-is("Backups"))').innerText()), 'Anzeige mit 7 Tagen');

    fs.writeFileSync(U + '.server-status.json', JSON.stringify({ ...status, backupDateienAnzahl: 0, backupUploadsGroesse: 0 }));
    await a.reload();
    pruef(/keine Kopie der Dateien hier/.test(await a.locator('section:has(h2:text-is("Backups"))').innerText()), 'keine Kopie → so angezeigt');

    console.log('7 Nur Admin');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    await l.goto(B + '/admin/system');
    pruef(!l.url().includes('/admin/system') || (await l.locator('#aufheben').count()) === 0, 'Lehrkraft kommt nicht hin');
    pruef(a.__fehler.length === 0, 'keine Fehler im Browser');
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    for (const f of DATEIEN) fs.rmSync(U + f, { force: true });
    sql(`delete from protokoll where text like 'Backups aufheben:%'`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
