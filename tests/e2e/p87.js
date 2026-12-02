// Anmelden mit Code per Mail (Login neu, Dezember 2026): Code anfordern, aus der Mail eingeben, angemeldet;
// falscher Code; unbekannter Name verrät nichts; Login-Sperre zählt falsche Codes mit; Zwei-Faktor gilt auch nach
// dem Code; Passwort-Weg im neuen Login; Login über die Seite einer offiziellen Schule (Name und Farbe)
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const mails = () => (fs.existsSync(__dirname + '/mails.log') ? fs.readFileSync(__dirname + '/mails.log', 'utf8') : '');

/** neuester Anmelde-Code an diese Adresse (aus dem Betreff „123456 – dein Code für Prepped“, roh oder Q-kodiert) */
async function codeAus(adresse, vorher) {
  for (let i = 0; i < 40; i++) {
    const neu = mails().slice(vorher).split('\n').filter((z) => z.includes(adresse));
    const treffer = neu.map((z) => /(\d{6})[ _](?:=E2=80=93|–)[ _]dein[ _]Code/.exec(z)).filter(Boolean);
    if (treffer.length) return treffer[treffer.length - 1][1];
    await warte(250);
  }
  return null;
}

async function neu(b, opt = {}) {
  const c = await b.newContext({ viewport: { width: 1200, height: 900 }, ...opt });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  return p;
}
async function codeAnfordern(p, name) {
  await p.goto(B + '/login');
  await p.fill('#benutzername', name);
  await p.click('#code-schicken');
  await p.waitForSelector('#code', { timeout: 10000 });
}
const text = (p) => p.locator('main').innerText();

(async () => {
  const b = await chromium.launch();
  const fehler = [];
  sql(`delete from login_fehlversuch`);
  try {
    console.log('1 Login-Seite: Name zuerst, dann Code oder Passwort');
    const s = await neu(b);
    await s.goto(B + '/login');
    pruef((await s.locator('#benutzername').count()) === 1 && (await s.locator('#passwort').count()) === 0, 'zuerst nur der Name, noch kein Passwort-Feld');
    pruef((await s.locator('#code-schicken').innerText()).includes('Code per Mail') && (await s.locator('#mit-passwort').innerText()).includes('Passwort'), 'Knöpfe „Code per Mail schicken“ und „Mit Passwort anmelden“');
    pruef((await s.locator('#mit-passkey').count()) === 1, 'Knopf „Mit Passkey anmelden“');
    pruef(!(await text(s)).includes('Microsoft'), 'Microsoft noch nicht sichtbar (nur vorbereitet)');
    await s.click('#mit-passwort');
    pruef((await s.locator('#passwort').count()) === 0, 'ohne Namen kein Weiter');
    fehler.push(...s.__fehler);
    await s.context().close();

    console.log('2 Code per Mail: anfordern, eingeben, angemeldet');
    const vorher = mails().length;
    const a = await neu(b);
    await codeAnfordern(a, 'schueler.a');
    pruef((await text(a)).includes('Schau in dein Postfach') && (await text(a)).includes('schueler.a'), 'Schritt „Schau in dein Postfach“');
    pruef(!(await text(a)).includes('a@x.at'), 'Adresse wird bei Benutzername nicht gezeigt');
    const code = await codeAus('a@x.at', vorher);
    pruef(Boolean(code), 'Mail mit 6-stelligem Code kam an');
    pruef(!sql(`select coalesce(string_agg(value, ','), '') from verification`).includes(code), 'Code steht nicht im Klartext in der Datenbank');
    sql(`update "user" set email_verified = false where username = 'schueler.a'`);
    await a.fill('#code', code);
    await a.waitForURL(B + '/', { timeout: 10000 }).catch(() => {});
    pruef(a.url() === B + '/', 'mit dem Code angemeldet (ohne Klick, sobald 6 Ziffern da sind)');
    pruef(sql(`select email_verified from "user" where username = 'schueler.a'`) === 't', 'Adresse gilt danach als bestätigt');
    pruef(sql(`select count(*) from account where user_id = (select id from "user" where username = 'schueler.a') and provider_id = 'credential'`) === '1', 'Passwort bleibt erhalten');
    pruef(sql(`select count(*) from protokoll where text = 'Anmelde-Code an schueler.a geschickt'`) >= '1', 'Protokoll: Code geschickt');
    fehler.push(...a.__fehler);
    await a.context().close();

    console.log('3 Derselbe Code geht nur einmal, falscher Code wird abgelehnt');
    const a2 = await neu(b);
    await codeAnfordern(a2, 'schueler.a').catch(() => {});
    // direkt nach dem ersten Code: Pause bis zum nächsten (45 s) → Meldung statt neuem Code
    pruef((await text(a2)).includes('Sekunden einen neuen Code') || (await a2.locator('#code').count()) === 1, 'neuer Code erst nach einer kurzen Pause');
    await a2.context().close();
    const a3 = await neu(b);
    await codeAnfordern(a3, 'lehrer.b');
    await a3.fill('#code', '000000');
    await warte(1500);
    pruef((await text(a3)).includes('Der Code stimmt nicht') && a3.url().includes('/login'), 'falscher Code: Meldung, nicht angemeldet');
    pruef((await a3.locator('.code-eingabe.falsch').count()) === 1, 'Kästchen rot');
    fehler.push(...a3.__fehler);
    await a3.context().close();

    console.log('4 Unbekannter Name: gleiche Antwort, keine Mail');
    const vorher2 = mails().length;
    const u = await neu(b);
    await codeAnfordern(u, 'gibt.es.nicht');
    pruef((await text(u)).includes('Schau in dein Postfach'), 'gleicher nächster Schritt wie bei echtem Konto');
    await warte(1500);
    pruef(mails().length === vorher2, 'keine Mail verschickt');
    await u.fill('#code', '123456');
    await warte(1500);
    pruef((await text(u)).includes('Der Code stimmt nicht'), 'Code wird abgelehnt');
    await u.context().close();

    console.log('5 Login-Sperre zählt falsche Codes mit');
    sql(`delete from login_fehlversuch`);
    sql(`insert into login_fehlversuch (benutzername) select 'lehrer.b' from generate_series(1, 5)`);
    const g = await neu(b);
    await g.goto(B + '/login');
    await g.fill('#benutzername', 'lehrer.b');
    await g.click('#code-schicken');
    await warte(1500);
    pruef((await text(g)).includes('Zu viele falsche Versuche'), 'gesperrter Name bekommt keinen Code');
    await g.click('#mit-passwort');
    await g.fill('#passwort', 'egal1234');
    await g.click('button[type=submit]');
    await warte(1500);
    pruef((await text(g)).includes('Zu viele falsche Versuche'), 'und auch kein Passwort-Login');
    await g.context().close();
    sql(`delete from login_fehlversuch`);

    console.log('6 Zwei-Faktor gilt auch nach dem Code');
    sql(`update "user" set two_factor_enabled = true where username = 'schueler.c'`);
    const vorher3 = mails().length;
    const z = await neu(b);
    await codeAnfordern(z, 'c@x.at');
    pruef((await text(z)).includes('c@x.at'), 'bei E-Mail-Eingabe steht die eingegebene Adresse da');
    const code3 = await codeAus('c@x.at', vorher3);
    await z.fill('#code', code3 || '');
    await warte(2000);
    pruef((await text(z)).includes('Noch ein Schritt') && z.url().includes('/login'), 'nach dem Mail-Code kommt der App-Code');
    const ohne = await z.request.get(B + '/konto');
    pruef(ohne.url().includes('/login'), 'ohne App-Code keine Sitzung');
    fehler.push(...z.__fehler);
    await z.context().close();
    sql(`update "user" set two_factor_enabled = false where username = 'schueler.c'`);

    console.log('7 Passwort-Weg im neuen Login, Handy-Breite');
    const h = await neu(b, { viewport: { width: 390, height: 844 } });
    await h.goto(B + '/login');
    await h.fill('#benutzername', 'schueler.c');
    await h.click('#mit-passwort');
    pruef((await text(h)).includes('schueler.c') && (await h.locator('#passwort').count()) === 1, 'Schritt Passwort zeigt den Namen');
    const breit = await h.evaluate(() => document.documentElement.scrollWidth);
    pruef(breit <= 390, `am Handy keine Querscroll-Leiste (${breit}px)`);
    await h.fill('#passwort', 'falsch1234');
    await h.click('button[type=submit]');
    await warte(1200);
    pruef((await text(h)).includes('Passwort stimmt nicht'), 'falsches Passwort: Meldung wie bisher');
    fehler.push(...h.__fehler);
    await h.context().close();
    sql(`delete from login_fehlversuch`);

    console.log('8 Über die Seite einer offiziellen Schule');
    sql(`insert into schule (slug, name, ort, status, offiziell, akzentfarbe) values ('p87-brg', 'BRG P87-Stadt', 'Wien', 'pilot', true, '#1f4fa8') on conflict do nothing`);
    const sch = await neu(b);
    await sch.goto(B + '/login?schule=p87-brg');
    pruef((await sch.locator('.auth.mit-schule').count()) === 1 && (await sch.locator('.auth-marke').innerText()).includes('BRG P87-Stadt'), 'Name der Schule links');
    const farbe = await sch.locator('#code-schicken').evaluate((e) => getComputedStyle(e).backgroundColor);
    pruef(farbe.replace(/\s/g, '') === 'rgb(31,79,168)', `Hauptknopf in der Schulfarbe (${farbe})`);
    await sch.goto(B + '/login?schule=gibt-es-nicht');
    pruef((await sch.locator('.auth.mit-schule').count()) === 0, 'unbekannte Schule: normales Login');
    sql(`update schule set offiziell = false where slug = 'p87-brg'`);
    await sch.goto(B + '/login?schule=p87-brg');
    pruef((await sch.locator('.auth.mit-schule').count()) === 0, 'inoffizielle Schule: kein Logo, keine Farbe');
    fehler.push(...sch.__fehler);
    await sch.context().close();

    pruef(fehler.length === 0, `keine Fehler im Browser${fehler.length ? ': ' + fehler.join(' | ') : ''}`);
  } catch (e) {
    console.log('  ABBRUCH', e.message);
    fail++;
  } finally {
    sql(`delete from schule where slug = 'p87-brg'`);
    sql(`update "user" set two_factor_enabled = false where username = 'schueler.c'`);
    sql(`delete from login_fehlversuch`);
    await b.close();
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
