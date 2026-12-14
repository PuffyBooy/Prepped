// Pflicht-2FA für große Admin-Aktionen (lib/grosse-aktion.ts, components/GrosseAktion.tsx, app/admin/bestaetigen-aktionen.ts)
// lauf.sh setzt ADMIN_2FA_PFLICHT=nur-mit-faktor: die Pflicht gilt nur für Admins mit Zwei-Faktor. Darum macht p166
// lehrer.b kurz zum Admin und richtet für ihn eine Authenticator-App ein (wie p57).
// 1 Einrichten: lehrer.b → Admin, Konto → Sicherheit → Authenticator-App (TOTP wie eine App, RFC 6238)
// 2 Rolle ändern (Admin → Personen): Dialog „Kurz bestätigen“ erscheint; Abbrechen → nichts geändert
// 3 Falscher Code → Fehlermeldung im Dialog, nichts geändert
// 4 Richtiger Code → Rolle geändert, Bestätigung im Protokoll und an der Sitzung (session.bestaetigt_am)
// 5 Zweite große Aktion innerhalb von 10 Minuten → kein Dialog; Protokoll-Export geht (200)
// 6 Better Auth /api/auth/admin/* direkt aus dem Browser → 403/404 (set-role, impersonate-user, remove-user)
// 7 Bestätigung abgelaufen (11 Minuten) → Dialog wieder da; Export ohne Bestätigung → 403
// 8 Neue Sitzung (Handy 390 px, dunkel): Anmelden mit Code, Bestätigung gilt nur pro Sitzung → Dialog wieder da
// Screenshots nach tests/e2e/shots/p166-*.png (deviceScaleFactor 2). Am Ende: Rollen, Zwei-Faktor, Sitzungen und
// Protokoll-Einträge wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
let ok = 0, fail = 0;
const fehler = [];
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const SHOTS = __dirname + '/shots';
const shot = async (p, name, voll = false) => { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: `${SHOTS}/p166-${name}.png`, fullPage: voll }); };
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };

// TOTP wie eine Authenticator-App (RFC 6238: SHA-1, 30 Sekunden, 6 Ziffern) – wie p57
function base32(text) {
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const z of text.replace(/=+$/, '').toUpperCase()) bits += abc.indexOf(z).toString(2).padStart(5, '0');
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}
const schritt = () => Math.floor(Date.now() / 1000 / 30);
function totp(geheimnis, s = schritt()) {
  const zaehler = Buffer.alloc(8);
  zaehler.writeBigUInt64BE(BigInt(s));
  const h = crypto.createHmac('sha1', base32(geheimnis)).update(zaehler).digest();
  const o = h[h.length - 1] & 0xf;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}
// jeder Code nur einmal: notfalls auf das nächste 30-Sekunden-Fenster warten (falls der Server Wiederholungen ablehnt)
let letzterSchritt = 0;
async function frischerCode(geheimnis) {
  while (schritt() <= letzterSchritt) await new Promise((r) => setTimeout(r, 500));
  letzterSchritt = schritt();
  return totp(geheimnis, letzterSchritt);
}

async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw, opt, geheimnis) {
  const p = await neu(b, opt);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  if (geheimnis) {
    await p.waitForSelector('#code', { timeout: 15000 });
    await p.fill('#code', await frischerCode(geheimnis));
    await p.click('button[type=submit]');
  }
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}

const L = sql(`select id from "user" where username = 'lehrer.b'`);
const C = sql(`select id from "user" where username = 'schueler.c'`);
const ROLLE_L = sql(`select role from "user" where id = '${L}'`);
const ROLLE_C = sql(`select role from "user" where id = '${C}'`);
const rolleC = () => sql(`select role from "user" where id = '${C}'`);
const ANDERE = ROLLE_C === 'lehrkraft' ? 'mitglied' : 'lehrkraft';

function aufraeumen() {
  sql(`delete from two_factor where user_id = '${L}'; update "user" set two_factor_enabled = false, role = '${ROLLE_L}' where id = '${L}';
    update "user" set role = '${ROLLE_C}' where id = '${C}';
    delete from session where user_id = '${L}';
    delete from protokoll where text like 'lehrer.b: große Admin-Aktionen%' or text like 'lehrer.b: Zwei-Faktor%' or text like 'lehrer.b: % falsche Codes%'
      or (text like 'Rolle von schueler.c%' and wer_id = '${L}') or (text like 'Protokoll%' and wer_id = '${L}');
    delete from rate_limit; delete from login_fehlversuch`);
}

/** Zeile von schueler.c in Admin → Personen; Rolle wählen (die Auswahl hat dahinter ein echtes <select>) */
async function rolleWaehlen(p, wert) {
  await p.goto(B + '/admin/nutzer?q=schueler.c');
  const zeile = p.locator('tr', { hasText: 'schueler.c' }).first();
  await zeile.locator('td.la-rolle select').selectOption(wert);
}
const dialog = (p) => p.locator('dialog[data-grosse-aktion]');
const dialogDa = (p, ms = 8000) => warte(async () => (await dialog(p).count()) === 1 && (await dialog(p).isVisible()), ms);

(async () => {
  aufraeumen();
  const b = await chromium.launch();
  const seiten = [];
  let geheimnis = '';
  try {
    console.log('1 Einrichten: lehrer.b ist Admin und richtet eine Authenticator-App ein');
    sql(`update "user" set role = 'admin' where id = '${L}'`);
    const a = await login(b, 'lehrer.b', 'lehrer.bpass1');
    seiten.push(a);
    await a.goto(B + '/konto/sicherheit');
    const z = a.locator('#zwei-faktor');
    await a.fill('#zf-passwort', 'lehrer.bpass1');
    await z.getByRole('button', { name: 'Zwei-Faktor-Anmeldung einrichten' }).click();
    await a.waitForSelector('#totp-geheimnis');
    geheimnis = (await a.locator('#totp-geheimnis').innerText()).trim();
    await a.fill('#zf-code', await frischerCode(geheimnis));
    await z.getByRole('button', { name: 'Einschalten' }).click();
    pruef(await warte(async () => sql(`select two_factor_enabled from "user" where id = '${L}'`) === 't'), 'Zwei-Faktor eingeschaltet');

    console.log('2 Rolle ändern → Dialog; Abbrechen → nichts geändert');
    await rolleWaehlen(a, ANDERE);
    pruef(await dialogDa(a), 'Dialog „Kurz bestätigen“ erscheint');
    const dt = (await dialog(a).innerText()).replace(/\s+/g, ' ');
    pruef(dt.includes('Kurz bestätigen') && dt.includes('Authenticator-App') && dt.includes('10 Minuten'), `Dialog erklärt, was zu tun ist („${dt.slice(0, 80)}…“)`);
    pruef((await a.locator('#grosse-aktion-code').count()) === 1, 'Feld für den App-Code');
    await a.waitForTimeout(300);
    await shot(a, 'dialog');
    await dialog(a).getByRole('button', { name: 'Abbrechen' }).click();
    pruef(await warte(async () => (await dialog(a).count()) === 0, 5000), 'Abbrechen schließt den Dialog');
    await a.waitForTimeout(1200);
    pruef(rolleC() === ROLLE_C, `Abbrechen: Rolle bleibt ${ROLLE_C}`);
    pruef(sql(`select count(*) from session where user_id = '${L}' and bestaetigt_am is not null`) === '0', 'Abbrechen: Sitzung nicht bestätigt');

    console.log('3 Falscher Code');
    await rolleWaehlen(a, ANDERE);
    pruef(await dialogDa(a), 'Dialog wieder da');
    const jetzt = totp(geheimnis);
    const falsch = ['000000', '111111', '222222'].find((x) => x !== jetzt && x !== totp(geheimnis, schritt() - 1) && x !== totp(geheimnis, schritt() + 1));
    await a.fill('#grosse-aktion-code', falsch);
    await dialog(a).getByRole('button', { name: 'Bestätigen' }).click();
    pruef(await warte(async () => (await dialog(a).locator('.meldung.fehler').count()) === 1, 8000), 'Fehlermeldung im Dialog');
    pruef((await dialog(a).locator('.meldung.fehler').innerText()).includes('Der Code stimmt nicht'), '„Der Code stimmt nicht“');
    await shot(a, 'falscher-code');
    pruef(rolleC() === ROLLE_C, 'falscher Code: Rolle unverändert');
    pruef(sql(`select coalesce(failed_verification_count, 0) from two_factor where user_id = '${L}'`) === '1', 'Fehlversuch gezählt');

    console.log('4 Richtiger Code → Aktion läuft');
    await a.fill('#grosse-aktion-code', await frischerCode(geheimnis));
    await dialog(a).getByRole('button', { name: 'Bestätigen' }).click();
    pruef(await warte(async () => (await dialog(a).count()) === 0, 8000), 'Dialog geht zu');
    pruef(await warte(async () => rolleC() === ANDERE, 10000), `Rolle geändert: ${ROLLE_C} → ${ANDERE}`);
    pruef(sql(`select count(*) from protokoll where text like 'lehrer.b: große Admin-Aktionen bestätigt (App-Code, 10 Minuten)%'`) === '1', 'Bestätigung im Protokoll');
    pruef(sql(`select count(*) from session where user_id = '${L}' and bestaetigt_am > now() - interval '1 minute'`) === '1', 'Sitzung als bestätigt gemerkt');
    pruef(sql(`select coalesce(failed_verification_count, 0) from two_factor where user_id = '${L}'`) === '0', 'Fehlversuche zurückgesetzt');

    console.log('5 Zweite große Aktion innerhalb von 10 Minuten → kein Dialog');
    await rolleWaehlen(a, ROLLE_C);
    await a.waitForTimeout(1500);
    pruef((await dialog(a).count()) === 0, 'kein Dialog');
    pruef(await warte(async () => rolleC() === ROLLE_C, 10000), `Rolle zurück auf ${ROLLE_C}`);
    const exp = await a.request.get(B + '/admin/protokoll/export');
    pruef(exp.status() === 200 && (exp.headers()['content-type'] || '').includes('text/csv'), `Protokoll-Export geht (${exp.status()})`);

    // app/api/auth/[...all]/route.ts lässt die Wege gar nicht durch (404), sonst sperrt der Haken in lib/auth.ts (403)
    console.log('6 Better Auth /api/auth/admin/* direkt aus dem Browser → 403/404');
    for (const [weg, daten] of [
      ['set-role', { userId: C, role: 'admin' }],
      ['impersonate-user', { userId: C }],
      ['remove-user', { userId: C }],
    ]) {
      const r = await a.request.post(B + '/api/auth/admin/' + weg, { headers: { origin: B }, data: daten });
      pruef(r.status() === 403 || r.status() === 404, `/api/auth/admin/${weg} gesperrt: ${r.status()}`);
    }
    pruef(rolleC() === ROLLE_C && sql(`select count(*) from "user" where id = '${C}'`) === '1', 'schueler.c unverändert');

    console.log('7 Bestätigung abgelaufen → wieder fragen, Export gesperrt');
    sql(`update session set bestaetigt_am = now() - interval '11 minutes' where user_id = '${L}'`);
    const exp2 = await a.request.get(B + '/admin/protokoll/export');
    pruef(exp2.status() === 403, `Export ohne frische Bestätigung: ${exp2.status()}`);
    await a.goto(B + '/admin/protokoll');
    await a.locator('a[data-grosser-download]').click();
    pruef(await dialogDa(a), 'Export-Knopf fragt nach dem Code');
    await dialog(a).getByRole('button', { name: 'Abbrechen' }).click();
    await rolleWaehlen(a, ANDERE);
    pruef(await dialogDa(a), 'Rolle ändern fragt wieder');
    await dialog(a).getByRole('button', { name: 'Abbrechen' }).click();
    await a.waitForTimeout(1000);
    pruef(rolleC() === ROLLE_C, 'abgebrochen: nichts geändert');
    // Escape schließt den Dialog genauso (abgebrochen)
    await rolleWaehlen(a, ANDERE);
    pruef(await dialogDa(a), 'Dialog nochmal');
    await a.keyboard.press('Escape');
    pruef(await warte(async () => (await dialog(a).count()) === 0, 5000), 'Escape schließt den Dialog');
    await a.waitForTimeout(800);
    pruef(rolleC() === ROLLE_C, 'Escape: nichts geändert');
    fehler.push(...a.__fehler);

    console.log('8 Neue Sitzung: Handy (390 px) und dunkel');
    const h = await login(b, 'lehrer.b', 'lehrer.bpass1', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, geheimnis);
    seiten.push(h);
    pruef(true, 'Anmelden mit App-Code');
    await rolleWaehlen(h, ANDERE);
    pruef(await dialogDa(h), 'Handy: Bestätigung gilt nur pro Sitzung – Dialog da');
    await h.waitForTimeout(300);
    await shot(h, 'handy');
    await dialog(h).getByRole('button', { name: 'Abbrechen' }).click();
    fehler.push(...h.__fehler);
    const d = await login(b, 'lehrer.b', 'lehrer.bpass1', { colorScheme: 'dark' }, geheimnis);
    seiten.push(d);
    await d.goto(B + '/admin/tester');
    const zeile = d.locator('tr[data-schalter]:has(select)').first();
    const sel = zeile.locator('select').first();
    const schluessel = (await zeile.getAttribute('data-schalter')) || '';
    const stufeVorher = sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${schluessel}'), '')`);
    await sel.selectOption((await sel.inputValue()) === 'aus' ? 'tester' : 'aus');
    pruef(await dialogDa(d), `Schalter umstellen fragt (${schluessel})`);
    await d.waitForTimeout(300);
    await shot(d, 'dunkel');
    await dialog(d).getByRole('button', { name: 'Abbrechen' }).click();
    await d.waitForTimeout(1000);
    pruef(sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${schluessel}'), '')`) === stufeVorher, 'Schalter abgebrochen: unverändert');
    fehler.push(...d.__fehler);

    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    for (const s of seiten) await s.context().close().catch(() => {});
    await b.close();
    aufraeumen();
    pruef(sql(`select role || ':' || two_factor_enabled from "user" where id = '${L}'`) === `${ROLLE_L}:false` && rolleC() === ROLLE_C, 'aufgeräumt: Rollen und Zwei-Faktor wie vorher');
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
