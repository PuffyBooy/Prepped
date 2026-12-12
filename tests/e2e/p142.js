// p142 – Mehrsprachigkeit Etappe 2: die App für Schüler auf Englisch (lib/sprache.ts folgtGewaehlterSprache,
// components/SprachKontext.tsx, app/sprache-aktion.ts, Konto → Darstellung → Sprache)
// 1 Schüler meldet sich an: App deutsch (lang="de"), user.sprache = de
// 2 Konto → Darstellung → „English“: Seite wird englisch, user.sprache = en, Cookie prepped_sprache = en
// 3 Hauptseiten der App liefern <html lang="en">, englische Navigation, keine Fehler in der Konsole
// 4 Login-Seite mit gemerkter Sprache englisch; Seiten mit eigener Adresse (/preise) bleiben bei /en/…-Umleitung nur ohne Login
// 5 Zurück auf „Deutsch“: App wieder deutsch, user.sprache = de
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const sprache = () => sql(`select sprache from "user" where username = 'schueler.c'`);
const SEITEN = ['/', '/tutor', '/uebungen', '/uebungen/fehlerheft', '/pruefungen', '/gruppen', '/abgaben', '/konto', '/konto/plan', '/hilfe', '/merkzettel', '/faecher', '/freunde', '/postfach', '/chats', '/suche?q=a'];

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch; update "user" set sprache = 'de' where username = 'schueler.c'`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
    const p = await c.newPage();
    p.on('pageerror', (e) => fehler.push(String(e)));
    console.log('1 Anmelden, deutsch');
    await p.goto(B + '/login'); await p.fill('#benutzername', 'schueler.c'); await p.click('#mit-passwort'); await p.fill('#passwort', 'schueler.cpass1'); await p.click('button[type=submit]');
    await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 });
    await p.goto(B + '/');
    pruef(await p.getAttribute('html', 'lang') === 'de', 'Heute: lang=de');
    pruef(sprache() === 'de', 'user.sprache = de');

    console.log('2 Konto → Darstellung → English');
    await p.goto(B + '/konto/darstellung');
    const gruppe = p.locator('#sprache [role=group]');
    pruef(await gruppe.count() === 1, 'Abschnitt „Sprache“ mit Umschalter');
    await gruppe.getByRole('button', { name: 'English' }).click();
    await p.waitForFunction(() => document.documentElement.lang === 'en', null, { timeout: 15000 }).catch(() => {});
    pruef(await p.getAttribute('html', 'lang') === 'en', 'Seite wird englisch');
    pruef(sprache() === 'en', 'user.sprache = en');
    pruef((await c.cookies()).some((k) => k.name === 'prepped_sprache' && k.value === 'en'), 'Cookie prepped_sprache = en');
    pruef(await p.locator('#sprache').innerText().then((t) => t.includes('Language')), 'Abschnitt heißt „Language“');

    console.log('3 App-Seiten englisch');
    for (const s of SEITEN) {
      const a = await p.goto(B + s);
      const lang = await p.getAttribute('html', 'lang');
      pruef(a.status() < 400 && lang === 'en', `${s}: ${a.status()}, lang=${lang}`);
    }
    await p.goto(B + '/');
    const kopf = await p.locator('header').first().innerText();
    pruef(/Today/.test(kopf) && !/\bHeute\b/.test(kopf), 'Kopfzeile englisch (Today statt Heute)');

    console.log('4 Login-Seite mit gemerkter Sprache');
    const c2 = await b.newContext();
    await c2.addCookies([{ name: 'prepped_sprache', value: 'en', url: B }, { name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
    const q = await c2.newPage();
    q.on('pageerror', (e) => fehler.push(String(e)));
    await q.goto(B + '/login');
    pruef(await q.getAttribute('html', 'lang') === 'en', '/login: lang=en');
    pruef(await q.locator('button[type=submit]').first().innerText().then((t) => !/Anmelden|Weiter/.test(t)), '/login: Knopf englisch');
    await q.goto(B + '/registrieren');
    pruef(await q.getAttribute('html', 'lang') === 'en', '/registrieren: lang=en');
    await q.goto(B + '/schulen');
    pruef(await q.getAttribute('html', 'lang') === 'de', '/schulen (nur deutsche Adresse) bleibt deutsch');
    await c2.close();

    console.log('5 Zurück auf Deutsch');
    await p.goto(B + '/konto/darstellung');
    await p.locator('#sprache [role=group]').getByRole('button', { name: 'Deutsch' }).click();
    await p.waitForFunction(() => document.documentElement.lang === 'de', null, { timeout: 15000 }).catch(() => {});
    pruef(await p.getAttribute('html', 'lang') === 'de', 'Seite wieder deutsch');
    pruef(sprache() === 'de', 'user.sprache = de');
    await p.goto(B + '/');
    pruef(/Heute/.test(await p.locator('header').first().innerText()), 'Kopfzeile wieder deutsch');
    pruef(fehler.length === 0, `keine Fehler in der Konsole ${fehler.slice(0, 3).join(' | ')}`);
  } catch (e) { fail++; console.log('  ✗ Abbruch:', e.message); }
  finally {
    sql(`update "user" set sprache = 'de' where username = 'schueler.c'`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
