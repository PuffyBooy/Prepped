// Zwei-Faktor-Anmeldung (freiwillig): im Konto einrichten (QR, Schlüssel, Ersatzcodes), Login mit App-Code,
// falscher Code, Ersatzcode nur einmal, Admin setzt zurück, Protokoll
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const crypto = require('crypto');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();

// TOTP wie eine Authenticator-App (RFC 6238: SHA-1, 30 Sekunden, 6 Ziffern)
function base32(text) {
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const z of text.replace(/=+$/, '').toUpperCase()) bits += abc.indexOf(z).toString(2).padStart(5, '0');
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}
function totp(geheimnis, versatz = 0) {
  const zaehler = Buffer.alloc(8);
  zaehler.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 1000 / 30) + versatz));
  const h = crypto.createHmac('sha1', base32(geheimnis)).update(zaehler).digest();
  const o = h[h.length - 1] & 0xf;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

async function neu(b) { const c = await b.newContext({ viewport: { width: 1200, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); p.on('dialog', (d) => d.accept()); return p; }
async function passwort(p, n, pw) { await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); }

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  sql(`delete from two_factor where user_id = (select id from "user" where username='lehrerin'); update "user" set two_factor_enabled = false where username='lehrerin'`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Im Konto einrichten');
    const l = await neu(b);
    await passwort(l, 'lehrerin', 'lehrerin1234');
    await l.waitForURL(B + '/');
    await l.goto(B + '/konto/sicherheit');
    const z = l.locator('#zwei-faktor');
    pruef((await z.innerText()).includes('Freiwillig'), 'Abschnitt im Konto, freiwillig');
    await l.fill('#zf-passwort', 'falsch12345');
    await z.getByRole('button', { name: 'Zwei-Faktor-Anmeldung einrichten' }).click();
    await l.waitForTimeout(1200);
    pruef((await z.innerText()).includes('Das Passwort stimmt nicht'), 'falsches Passwort abgelehnt');
    await l.fill('#zf-passwort', 'lehrerin1234');
    await z.getByRole('button', { name: 'Zwei-Faktor-Anmeldung einrichten' }).click();
    await l.waitForSelector('#totp-geheimnis');
    const geheimnis = (await l.locator('#totp-geheimnis').innerText()).trim();
    const codes = (await l.locator('#ersatzcodes').innerText()).split('\n').map((c) => c.trim()).filter(Boolean);
    pruef(/^[A-Z2-7]{16,}$/.test(geheimnis), 'Schlüssel zum Eintippen');
    pruef((await z.locator('img[alt^="QR-Code"]').count()) === 1, 'QR-Code');
    pruef(codes.length === 10, `10 Ersatzcodes (${codes.length})`);
    pruef(sql(`select two_factor_enabled from "user" where username='lehrerin'`) === 'f', 'noch nicht eingeschaltet, bevor ein Code bestätigt ist');
    await l.fill('#zf-code', '000000');
    await z.getByRole('button', { name: 'Einschalten' }).click();
    await l.waitForTimeout(1000);
    pruef((await z.innerText()).includes('Der Code stimmt nicht'), 'falscher Code beim Einrichten abgelehnt');
    await l.fill('#zf-code', totp(geheimnis));
    await z.getByRole('button', { name: 'Einschalten' }).click();
    await l.waitForTimeout(1500);
    pruef(sql(`select two_factor_enabled from "user" where username='lehrerin'`) === 't', 'eingeschaltet');
    pruef((await l.locator('#zwei-faktor').innerText()).includes('Eingeschaltet'), 'Konto zeigt „Eingeschaltet“');
    pruef(!sql(`select secret from two_factor where user_id=(select id from "user" where username='lehrerin')`).includes(geheimnis), 'Schlüssel nicht im Klartext gespeichert');
    pruef(sql(`select count(*) from protokoll where text = 'lehrerin: Zwei-Faktor-Anmeldung eingeschaltet'`) === '1', 'steht im Protokoll');
    // Schlüssel und Ersatzcodes lassen sich über die Schnittstelle nicht nochmal abholen – auch nicht mit Passwort
    for (const weg of ['get-totp-uri', 'view-backup-codes']) {
      const r = await l.request.post(B + '/api/auth/two-factor/' + weg, { headers: { origin: B }, data: { password: 'lehrerin1234', userId: 'x' } });
      pruef(r.status() === 404, `/api/auth/two-factor/${weg} gesperrt (${r.status()})`);
    }
    // Content-Security-Policy: Skripte nur mit dem Nonce dieser Anfrage
    const seite = await l.request.get(B + '/konto');
    const csp = seite.headers()['content-security-policy'] || '';
    const nonce = (csp.match(/'nonce-([^']+)'/) || [])[1];
    const html = await seite.text();
    const skripte = [...html.matchAll(/<script\b[^>]*>/g)].map((m) => m[0]);
    pruef(Boolean(nonce) && !/unsafe-inline/.test(csp.match(/script-src[^;]*/)?.[0] || '') && skripte.length > 0 && skripte.every((s) => s.includes(`nonce="${nonce}"`)), `CSP mit Nonce, alle ${skripte.length} Skripte tragen ihn`);
    fehler.push(...l.__fehler);
    await l.context().close();

    console.log('2 Anmelden: Passwort, dann Code');
    const l2 = await neu(b);
    await passwort(l2, 'lehrerin', 'lehrerin1234');
    await l2.waitForSelector('#code');
    pruef(l2.url().startsWith(B + '/login'), 'nach dem Passwort noch nicht drin');
    const ohne = await l2.request.get(B + '/unterricht');
    pruef(ohne.url().includes('/login'), 'ohne Code keine Sitzung');
    await l2.fill('#code', '123456');
    await l2.click('button[type=submit]');
    await l2.waitForTimeout(1000);
    pruef((await l2.locator('main').innerText()).includes('Der Code stimmt nicht'), 'falscher Code abgelehnt');
    await l2.fill('#code', totp(geheimnis));
    await l2.click('button[type=submit]');
    await l2.waitForURL(B + '/', { timeout: 10000 });
    pruef(true, 'mit dem App-Code angemeldet');
    fehler.push(...l2.__fehler);
    await l2.context().close();

    console.log('3 Ersatzcode – nur einmal');
    const l3 = await neu(b);
    await passwort(l3, 'lehrerin', 'lehrerin1234');
    await l3.waitForSelector('#code');
    await l3.fill('#code', codes[0]);
    await l3.click('button[type=submit]');
    await l3.waitForURL(B + '/', { timeout: 10000 });
    pruef(true, 'mit Ersatzcode angemeldet');
    await l3.context().close();
    const l4 = await neu(b);
    await passwort(l4, 'lehrerin', 'lehrerin1234');
    await l4.waitForSelector('#code');
    await l4.fill('#code', codes[0]);
    await l4.click('button[type=submit]');
    await l4.waitForTimeout(1200);
    pruef(l4.url().includes('/login') && (await l4.locator('main').innerText()).includes('Der Code stimmt nicht'), 'derselbe Ersatzcode geht kein zweites Mal');
    await l4.context().close();

    console.log('4 Admin setzt zurück');
    const a = await neu(b);
    await passwort(a, 'admin', 'testtest1234');
    await a.waitForURL(B + '/');
    await a.goto(B + '/admin/nutzer?q=lehrerin');
    await a.locator('tr', { hasText: 'lehrerin' }).first().locator('.la-menue > summary').click(); // Aktionen stecken im ⋯-Menü der Zeile
    const knopf = a.getByRole('button', { name: /Zwei-Faktor zurücksetzen/ }).first();
    pruef((await knopf.count()) === 1, 'Knopf bei Personen mit Zwei-Faktor');
    await knopf.click();
    await a.waitForTimeout(1500);
    pruef(sql(`select two_factor_enabled from "user" where username='lehrerin'`) === 'f' && sql(`select count(*) from two_factor where user_id=(select id from "user" where username='lehrerin')`) === '0', 'zurückgesetzt');
    pruef(sql(`select count(*) from protokoll where stufe='warnung' and text = 'lehrerin: Zwei-Faktor-Anmeldung vom Admin zurückgesetzt'`) === '1', 'als Warnung im Protokoll');
    fehler.push(...a.__fehler);
    const l5 = await neu(b);
    await passwort(l5, 'lehrerin', 'lehrerin1234');
    await l5.waitForURL(B + '/', { timeout: 10000 });
    pruef(true, 'danach wieder nur mit Passwort');
    await l5.context().close();
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    sql(`delete from two_factor where user_id = (select id from "user" where username='lehrerin'); update "user" set two_factor_enabled = false where username='lehrerin'`);
    sql(`delete from protokoll where text like 'lehrerin: Zwei-Faktor%' or text like 'lehrerin: neue Ersatzcodes%'`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
