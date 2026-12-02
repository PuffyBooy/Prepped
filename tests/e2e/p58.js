// Sicherheit: Ampel (Zwei-Faktor, HTTPS, Updates, Server, Backup außer Haus, Schlüssel, Anmeldungen) mit Weg zur Lösung,
// neuer Hauptschlüssel per Knopf (Bestätigung, Auftrag für den Server, Protokoll), nur für Admins
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const B = 'http://localhost:3000';
const U = path.join(__dirname, '../../uploads') + '/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
const weg = (...n) => n.forEach((x) => { try { fs.rmSync(U + x); } catch {} });
async function login(b, n, pw) { const c = await b.newContext({ viewport: { width: 1300, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }
const ampel = async (p, id) => ({ klasse: await p.locator(`[data-pruefung="${id}"]`).getAttribute('class'), text: await p.locator(`[data-pruefung="${id}"]`).innerText() });
function status(extra = {}) {
  fs.writeFileSync(U + '.server-status.json', JSON.stringify({
    zeit: new Date().toISOString(), commit: 'abc1234', commitZeit: new Date(Date.now() - 86400e3).toISOString(), commitText: 'x', updateFehler: '',
    updateModus: 'auto', updateZeit: new Date(Date.now() - 86400e3).toISOString(), updateOk: '1', updateText: 'Eingespielt',
    resticZeit: new Date().toISOString(), resticFehler: '',
    server: { fail2ban: 'prepped-login,prepped-scanner,sshd', sshPasswort: 'aus', osUpdates: 'an', firewall: 'an' },
    schluessel: { zeit: '', ok: '', text: '', seit: 0 },
    ...extra,
  }));
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  const altStatus = fs.existsSync(U + '.server-status.json') ? fs.readFileSync(U + '.server-status.json') : null;
  const altZiel = fs.existsSync(U + '.backup-ziel.conf') ? fs.readFileSync(U + '.backup-ziel.conf') : null;
  weg('.schluessel-auftrag', '.backup-ziel.conf');
  const b = await chromium.launch();
  try {
    status();
    // ein paar falsche Anmeldungen
    sql(`insert into login_fehlversuch (benutzername) values ('p58-a'), ('p58-a'), ('p58-b')`);
    const a = await login(b, 'admin', 'testtest1234');

    console.log('1 Ampel');
    await a.goto(B + '/admin/sicherheit');
    pruef((await a.locator('.admin-tabs').innerText()).includes('Sicherheit'), 'Tab „Sicherheit“');
    let z = await ampel(a, 'zwei-faktor');
    pruef(z.klasse.includes('warnung') && z.text.includes('Admin 0 von'), 'Zwei-Faktor: Admin ohne → gelb (freiwillig, nie rot)');
    pruef((await a.locator('[data-pruefung="zwei-faktor"] a').getAttribute('href')) === '/konto/sicherheit#zwei-faktor', 'Weg dorthin: Konto → Sicherheit');
    z = await ampel(a, 'https');
    pruef(z.klasse.includes('fehler') && z.text.includes('kein HTTPS'), 'Test-Server ohne HTTPS → rot');
    pruef((await ampel(a, 'fail2ban')).klasse.includes('gut') && (await ampel(a, 'fail2ban')).text.includes('SSH + Lernseite'), 'Sperren: SSH + Lernseite → grün');
    pruef((await ampel(a, 'ssh')).klasse.includes('gut') && (await ampel(a, 'os')).klasse.includes('gut') && (await ampel(a, 'firewall')).klasse.includes('gut'), 'SSH, Server-Updates, Firewall grün');
    z = await ampel(a, 'backup');
    pruef(z.klasse.includes('warnung') && z.text.includes('keins'), 'kein Backup außer Haus → gelb');
    z = await ampel(a, 'anmeldungen');
    pruef(z.text.includes('3') && z.text.includes('Bei 2 Benutzernamen'), `falsche Anmeldungen gezählt (${z.text.replace(/\n/g, ' ')})`);
    pruef((await ampel(a, 'schluessel')).text.includes('nie gewechselt'), 'Schlüssel: nie gewechselt');

    console.log('2 Server ohne Härtung, Backup unverschlüsselt');
    status({ server: { fail2ban: 'sshd', sshPasswort: 'an', osUpdates: 'aus', firewall: 'aus' }, updateFehler: 'def5678' });
    fs.writeFileSync(U + '.backup-ziel.conf', 'AKTIV=1\nHOST=backup.example.at\nPORT=22\nNUTZER=prepped\nORDNER=/srv/prepped\nBEHALTEN=14\nRESTIC=0\n');
    await a.reload();
    pruef((await ampel(a, 'fail2ban')).klasse.includes('warnung') && (await ampel(a, 'fail2ban')).text.includes('haerten.sh'), 'nur SSH-Sperre → gelb mit Hinweis auf haerten.sh');
    pruef((await ampel(a, 'ssh')).klasse.includes('warnung'), 'SSH mit Passwort → gelb');
    pruef((await ampel(a, 'os')).klasse.includes('fehler'), 'keine Server-Updates → rot');
    pruef((await ampel(a, 'updates')).klasse.includes('fehler'), 'Update fehlgeschlagen → rot');
    z = await ampel(a, 'backup');
    pruef(z.klasse.includes('warnung') && z.text.includes('unverschlüsselt'), 'Backup außer Haus unverschlüsselt → gelb');
    pruef((await a.locator('main').innerText()).match(/\d+ Punkte zum Anschauen/), 'Zusammenfassung oben');

    console.log('3 Neuer Hauptschlüssel');
    const s = a.locator('#schluessel');
    await a.fill('#schluessel-bestaetigung', 'ja');
    await s.getByRole('button', { name: 'Neuen Schlüssel erzeugen' }).click();
    await a.waitForTimeout(1000);
    pruef((await s.innerText()).includes('WECHSELN eintippen') && !fs.existsSync(U + '.schluessel-auftrag'), 'ohne richtiges Wort kein Auftrag');
    await a.fill('#schluessel-bestaetigung', 'wechseln');
    await s.getByRole('button', { name: 'Neuen Schlüssel erzeugen' }).click();
    await a.waitForTimeout(1200);
    pruef(fs.existsSync(U + '.schluessel-auftrag'), 'Auftrag für den Server abgelegt');
    pruef((await s.innerText()).includes('alle abgemeldet'), 'Hinweis: alle werden abgemeldet');
    pruef(sql(`select count(*) from protokoll where stufe='warnung' and text='Neuer Hauptschlüssel angefordert'`) === '1', 'steht im Protokoll (Warnung)');
    await a.reload();
    pruef((await s.innerText()).includes('Angefordert'), 'nach Neuladen: angefordert');
    weg('.schluessel-auftrag');
    status({ schluessel: { zeit: new Date().toISOString(), ok: '1', text: 'Neuer Schlüssel aktiv: 12 Werte umgeschlüsselt, alle abgemeldet.', seit: Math.round(Date.now() / 1000) } });
    await a.reload();
    pruef((await a.locator('#schluessel-stand').innerText()).includes('12 Werte umgeschlüsselt') && (await ampel(a, 'schluessel')).text.includes('heute gewechselt'), 'Ergebnis des Servers angezeigt');
    pruef(a.__fehler.length === 0, 'keine Fehler im Browser' + (a.__fehler.length ? ': ' + a.__fehler.join(' | ') : ''));

    console.log('4 Nur für Admins');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    await l.goto(B + '/admin/sicherheit');
    pruef(!l.url().includes('/admin/sicherheit') || !(await l.locator('#schluessel').count()), 'Lehrkraft sieht die Seite nicht');
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    weg('.schluessel-auftrag');
    if (altStatus) fs.writeFileSync(U + '.server-status.json', altStatus); else weg('.server-status.json');
    if (altZiel) fs.writeFileSync(U + '.backup-ziel.conf', altZiel); else weg('.backup-ziel.conf');
    sql(`delete from login_fehlversuch where benutzername like 'p58-%'`);
    sql(`delete from protokoll where text = 'Neuer Hauptschlüssel angefordert'`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
