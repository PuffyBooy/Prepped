const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const REPO = require('path').resolve(__dirname, '../..');
const { chromium } = require('playwright');
const fs = require('fs');
const { execSync } = require('child_process');
const B = 'http://localhost:3000', S = __dirname + '/shots/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execSync(`psql ${DB} -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
async function neu(b) { const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } }); await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await ctx.newPage(); p.on('pageerror', e => { fail++; console.log('  PAGEERROR', e.message); }); p.on('dialog', d => d.accept()); return p; }
async function login(b, n, pw) { const p = await neu(b); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/', { timeout: 15000 }); return p; }
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ');
const START = Date.now();

(async () => {
  try { fs.rmSync(REPO + '/uploads/.backup-auftrag'); } catch {}
  sql("delete from einstellung where schluessel='banner'");
  // eine KI-Anfrage diesen Monat, damit die Kosten-Übersicht etwas zeigt
  const kosten = sql("insert into ki_nutzung (user_id, zweck, modell, eingabe_tokens, ausgabe_tokens, kosten_mikro) select id, 'seite_neu', 'claude-opus-5-5', 1000, 500, 12345 from \"user\" where username='lehrerin' returning id").split('\n')[0];
  // so wie scripts/server-pflege.sh: Zustand des Servers (letztes Backup vor 5 Std.)
  require('fs').writeFileSync(REPO + '/uploads/.server-status.json', JSON.stringify({ zeit: new Date().toISOString(), commit: 'abc1234', commitZeit: new Date().toISOString(), commitText: 'Test', updateFehler: '', backupAnzahl: 5, backupLetztes: new Date(Date.now() - 5 * 3600e3).toISOString(), backupDbGroesse: 2e6, backupUploadsGroesse: 5e7, backupFehler: '', platteGesamt: 2e11, platteFrei: 1.5e11, ramGesamt: 24e9, ramFrei: 20e9, swapGesamt: 2e9, betriebszeit: 'up 3 days' }));
  const b = await chromium.launch();
  console.log('1 System-Seite');
  const a = await login(b, 'admin', 'testtest1234');
  await a.goto(B + '/admin/system');
  let t = await text(a);
  const namen = await a.locator('.ampel .name').evaluateAll(es => es.map(e => e.textContent));
  for (const k of ['Datenbank', 'E-Mail', 'KI', 'Takt (Erinnerungen)', 'Speicherplatz', 'Server-Pflege', 'Backup']) pruef(namen.includes(k), 'Kachel ' + k);
  pruef(t.includes('Version abc1234') && t.includes('vor 5 Std.'), 'Server-Meldung: Version und letztes Backup');
  pruef(t.includes('KI-Kosten') && t.includes('Seiten bauen'), 'KI-Kosten nach Zweck');
  pruef(await a.locator('.ampel.fehler').count() === 0 || (await a.locator('.ampel.fehler .name').allInnerTexts()).every(n => /Takt/i.test(n)), 'keine roten Kacheln (außer Takt kurz nach Start)');

  console.log('2 Funktionstest und Leistung');
  await a.getByRole('button', { name: 'Funktionstest starten' }).click();
  await a.waitForSelector('.pruef-liste', { timeout: 30000 });
  const zeilen = await a.locator('.pruef-liste li').allInnerTexts();
  console.log('    ' + zeilen.map(z => z.replace(/\s+/g, ' ')).join('\n    '));
  for (const n of ['Datenbank', 'Migrationen', 'Upload-Ordner', 'Lerninhalte', 'KI (Anthropic)', 'Server-Pflege und Backup']) {
    pruef(await a.locator('.pruef-liste li.gut', { hasText: n }).count() === 1, 'Funktionstest ✓ ' + n);
  }
  await a.getByRole('button', { name: 'Leistung messen' }).click();
  await a.waitForSelector('text=Alle Fächer und Themen laden', { timeout: 20000 });
  pruef((await text(a)).includes('stoff_seite') || (await text(a)).includes('protokoll'), 'Leistung: größte Tabellen');

  console.log('3 Backup anfordern');
  await a.getByRole('button', { name: 'Backup jetzt machen' }).click();
  await a.waitForSelector('text=Angefordert', { timeout: 8000 });
  pruef(fs.existsSync(REPO + '/uploads/.backup-auftrag'), 'Auftrag-Datei für den Server liegt bereit');
  await a.reload(); pruef(await a.getByRole('button', { name: 'Backup ist angefordert …' }).isDisabled(), 'Knopf zeigt „angefordert“');

  console.log('4 Banner');
  await a.fill('#b-text', 'Am Samstag 18–19 Uhr Wartung'); await a.selectOption('#b-art', 'warnung');
  await a.getByRole('button', { name: 'Speichern' }).last().click(); await a.waitForSelector('text=Banner ist sichtbar', { timeout: 8000 });
  const sa = await login(b, 'schueler.a', 'schueler.apass1');
  pruef((await text(sa, 'body')).includes('Am Samstag 18–19 Uhr Wartung') && await sa.locator('.banner-leiste.warnung').count() === 1, 'Schüler sieht den Banner');
  await a.fill('#b-text', ''); await a.getByRole('button', { name: 'Speichern' }).last().click(); await a.waitForSelector('text=Banner entfernt', { timeout: 8000 });
  await sa.reload(); pruef(await sa.locator('.banner-leiste:not(.startphase)').count() === 0, 'Banner wieder weg');

  console.log('5 Als Nutzer ansehen');
  const loginVorher = sql("select coalesce(last_login_at::text,'') from \"user\" where username='schueler.a'");
  await a.goto(B + '/admin/nutzer');
  const adminZeile = a.locator('tr', { hasText: 'chef@prepped.at' });
  pruef(await adminZeile.locator('.la-menue-liste button', { hasText: /^Ansehen$/ }).count() === 0, 'kein „Ansehen“ bei Admins');
  const zeileA = a.locator('tr', { hasText: 'a@x.at' });
  await zeileA.locator('.la-menue > summary').click(); // Aktionen stecken im ⋯-Menü der Zeile
  await zeileA.getByRole('button', { name: 'Ansehen', exact: true }).click();
  await a.waitForSelector('.ansicht-leiste', { timeout: 15000 });
  pruef((await text(a, '.ansicht-leiste')).includes('schueler.a'), 'Leiste „Du siehst Prepped als schueler.a“');
  await a.goto(B + '/kurse');
  pruef((await text(a)).includes('Mathematik 9a'), 'sieht die Kurse von schueler.a');
  await a.goto(B + '/chats'); pruef((await text(a)).includes('Tutor-Chats sind privat'), 'Tutor-Chats bleiben privat');
  const datenExport = await a.request.get(B + '/api/konto/daten'); pruef(datenExport.status() === 403, 'Datenexport gesperrt');
  await a.goto(B + '/admin/system'); pruef(!a.url().includes('/admin'), 'kein Zugang zum Admin-Bereich während der Ansicht');
  await a.goto(B + '/konto/benachrichtigungen');
  await a.locator('#erinnerungen label', { hasText: 'Prüfungen' }).locator('input').first().uncheck();
  await a.waitForTimeout(1500);
  pruef(sql("select count(*) from mail_abmeldung") === '0', 'Server-Funktion gesperrt (Erinnerung nicht abbestellt)');
  pruef(await a.locator('.ansicht-leiste').count() === 1, 'Leiste „Zurück zum Admin“ bleibt sichtbar');
  const tutor = await a.request.post(B + '/api/tutor', { data: { frage: 'x' } });
  pruef(tutor.status() === 403, 'API-Anfragen zum Ändern gesperrt (403)');
  const material = await a.request.put(B + '/api/material/hochladen?name=x.pdf&urheberrecht=1', { data: Buffer.from('%PDF') });
  pruef(material.status() === 403 || material.status() === 401, 'Upload gesperrt');
  pruef(sql("select coalesce(last_login_at::text,'') from \"user\" where username='schueler.a'") === loginVorher, 'letzter Login von schueler.a unverändert');
  await a.screenshot({ path: S + 'p8-ansicht.png' });
  await a.getByRole('button', { name: 'Zurück zum Admin' }).click();
  await a.waitForURL(/\/admin\/nutzer/, { timeout: 15000 });
  await a.waitForTimeout(1000);
  pruef(await a.locator('.ansicht-leiste').count() === 0 && (await text(a)).includes('Personen'), 'zurück als Admin');
  await a.goto(B + '/admin/protokoll');
  pruef((await text(a)).includes('Admin sieht Prepped als schueler.a an') && (await text(a)).includes('Ansicht als schueler.a beendet'), 'Protokoll: Ansicht begonnen und beendet');
  await a.goto(B + '/konto/benachrichtigungen'); await a.locator('#erinnerungen label', { hasText: 'Prüfungen' }).locator('input').first().uncheck(); await a.waitForTimeout(1500);
  pruef(sql("select count(*) from mail_abmeldung") === '1', 'als Admin funktionieren Server-Funktionen wieder');
  sql("delete from mail_abmeldung");

  console.log('6 Übersicht und Takt');
  await a.goto(B + '/admin'); pruef((await text(a)).includes('Zu tun'), 'Admin-Übersicht lädt');
  const warten = 75_000 - (Date.now() - START);
  if (warten > 0) await new Promise(r => setTimeout(r, warten));
  await a.goto(B + '/admin/system');
  await a.getByRole('button', { name: 'Funktionstest starten' }).click();
  await a.waitForSelector('.pruef-liste', { timeout: 30000 });
  pruef(await a.locator('.pruef-liste li.gut', { hasText: 'Takt' }).count() === 1, 'Takt läuft (vom Server selbst angestoßen)');
  await a.screenshot({ path: S + 'p8-system.png', fullPage: true });
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
  sql(`delete from ki_nutzung where id = ${kosten}`);
})().catch(e => { console.error(e); process.exit(1); });
