// Bot-Schutz: Prüfung am Server – Anfragen am Browser vorbei (ohne Lösung, mit alter Lösung, gefälscht) werden abgelehnt
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const crypto = require('crypto');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execSync(`psql ${DB} -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
const nullBits = (h) => { let n = 0; for (const b of h) { if (b === 0) { n += 8; continue; } n += Math.clz32(b) - 24; break; } return n; };
function loesen(aufgabe) { const [salz, bits] = aufgabe.split('.'); for (let n = 0; ; n++) if (nullBits(crypto.createHash('sha256').update(`${salz}:${n}`).digest()) >= Number(bits)) return String(n); }
const login = (ctx, h) => ctx.request.post(B + '/api/auth/sign-in/username', { headers: { origin: B, ...h }, data: { username: 'schueler.a', password: 'schueler.apass1' } });

(async () => {
  sql(`delete from rate_limit; delete from schul_anfrage where schule like 'P28%'`);
  const b = await chromium.launch();
  const ctx = await b.newContext();

  console.log('1 Login direkt an die API (am Formular vorbei)');
  let r = await login(ctx, {});
  pruef(r.status() === 400 && (await r.text()).includes('BOT_SCHUTZ'), 'ohne Lösung: 400, Passwort wird gar nicht geprüft');
  const aufgabe = (await (await ctx.request.get(B + '/api/botschutz')).json()).aufgabe;
  const t0 = Date.now(); const loesung = loesen(aufgabe);
  console.log(`    (Aufgabe mit ${aufgabe.split('.')[1]} Bits gelöst in ${Date.now() - t0} ms)`);
  r = await login(ctx, { 'x-bot-aufgabe': aufgabe, 'x-bot-loesung': String(Number(loesung) + 1) });
  pruef(r.status() === 400, 'falsche Lösung: abgelehnt');
  r = await login(ctx, { 'x-bot-aufgabe': aufgabe, 'x-bot-loesung': loesung });
  pruef(r.status() === 200, 'richtige Lösung: Login klappt');
  r = await login(ctx, { 'x-bot-aufgabe': aufgabe, 'x-bot-loesung': loesung });
  pruef(r.status() === 400, 'dieselbe Lösung nochmal: abgelehnt (nur einmal gültig)');
  const [salz, , ablauf, sig] = aufgabe.split('.');
  const leicht = `${salz}.1.${ablauf}.${sig}`;
  r = await login(ctx, { 'x-bot-aufgabe': leicht, 'x-bot-loesung': loesen(leicht) });
  pruef(r.status() === 400, 'Schwierigkeit heruntergesetzt (Signatur passt nicht mehr): abgelehnt');
  const fremd = `${crypto.randomBytes(12).toString('hex')}.17.${Date.now() + 600000}.${sig}`;
  r = await login(ctx, { 'x-bot-aufgabe': fremd, 'x-bot-loesung': loesen(fremd) });
  pruef(r.status() === 400, 'selbst ausgedachte Aufgabe: abgelehnt');

  console.log('2 Formulare über Server-Funktionen: Anfrage mitschneiden und ohne Lösung erneut schicken');
  const p = await (await b.newContext()).newPage();
  let anfrage = null;
  p.on('request', (q) => { if (q.method() === 'POST' && q.headers()['next-action'] && !anfrage) anfrage = { headers: q.headers(), body: q.postData() }; });
  await p.goto(B + '/fuer-schulen?p28#anfrage'); await p.fill('#anfrage-schule', 'P28 Schule'); await p.fill('#anfrage-name', 'Test'); await p.fill('#anfrage-email', 'p28@example.org');
  await p.locator('input[name=datenschutz]').check(); await p.locator('form').filter({ has: p.locator('#anfrage-schule') }).locator('button[type=submit]').click();
  await p.waitForTimeout(2500);
  pruef(sql(`select count(*) from schul_anfrage where schule='P28 Schule'`) === '1', 'normal über das Formular: Anfrage kommt an');
  pruef(!!anfrage && anfrage.body.includes('bot_loesung'), 'der Browser hat die Lösung mitgeschickt');
  if (anfrage) {
    // Lösung entfernen und dieselbe Anfrage als Bot erneut schicken
    const ohne = anfrage.body.replace(/------[^\r\n]*\r\nContent-Disposition: form-data; name="\d*_?bot_(aufgabe|loesung)"\r\n\r\n[^\r\n]*\r\n/g, '');
    const h = { ...anfrage.headers }; delete h['content-length']; delete h.cookie;
    const antwort = await (await b.newContext()).request.post(B + '/fuer-schulen?p28#anfrage', { headers: h, data: ohne });
    const text = await antwort.text();
    pruef(text.includes('Sicherheitsprüfung') && sql(`select count(*) from schul_anfrage where schule='P28 Schule'`) === '1', 'ohne Lösung: Server lehnt ab, keine zweite Anfrage gespeichert');
    const nochmal = await (await b.newContext()).request.post(B + '/fuer-schulen?p28#anfrage', { headers: h, data: anfrage.body });
    pruef((await nochmal.text()).includes('Sicherheitsprüfung'), 'mitgeschnittene Lösung nochmal benutzen: abgelehnt');
  }
  // Honigtopf
  const hp = await (await b.newContext()).newPage();
  await hp.goto(B + '/fuer-schulen?p28b#anfrage'); await hp.fill('#anfrage-schule', 'P28 Honig'); await hp.fill('#anfrage-name', 'Bot'); await hp.fill('#anfrage-email', 'bot@example.org');
  await hp.evaluate(() => { document.querySelector('input[name=webseite]').value = 'http://spam.example'; });
  await hp.locator('input[name=datenschutz]').check(); await hp.locator('form').filter({ has: hp.locator('#anfrage-schule') }).locator('button[type=submit]').click(); await hp.waitForTimeout(2500);
  pruef(sql(`select count(*) from schul_anfrage where schule='P28 Honig'`) === '0', 'Honigtopf ausgefüllt: nichts gespeichert');

  console.log('3 Registrieren und Passwort vergessen');
  const rg = await (await b.newContext()).newPage();
  await rg.goto(B + '/registrieren');
  await rg.evaluate(() => { document.querySelector('input[name=webseite]').value = 'x'; });
  await rg.fill('#vorname', 'Bot'); await rg.fill('#nachname', 'Test'); await rg.fill('#benutzername', 'p28.bot');
  await rg.fill('#email', 'p28bot@example.org'); await rg.fill('#passwort', 'langesPasswort1');
  await rg.click('#weiter'); await rg.fill('#klassenCode', 'IRGENDWAS'); await rg.locator('input[name=mind14][value=ja]').check(); await rg.locator('input[name=hinweisGelesen]').check();
  await rg.locator('form button[type=submit]').click(); await rg.waitForTimeout(2500);
  pruef((await rg.locator('main').innerText()).includes('Sicherheitsprüfung') && sql(`select count(*) from "user" where username='p28.bot'`) === '0', 'Registrieren mit ausgefülltem Honigtopf: abgelehnt, kein Konto');
  const pv = await (await b.newContext()).newPage();
  await pv.goto(B + '/passwort-vergessen'); await pv.evaluate(() => { document.querySelector('input[name=webseite]').value = 'x'; });
  await pv.fill('#wer', 'schueler.a'); await pv.locator('button[type=submit]').click(); await pv.waitForTimeout(2000);
  pruef((await pv.locator('main').innerText()).includes('Sicherheitsprüfung'), 'Passwort vergessen mit Honigtopf: abgelehnt');

  console.log('4 Normale Menschen merken nichts');
  const m = await (await b.newContext()).newPage();
  await m.goto(B + '/login'); await m.fill('#benutzername', 'schueler.a'); await m.click('#mit-passwort'); await m.fill('#passwort', 'schueler.apass1');
  const t1 = Date.now(); await m.click('button[type=submit]'); await m.waitForURL(B + '/'); 
  pruef(true, `Login über das Formular klappt (${Date.now() - t1} ms bis zur Startseite)`);
  const d = await (await b.newContext()).newPage();
  await d.goto(B + '/demo'); await d.getByRole('button', { name: /Demo starten als Schüler/ }).click();
  await d.waitForURL((u) => !u.pathname.startsWith('/demo'), { timeout: 30000 }).catch(() => {});
  pruef(!d.url().includes('/demo'), 'Demo starten klappt');

  sql(`delete from schul_anfrage where schule like 'P28%'`);
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
