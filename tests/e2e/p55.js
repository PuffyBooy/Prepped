// Admin → Updates (Version, neue Änderungen, Knopfdruck, Rückweg, Testsystem) und Zustand & Backup (lückenlose Sicherung,
// Zeitpunkt zurücksetzen, verschlüsselte Sicherung) – mit einer vorgegebenen Server-Meldung wie von scripts/server-pflege.sh
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const REPO = require('path').resolve(__dirname, '../..');
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
const U = REPO + '/uploads/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw) { const c = await b.newContext({ viewport: { width: 1300, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); p.on('dialog', (d) => d.accept()); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); await p.waitForTimeout(300); return p; }
const da = (n) => fs.existsSync(U + n);
const weg = (...n) => n.forEach((x) => { try { fs.rmSync(U + x); } catch {} });
const AUFTRAEGE = ['.update-auftrag', '.update-zurueck-auftrag', '.update.conf', '.testsystem-auftrag', '.zurueck-auftrag', '.restic-jetzt', '.update-laeuft'];
const vorStunden = (h) => new Date(Date.now() - h * 3600_000).toISOString();
const unix = (h) => Math.round((Date.now() - h * 3600_000) / 1000);

function status(extra = {}) {
  fs.writeFileSync(U + '.server-status.json', JSON.stringify({
    zeit: new Date().toISOString(), commit: 'abc1234', commitZeit: vorStunden(30), commitText: 'Lange Seiten fortsetzen', updateFehler: '',
    backupAnzahl: 3, backupLetztes: vorStunden(5), backupDbGroesse: 2e6, backupUploadsGroesse: 9e6, backupFehler: '',
    platteGesamt: 4e10, platteFrei: 2e10, ramGesamt: 2e9, ramFrei: 1e9, swapGesamt: 1e9, betriebszeit: 'up 3 days',
    zielSchluessel: 'ssh-ed25519 AAAAtest prepped', zielLetztes: vorStunden(5),
    updateModus: 'auto',
    updateNeu: [{ hash: 'def5678', zeit: vorStunden(1), text: 'P55 Neue Funktion' }, { hash: 'aaa1111', zeit: vorStunden(2), text: 'P55 Fehler behoben' }],
    updateZeit: vorStunden(30), updateOk: '1', updateText: 'Eingespielt: abc1234 Lange Seiten fortsetzen', updateDauer: '240',
    version: 'abc1234 Lange Seiten fortsetzen', vorher: '9f9f9f9 Ältere Version', vorherBild: true,
    testsystem: { zustand: 'aus', text: '', zeit: '', version: '', port: 3020, laeuft: false, adresse: 'https://test.prepped.example.at' },
    resticZeit: vorStunden(1), resticFehler: '', resticText: 'Added to the repository: 1.2 MiB', resticPruefung: vorStunden(20), resticLaeuft: '', resticPasswort: 'P55GeheimesPasswort42',
    sicherung: { grund: { ok: true, zeit: vorStunden(5), text: 'grund-….tar.gz (4 MB)' }, test: { ok: true, zeit: vorStunden(4), text: 'grund-….tar.gz + Archiv: 29 Personen, 54 Tabellen' } },
    lueckenlos: { archiv: true, grundAnzahl: 3, aelteste: unix(72), neueste: unix(5), walZeit: unix(0.05), walMb: 42 },
    ...extra,
  }));
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  weg(...AUFTRAEGE);
  const altStatus = fs.existsSync(U + '.server-status.json') ? fs.readFileSync(U + '.server-status.json') : null;
  const altZiel = fs.existsSync(U + '.backup-ziel.conf') ? fs.readFileSync(U + '.backup-ziel.conf') : null;
  const b = await chromium.launch();
  try {
    status();
    const a = await login(b, 'admin', 'testtest1234');

    console.log('1 Admin → Einstellungen → Updates');
    await a.goto(B + '/admin/updates');
    let t = await a.locator('main').innerText();
    pruef(t.includes('Jetzt läuft: abc1234') && t.includes('Lange Seiten fortsetzen'), 'zeigt die laufende Version');
    pruef(t.includes('Letztes Update') && t.includes('(4 min)'), 'letztes Update mit Dauer');
    pruef(t.includes('2 Änderungen') && t.includes('P55 Neue Funktion') && t.includes('def5678'), 'neue Änderungen von GitHub aufgelistet');
    pruef(t.includes('kommen in den nächsten Minuten von selbst'), 'automatisch: Hinweis, dass sie von selbst kommen');
    await a.locator('input[name=modus][value=knopf]').check();
    await a.waitForTimeout(1500);
    pruef(da('.update.conf') && fs.readFileSync(U + '.update.conf', 'utf8') === 'MODUS=knopf\n', 'Modus „nur auf Knopfdruck“ gespeichert');
    await a.reload();
    pruef(await a.locator('input[name=modus][value=knopf]').isChecked(), 'Modus bleibt nach dem Neuladen');
    await a.getByRole('button', { name: 'Jetzt aktualisieren' }).click();
    await a.waitForTimeout(1200);
    pruef(da('.update-auftrag'), '„Jetzt aktualisieren“ legt den Auftrag für den Server ab');
    pruef((await a.locator('main').innerText()).includes('Die Seite bleibt dabei erreichbar'), 'Meldung: Seite bleibt erreichbar');
    await a.getByRole('button', { name: 'Zurück zur vorigen Version' }).click();
    await a.waitForTimeout(1200);
    pruef(da('.update-zurueck-auftrag'), '„Zurück zur vorigen Version“ legt den Auftrag ab (nach Rückfrage)');
    pruef(sql(`select count(*) from protokoll where text like 'Zurück zur vorigen Version angefordert (9f9f9f9%'`) === '1', 'Rückweg steht im Protokoll');
    weg('.update-zurueck-auftrag');
    // nach dem Rücksprung: die ältere läuft, die neuere ist aufgehoben
    status({ updateText: 'Zurück zur vorigen Version: 9f9f9f9', version: '9f9f9f9 Ältere Version', vorher: 'abc1234 Lange Seiten fortsetzen' });
    await a.reload();
    t = await a.locator('main').innerText();
    pruef(t.includes('Jetzt läuft: 9f9f9f9 Ältere Version'), 'nach dem Rücksprung: zeigt die wirklich laufende Version');
    pruef(t.includes('Wieder vor') && (await a.getByRole('button', { name: 'Wieder auf die neuere Version' }).count()) === 1, 'Knopf „Wieder auf die neuere Version“');
    status();
    await a.reload();

    console.log('2 Testsystem');
    await a.getByRole('button', { name: 'Mit der neuen Version starten' }).click();
    await a.waitForTimeout(1200);
    pruef(da('.testsystem-auftrag') && fs.readFileSync(U + '.testsystem-auftrag', 'utf8') === 'start-neu', 'Testsystem mit neuer Version angefordert');
    weg('.testsystem-auftrag');
    status({ testsystem: { zustand: 'laeuft', text: 'Läuft seit 23.11. 16:00, Daten vom selben Zeitpunkt.', zeit: new Date().toISOString(), version: 'def5678 (neu)', port: 3020, laeuft: true, adresse: 'https://test.prepped.example.at' } });
    await a.reload();
    t = await a.locator('#testsystem').innerText();
    pruef(t.includes('Läuft mit def5678 (neu)') && t.includes('https://test.prepped.example.at'), 'laufendes Testsystem mit Version und Adresse');
    await a.getByRole('button', { name: 'Löschen' }).click();
    await a.waitForTimeout(1200);
    pruef(fs.readFileSync(U + '.testsystem-auftrag', 'utf8') === 'stopp', 'Löschen angefordert (nach Rückfrage)');

    console.log('3 Zustand & Backup: lückenlose Sicherung');
    await a.goto(B + '/admin/system');
    t = await a.locator('#lueckenlos').innerText();
    pruef(t.includes('Wiederherstellbar ab') && t.includes('Archiv 42 MB') && t.includes('3 Grundsicherungen'), 'Stand der lückenlosen Sicherung');
    pruef((await a.locator('#wiederherstellungstest').innerText()).includes('29 Personen'), 'Ergebnis des Wiederherstellungstests');
    pruef((await a.locator('.ampel', { has: a.locator('.name', { hasText: /^Backup$/ }) }).innerText()).includes('Wiederherstellung getestet'), 'Ampel Backup: Wiederherstellung getestet');
    // Zeitpunkt zurücksetzen: Bestätigung, Zukunft, zu weit zurück, richtig
    const z = a.locator('#lueckenlos form');
    const wien = (msVorher) => new Date(Date.now() - msVorher).toLocaleString('sv-SE', { timeZone: 'Europe/Vienna' }).slice(0, 16).replace(' ', 'T');
    await a.fill('#zurueck-zeit', wien(2 * 3600_000));
    await a.fill('#zurueck-bestaetigung', 'ja');
    await z.getByRole('button', { name: 'Zurücksetzen' }).click();
    await a.waitForTimeout(800);
    pruef((await z.innerText()).includes('ZURÜCK eintippen') && !da('.zurueck-auftrag'), 'ohne „ZURÜCK“ passiert nichts');
    await a.fill('#zurueck-zeit', wien(5 * 24 * 3600_000));
    await a.fill('#zurueck-bestaetigung', 'ZURÜCK');
    await z.getByRole('button', { name: 'Zurücksetzen' }).click();
    await a.waitForTimeout(800);
    pruef((await z.innerText()).includes('So weit zurück geht es nicht') && !da('.zurueck-auftrag'), 'vor der ältesten Grundsicherung: abgelehnt');
    await a.fill('#zurueck-zeit', wien(2 * 3600_000));
    await a.fill('#zurueck-bestaetigung', 'zurück');
    await z.getByRole('button', { name: 'Zurücksetzen' }).click();
    await a.waitForTimeout(1200);
    const auftrag = da('.zurueck-auftrag') ? fs.readFileSync(U + '.zurueck-auftrag', 'utf8') : '';
    const soll = new Date(Math.floor((Date.now() - 2 * 3600_000) / 60_000) * 60_000);
    pruef(/^\d{4}-\d\d-\d\d \d\d:\d\d:00\+00$/.test(auftrag) && Math.abs(new Date(auftrag.replace(' ', 'T').replace('+00', 'Z')) - soll) < 120_000, `Auftrag mit dem Zeitpunkt in UTC (${auftrag})`);
    pruef(sql(`select count(*) from protokoll where stufe='warnung' and text like 'Datenbank zurücksetzen angefordert%'`) === '1', 'als Warnung im Protokoll');
    await a.reload();
    pruef((await a.locator('#lueckenlos').innerText()).includes('Angefordert: zurück auf'), 'Seite zeigt den Auftrag');
    await a.getByRole('button', { name: 'Doch nicht' }).click();
    await a.waitForTimeout(800);
    pruef(!da('.zurueck-auftrag'), '„Doch nicht“ nimmt den Auftrag zurück');

    console.log('4 Verschlüsselte Sicherung');
    fs.writeFileSync(U + '.backup-ziel.conf', 'AKTIV=1\nHOST=backup.example.at\nPORT=22\nNUTZER=ubuntu\nORDNER=prepped-backups\nBEHALTEN=10\nRESTIC=1\n');
    await a.reload();
    t = await a.locator('#verschluesselt').innerText();
    pruef(t.includes('Letzte verschlüsselte Sicherung') && t.includes('1.2 MiB') && t.includes('geprüft'), 'Stand der verschlüsselten Sicherung');
    pruef(!(await a.locator('main').innerText()).includes('P55GeheimesPasswort42'), 'Passwort steht nicht einfach auf der Seite');
    await a.getByRole('button', { name: 'Passwort anzeigen' }).click();
    await a.waitForSelector('#restic-passwort');
    pruef((await a.locator('#restic-passwort').innerText()) === 'P55GeheimesPasswort42', 'Passwort auf Knopfdruck');
    pruef(sql(`select count(*) from protokoll where text like 'Passwort der verschlüsselten Sicherung angezeigt%'`) === '1', 'Anzeigen wird protokolliert');
    await a.locator('#verschluesselt').getByRole('button', { name: 'Jetzt sichern' }).click();
    await a.waitForTimeout(800);
    pruef(da('.restic-jetzt'), '„Jetzt sichern“ legt den Auftrag ab');
    pruef(await a.locator('input[name=verschluesselt]').isChecked(), 'Schalter „verschlüsselt“ ist standardmäßig an');

    console.log('5 Fehler sichtbar');
    status({ sicherung: { test: { ok: false, zeit: vorStunden(4), text: 'Die Wiederherstellung wurde nicht fertig' } }, resticFehler: 'Fatal: wrong password', lueckenlos: { archiv: false, grundAnzahl: 0, aelteste: null, neueste: null, walZeit: null, walMb: 0 } });
    await a.reload();
    t = await a.locator('main').innerText();
    pruef(t.includes('Das Archiv ist noch aus') && t.includes('bash scripts/deploy.sh'), 'Archiv aus: Hinweis mit Befehl');
    pruef(t.includes('Fatal: wrong password'), 'Fehler der verschlüsselten Sicherung');
    pruef((await a.locator('.ampel', { has: a.locator('.name', { hasText: /^Backup$/ }) }).getAttribute('class')).includes('warnung'), 'Ampel Backup gelb bei gescheitertem Test');

    console.log('6 Gesundheit');
    const g = await a.request.get(B + '/api/gesund');
    pruef(g.status() === 200 && (await g.text()) === 'ok', '/api/gesund antwortet ohne Anmeldung');
    const anon = await b.newContext();
    const g2 = await anon.request.get(B + '/api/gesund');
    pruef(g2.status() === 200, '… auch ganz ohne Cookie');
    await anon.close();
    pruef(a.__fehler.length === 0, 'keine Fehler im Browser' + (a.__fehler.length ? ': ' + a.__fehler.join(' | ') : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    weg(...AUFTRAEGE);
    if (altStatus) fs.writeFileSync(U + '.server-status.json', altStatus); else weg('.server-status.json');
    if (altZiel) fs.writeFileSync(U + '.backup-ziel.conf', altZiel); else weg('.backup-ziel.conf');
    sql(`delete from protokoll where text like 'Zurück zur vorigen Version angefordert%' or text like 'Datenbank zurücksetzen%' or text like 'Passwort der verschlüsselten%' or text like 'Testsystem:%' or text like 'Updates:%' or text like 'Update angefordert%' or text like 'Verschlüsselte Sicherung angefordert%'`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
