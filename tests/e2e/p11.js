const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const REPO = require('path').resolve(__dirname, '../..');
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
const B = 'http://localhost:3000', S = __dirname + '/shots/', D = __dirname + '/dateien/';
const U = REPO + '/uploads/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execSync(`psql ${DB} -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
const qp = (s) => s.replace(/=\r?\n/g, '').replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
const mails = () => { try { return fs.readFileSync(__dirname + '/mails.log', 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse).map(m => ({ ...m, msg: qp(m.msg) })); } catch { return []; } };
async function neu(b) { const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } }); await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await ctx.newPage(); p.on('pageerror', e => { fail++; console.log('  PAGEERROR', e.message); }); p.on('dialog', d => d.accept()); return p; }
async function login(b, n, pw) { const p = await neu(b); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/', { timeout: 15000 }); return p; }
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ');
const letzt = () => JSON.parse(fs.readFileSync(__dirname + '/mock-letzt.json', 'utf8'));
const C = 'tznc4rBnB2lFDtDJ7BWzrkMVWIeK80oO';

(async () => {
  for (const f of ['.server-status.json', '.backup-ziel.conf', '.backup-ziel-test', '.backup-ziel-neu', '.backup-download-auftrag']) fs.rmSync(U + f, { force: true });
  fs.rmSync(U + '.backup-download', { recursive: true, force: true });
  sql(`delete from klassen_mitglied where klasse_id=15 and user_id='${C}'; delete from ki_auftrag where art='neu' and status='uebernommen'; update stoff_seite set bloecke = coalesce((select jsonb_agg(x) from jsonb_array_elements(bloecke) x where x->>'typ' <> 'link'), '[]'::jsonb) where id=5; delete from material where art='link' and titel in ('Mitschrift Stunde 3','GeoGebra-Link','Noch ein Video'); delete from material where dateiname like '%.goodnotes'`);
  const b = await chromium.launch();
  const a = await login(b, 'admin', 'testtest1234');

  console.log('1 Bestehende Schüler: Einladung statt direkt aufnehmen (Kinderschutz, Audit K3/SEC-02)');
  sql(`delete from einladung where klasse_id=15 and notiz='Einladung an @schueler.c'`);
  await a.goto(B + '/unterricht/15');
  let vorher = mails().length;
  const such = a.locator('input[aria-label^="Schüler suchen"]');
  await such.fill('c@x.at');
  await a.waitForSelector('.nutzer-treffer li[role=option]', { timeout: 8000 });
  await such.press('Enter');
  // auf die Meldung der Aktion warten – „schon ein Konto“ steht auch im Hilfetext unter der Suche
  await a.waitForSelector('.meldung:has-text("schon ein Konto")', { timeout: 8000 }).catch(() => {});
  let t = await text(a);
  pruef(t.includes('Einladung') && t.includes('schueler.c'), 'schueler.c (Account aus 8c) per Suche eingeladen');
  pruef(sql(`select count(*) from klassen_mitglied where klasse_id=15 and user_id='${C}'`) === '0', 'NICHT ohne Zustimmung in 9a');
  pruef(sql(`select count(*) from klassen_mitglied where klasse_id=16 and user_id='${C}'`) === '1', 'bleibt in 8c');
  pruef(sql(`select max_nutzungen||' '||rolle from einladung where klasse_id=15 and notiz='Einladung an @schueler.c'`) === '1 mitglied', 'Einladung für genau diese Klasse, 1 Nutzung');
  pruef(sql(`select count(*) from "user" where email='c@x.at'`) === '1', 'kein doppelter Account angelegt');
  await a.waitForTimeout(2500);
  pruef(mails().slice(vorher).some(m => m.to.includes('c@x.at') && m.msg.includes('/einladung/')), 'schueler.c bekommt den Einladungslink per Mail');
  sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (15, '${C}', 'schueler')`); // wie nach dem Annehmen
  await a.goto(B + '/unterricht/15');
  await such.fill('schueler.c');
  await a.waitForSelector('.nutzer-treffer >> text=Niemand gefunden', { timeout: 8000 }).catch(() => {});
  pruef((await text(a, '.nutzer-treffer')).includes('Niemand gefunden'), 'wer schon drin ist, wird nicht mehr angeboten');
  await such.fill('b@schule.at');
  await a.waitForSelector('.nutzer-treffer >> text=Niemand gefunden', { timeout: 8000 }).catch(() => {});
  pruef((await text(a, '.nutzer-treffer')).includes('Niemand gefunden'), 'Lehrkraft-Accounts werden nicht als Schüler angeboten');
  sql(`delete from klassen_mitglied where klasse_id=15 and user_id='${C}'; delete from einladung where klasse_id=15 and notiz='Einladung an @schueler.c'`);

  console.log('2 E-Mail bestätigen (Admin)');
  sql(`update "user" set email_verified=false where id='${C}'`); // unabhängig davon, was frühere Tests mit schueler.c gemacht haben
  await a.goto(B + '/admin/nutzer');
  const zeile = a.locator('tr', { hasText: 'schueler.c' });
  pruef((await zeile.innerText()).includes('unbestätigt'), 'unbestätigte Adresse markiert');
  vorher = mails().length;
  await zeile.locator('.la-menue > summary').click(); // Aktionen stecken im ⋯-Menü der Zeile
  await zeile.getByRole('button', { name: /Bestätigung schicken/ }).click();
  await a.waitForTimeout(3000);
  pruef(mails().slice(vorher).some(m => m.to.includes('c@x.at') && m.msg.includes('Ist das deine Adresse?')), 'Bestätigungs-Mail verschickt');
  await zeile.getByRole('button', { name: /als bestätigt/ }).click(); await a.waitForTimeout(1500);
  pruef(sql(`select email_verified from "user" where id='${C}'`) === 't', 'als bestätigt markiert');
  sql(`update "user" set email_verified=false where id='${C}'`);

  console.log('3 Lehrkräfte: Fächer und Klassen sichtbar');
  await a.goto(B + '/admin/nutzer');
  pruef((await a.locator('tr', { hasText: 'lehrerin' }).first().innerText()).includes('Mathematik 9a'), 'Admin-Nutzerliste: Kurse der Lehrerin');
  pruef((await a.locator('tr', { hasText: 'schueler.a' }).first().innerText()).includes('Klasse 9a'), 'Admin-Nutzerliste: Klasse des Schülers');
  const l = await login(b, 'lehrerin', 'lehrerin1234');
  await l.goto(B + '/unterricht');
  t = await text(l, 'main header');
  pruef(t.includes('Du unterrichtest') && t.includes('Mathematik') && t.includes('9a'), 'Unterricht: „Du unterrichtest Mathematik in 9a“');

  console.log('4 Cookies / Datenschutz');
  await l.goto(B + '/datenschutz');
  t = await text(l);
  pruef(t.includes('prepped_cookies') && t.includes('prepped_ansicht') && t.includes('Links zu anderen Seiten'), 'Datenschutz: Cookie-Liste, Links');

  console.log('5 Backup herunterladen');
  await a.goto(B + '/admin/system');
  await a.getByRole('button', { name: 'Sicherung zum Herunterladen vorbereiten' }).click();
  await a.waitForSelector('text=In 2–3 Minuten', { timeout: 8000 });
  pruef(fs.existsSync(U + '.backup-download-auftrag'), 'Auftrag für den Server liegt bereit');
  // so wie server-pflege.sh: Datei bereitlegen
  fs.mkdirSync(U + '.backup-download', { recursive: true });
  fs.writeFileSync(U + '.backup-download/sacrelernen-2026-11-16_030000.dump', 'PGDMP-testinhalt');
  fs.rmSync(U + '.backup-download-auftrag');
  await a.reload();
  const href = await a.getByRole('link', { name: /Datenbank herunterladen/ }).getAttribute('href');
  let r = await a.request.get(B + href);
  pruef(r.status() === 200 && (await r.text()) === 'PGDMP-testinhalt' && r.headers()['content-disposition'].includes('attachment'), 'Admin lädt die Sicherung herunter');
  pruef((await l.request.get(B + href)).status() === 403, 'Lehrerin: 403');
  pruef((await a.request.get(B + '/api/admin/backup?name=../../.env')).status() === 404, 'fremder Pfad: 404');
  await a.goto(B + '/admin/protokoll');
  pruef((await text(a)).includes('Datenbank-Sicherung sacrelernen-2026-11-16_030000.dump heruntergeladen'), 'Download steht im Protokoll');

  console.log('6 Backup auf einen zweiten Server (SSH)');
  await a.goto(B + '/admin/system');
  pruef((await text(a, '#backup-ziel')).includes('noch keinen Schlüssel'), 'ohne Server-Meldung: Hinweis statt Schlüssel');
  const status = { zeit: new Date().toISOString(), commit: 'abc', commitZeit: '', commitText: 'x', updateFehler: '', backupAnzahl: 3, backupLetztes: new Date().toISOString(), backupDbGroesse: 1000, backupUploadsGroesse: 2000, backupFehler: '', platteGesamt: 1e11, platteFrei: 5e10, ramGesamt: 1e9, ramFrei: 5e8, swapGesamt: 0, betriebszeit: 'up', zielSchluessel: 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIDcRrFcDBwGhOQdI92NOOjlSD5q+Tr7ed1uYIcXOgSDZ prepped-backup@vm' };
  fs.writeFileSync(U + '.server-status.json', JSON.stringify(status));
  await a.reload();
  t = await text(a, '#backup-ziel');
  pruef(t.includes("echo 'restrict ssh-ed25519 AAAA") && t.includes('authorized_keys'), 'Befehl mit eingeschränktem Schlüssel zum Kopieren');
  await a.fill('#z-host', 'https://backup.example.at');
  await a.fill('#z-nutzer', 'ubuntu');
  await a.locator('#backup-ziel input[name=aktiv]').check();
  await a.locator('#backup-ziel').getByRole('button', { name: 'Speichern' }).click();
  await a.waitForSelector('#backup-ziel .meldung.fehler', { timeout: 8000 });
  pruef((await text(a, '#backup-ziel')).includes('ohne https://'), 'falsche Adresse abgelehnt');
  await a.fill('#z-host', 'backup.example.at');
  await a.fill('#z-ordner', 'x; rm -rf /');
  await a.locator('#backup-ziel').getByRole('button', { name: 'Speichern' }).click(); await a.waitForTimeout(1200);
  pruef((await text(a, '#backup-ziel')).includes('ohne Leerzeichen und Umlaute'), 'gefährlicher Ordnername abgelehnt');
  await a.fill('#z-ordner', 'prepped-backups');
  await a.fill('#z-behalten', '10');
  await a.locator('#backup-ziel').getByRole('button', { name: 'Speichern' }).click();
  await a.waitForSelector('text=ob die Verbindung klappt', { timeout: 8000 });
  const conf = fs.readFileSync(U + '.backup-ziel.conf', 'utf8');
  pruef(conf === 'AKTIV=1\nHOST=backup.example.at\nPORT=22\nNUTZER=ubuntu\nORDNER=prepped-backups\nBEHALTEN=10\nRESTIC=1\n', 'Einstellungen für den Server gespeichert (verschlüsselt standardmäßig an)');
  pruef(fs.existsSync(U + '.backup-ziel-test'), 'Verbindungstest automatisch angefordert');
  // so wie server-pflege.sh nach dem Test
  fs.rmSync(U + '.backup-ziel-test');
  fs.writeFileSync(U + '.server-status.json', JSON.stringify({ ...status, zielTest: 'Der Zielserver lässt den Schlüssel nicht herein – ist er dort in ~/.ssh/authorized_keys von „ubuntu“ eingetragen?', zielTestOk: '0', zielTestZeit: new Date().toISOString() }));
  await a.reload();
  pruef((await text(a, '#backup-ziel')).includes('lässt den Schlüssel nicht herein'), 'Test-Ergebnis (Fehler) sichtbar');
  await a.getByRole('button', { name: 'Verbindung testen' }).click(); await a.waitForTimeout(1200);
  pruef(fs.existsSync(U + '.backup-ziel-test'), '„Verbindung testen“ gibt dem Server Bescheid');
  fs.rmSync(U + '.backup-ziel-test');
  fs.writeFileSync(U + '.server-status.json', JSON.stringify({ ...status, zielTest: 'Verbindung klappt, Ordner ist beschreibbar, 120G frei.', zielTestOk: '1', zielTestZeit: new Date().toISOString(), zielLetztes: new Date().toISOString(), zielLetztesName: 'sacrelernen-2026-11-16_030000.dump', zielAnzahl: '1', zielFingerabdruck: 'SHA256:qQs0HJQ' }));
  await a.reload();
  t = await text(a, '#backup-ziel');
  pruef(t.includes('Verbindung klappt') && t.includes('Letzte Übertragung') && t.includes('1 Backups am Zielserver') && t.includes('SHA256:qQs0HJQ'), 'Erfolg, letzte Übertragung und Fingerabdruck sichtbar');
  await a.getByRole('button', { name: 'Funktionstest starten' }).click();
  await a.waitForSelector('.pruef-liste', { timeout: 20000 });
  pruef((await text(a, '.pruef-liste')).includes('Backup auf zweitem Server') && (await text(a, '.pruef-liste')).includes('nach backup.example.at'), 'Funktionstest prüft das Backup am zweiten Server');
  await a.screenshot({ path: S + 'p11-system.png', fullPage: true });

  console.log('7 Links (GoodNotes, GeoGebra, Webseiten)');
  await l.goto(B + '/unterricht/stoff/thema/mathematik/lineare-funktionen');
  await l.fill('input[name=url]', 'https://share.goodnotes.com/s/AbC123xyz');
  await l.fill('input[name=titel]', 'Mitschrift Stunde 3');
  await l.getByRole('button', { name: '+ Link' }).click();
  await l.waitForSelector('text=Link gespeichert', { timeout: 8000 });
  pruef((await l.locator('.material-liste li', { hasText: 'Mitschrift Stunde 3' }).innerText()).includes('🔗'), 'GoodNotes-Link im Material (🔗)');
  await l.fill('input[name=url]', 'https://www.geogebra.org/m/abcdef'); await l.fill('input[name=titel]', '');
  await l.getByRole('button', { name: '+ Link' }).click(); await l.waitForTimeout(1500);
  pruef((await text(l)).includes('GeoGebra-Link'), 'ohne Titel: „GeoGebra-Link“');
  await l.fill('input[name=url]', 'javascript:alert(1)');
  await l.getByRole('button', { name: '+ Link' }).click(); await l.waitForTimeout(1200);
  pruef(sql("select count(*) from material where url like 'javascript%'") === '0', 'javascript:-Link abgelehnt');
  await l.fill('input[name=url]', 'https://youtu.be/dQw4w9WgXcQ'); await l.fill('input[name=titel]', 'Noch ein Video');
  await l.getByRole('button', { name: '+ Link' }).click(); await l.waitForTimeout(1500);
  pruef((await l.locator('.material-liste li', { hasText: 'Noch ein Video' }).innerText()).includes('▶'), 'YouTube bleibt ein Video-Link (▶)');

  console.log('8 Baustein „Link“');
  await l.goto(B + '/unterricht/stoff/seite/5');
  await l.locator('.bk-einfuegen select').last().selectOption('link');
  const blk = l.locator('.bk-block').last();
  await blk.locator('select').selectOption({ label: 'Mitschrift Stunde 3' });
  pruef((await blk.locator('input').first().inputValue()).includes('share.goodnotes.com'), 'gespeicherten Link ausgewählt');
  await blk.locator('input').last().fill('Das Heft aus der Stunde');
  const vid = await blk.evaluate(e => [...e.querySelectorAll('select')].length);
  await l.keyboard.press('Control+s');
  await l.waitForSelector('text=Gespeichert ✓', { timeout: 8000 });
  pruef(true, 'Seite mit Link gespeichert');
  await l.locator('.bk-einfuegen select').last().selectOption('link');
  await l.locator('.bk-block').last().locator('input').first().fill('javascript:alert(1)');
  pruef((await text(l)).includes('der mit https:// beginnt'), 'Editor warnt bei ungültigem Link');
  await l.keyboard.press('Control+s'); await l.waitForTimeout(1500);
  pruef((await text(l)).includes('keine gültige Adresse'), 'Server speichert ungültigen Link nicht');
  pruef(!sql('select bloecke::text from stoff_seite where id=5').includes('javascript'), 'kein javascript: in der Datenbank');
  const sa = await login(b, 'schueler.a', 'schueler.apass1');
  await sa.goto(B + '/mathematik/lineare-funktionen/lineare-funktionen');
  const karte = sa.locator('a.bk-datei', { hasText: 'Mitschrift Stunde 3' });
  pruef(await karte.count() === 1, 'Schüler sieht die Link-Karte');
  pruef((await karte.getAttribute('href')) === 'https://share.goodnotes.com/s/AbC123xyz' && (await karte.getAttribute('target')) === '_blank' && (await karte.getAttribute('rel')).includes('noopener'), 'öffnet in neuem Fenster (noopener)');
  pruef((await karte.innerText()).includes('GoodNotes') && (await karte.innerText()).includes('Das Heft aus der Stunde'), 'zeigt Dienst und Beschreibung');
  await sa.screenshot({ path: S + 'p11-link.png', fullPage: true });

  console.log('9 GoodNotes-Datei: KI liest eingebettete PDFs und Bilder');
  const th = 'mathematik/lineare-funktionen';
  for (const n of ['heft.goodnotes', 'nurhand.goodnotes']) {
    r = await l.request.put(B + `/api/material/hochladen?name=${n}&urheberrecht=1&thema=${encodeURIComponent(th)}`, { data: fs.readFileSync(D + n) });
    pruef(r.status() === 200, `${n} hochgeladen`);
  }
  await l.goto(B + '/unterricht/stoff/thema/mathematik/lineare-funktionen');
  pruef((await l.locator('.material-liste li', { hasText: 'heft.goodnotes' }).innerText()).includes('KI liest eingebettete PDFs und Bilder'), 'Material-Liste erklärt, was die KI liest');
  await l.locator('details.ns-genau').evaluate((d) => { d.open = true; }); // „Nur eine bestimmte Art bauen …“ aufklappen
  await l.selectOption('#ki-vorlage', 'stoff');
  for (const n of ['heft', 'nurhand']) await l.locator('.material-wahl label', { hasText: n }).locator('input').check();
  await l.fill('#ki-auftrag', 'Aus dem GoodNotes-Heft bitte.');
  // „Gleich dazu erstellen“ abwählen – hier geht es nur um die Seite selbst (sonst wäre die letzte KI-Anfrage die der Lernkarten)
  for (const c of await l.locator('input[name=dazu]').all()) await c.uncheck();
  await l.getByRole('button', { name: /Seite bauen lassen/ }).click();
  await l.waitForSelector('text=Neue Seite fertig', { timeout: 30000 });
  const m = letzt();
  pruef(m.typen.includes('document') && m.typen.includes('image'), 'eingebettetes PDF und Bild gehen an die KI: ' + m.typen.join(','));
  pruef(m.typen.filter(x => x === 'image').length === 1, 'Vorschaubild (thumbnail) wird ausgelassen');
  pruef(m.texte.includes('eingebettetes PDF'), 'KI weiß, woher es kommt');
  t = await text(l);
  pruef(t.includes('nur Handschrift') && t.includes('als PDF exportieren'), 'Hinweis bei reiner Handschrift');

  for (const f of ['.server-status.json', '.backup-ziel.conf', '.backup-ziel-test']) fs.rmSync(U + f, { force: true });
  fs.rmSync(U + '.backup-download', { recursive: true, force: true });
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
