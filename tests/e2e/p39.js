// Startseite „Heute“, Tutor auf /tutor, alte Links, Frage von der Startseite, Navigation am Handy
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium, devices } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw, opt = { viewport: { width: 1200, height: 900 } }) { const c = await b.newContext(opt); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }

(async () => {
  sql(`delete from rate_limit`);
  sql(`insert into ki_einwilligung (user_id, version) select id, '2026-11-29' from "user" where username='schueler.a' on conflict (user_id) do update set version=excluded.version`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Ohne Login: öffentliche Seite');
    const gast = await b.newPage();
    await gast.goto(B + '/');
    pruef(!(await gast.locator('.heute').count()) && (await gast.locator('a[href="/login"]').count()) > 0, 'Landing statt „Heute“');
    await gast.close();

    console.log('2 Schülerin: Startseite');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    // eine Lernseite öffnen, damit „Weiterlernen“ etwas zeigt
    await s.goto(B + '/mathematik');
    const thema = await s.evaluate(() => [...document.querySelectorAll('main a')].map((a) => a.getAttribute('href')).find((h) => h && /^\/mathematik\/[a-z0-9-]+$/.test(h)));
    await s.goto(B + thema);
    const ziel = await s.evaluate((t) => [...document.querySelectorAll('main a')].map((a) => a.getAttribute('href')).find((h) => h && h.startsWith(t + '/') && h.split('/').length === 4), thema);
    await s.goto(B + ziel);
    await s.goto(B + '/');
    const main = await s.locator('main').innerText();
    pruef(/(Guten (Morgen|Abend)|Hallo|Gute Nacht), Anna\./.test(main), 'Begrüßung mit Vornamen');
    pruef(main.includes('Als Nächstes') && main.includes('Weiterlernen') && main.includes('Üben'), 'Karten: Als Nächstes, Weiterlernen, Üben');
    pruef(!/in \d+ tagen/.test(main), 'kein klein geschriebenes „tagen“');
    const weiter = s.locator('section[aria-label="Weiterlernen"] a.heute-zeile').first();
    pruef(Boolean(ziel) && (await weiter.getAttribute('href')) === ziel, `Weiterlernen führt zur zuletzt offenen Seite (${ziel})`);
    pruef((await s.locator('section[aria-label="Als Nächstes"] a[href^="/pruefungen/"]').count()) > 0, 'nächste Prüfung verlinkt');
    pruef((await s.locator('section[aria-label="Üben"] a[href="/uebungen/fehlerheft"]').count()) === 1, 'Fehlerheft verlinkt');
    pruef((await s.locator('.kopf-nav a[href="/"]').getAttribute('aria-current')) === 'page', 'Leiste: „Heute“ ist markiert');
    pruef((await s.locator('.kopf-nav a[href="/tutor"]').innerText()).includes('Tutor'), 'Leiste: „Tutor“ führt zu /tutor');

    console.log('3 Tutor und alte Links');
    await s.goto(B + '/tutor');
    pruef(await s.locator('.tutor-seite').isVisible(), '/tutor zeigt den großen Tutor');
    const chat = sql(`select id from tutor_chat where user_id=(select id from "user" where username='schueler.a') order by id desc limit 1`);
    if (chat) {
      await s.goto(`${B}/?chat=${chat}`);
      pruef(s.url() === `${B}/tutor?chat=${chat}`, 'alter Link /?chat= → /tutor?chat=');
    }
    await s.goto(`${B}/?neu=1&fach=mathematik`);
    pruef(s.url() === `${B}/tutor?neu=1&fach=mathematik`, 'alter Link /?neu=1&fach= → /tutor');
    await s.goto(B + '/mathematik');
    pruef((await s.locator('main a[href="/tutor?neu=1&fach=mathematik"]').count()) === 1, 'Fach-Seite: Tutor-Knopf zeigt auf /tutor');

    console.log('4 Frage von der Startseite');
    await s.goto(B + '/');
    await s.fill('#start-frage', 'P39 Was ist eine Stammfunktion?');
    await s.getByRole('button', { name: 'Fragen', exact: true }).click();
    await s.waitForURL(/\/tutor/);
    await s.locator('.tutor-verlauf').getByText('P39 Was ist eine Stammfunktion?').waitFor({ timeout: 10000 });
    pruef(true, 'Frage steht im Tutor');
    await s.locator('.tutor-verlauf').getByText(/Antwort Nr\. \d+/).waitFor({ timeout: 15000 });
    pruef(true, 'Tutor hat geantwortet');
    await s.waitForURL(/\/tutor\?chat=\d+/, { timeout: 10000 });
    pruef(true, 'neues Gespräch in der Adresse (/tutor?chat=…)');
    await s.reload();
    await s.waitForTimeout(800);
    const anzahl = await s.locator('.tutor-verlauf').getByText('P39 Was ist eine Stammfunktion?').count();
    pruef(anzahl === 1, 'nach Neuladen nicht nochmal geschickt');
    await s.goto(B + '/');
    await s.locator('.start-frage-vorschlaege').getByRole('button', { name: 'Übungsfragen', exact: true }).click();
    await s.waitForURL(/\/tutor/);
    await s.locator('.tutor-verlauf').getByText('Stell mir bitte 5 Übungsfragen').waitFor({ timeout: 10000 });
    pruef(true, 'Vorschlag-Knopf schickt die Frage');
    fehler.push(...s.__fehler);

    console.log('5 Lehrkraft');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    const lm = await l.locator('main').innerText();
    pruef(lm.includes('Postfach') && lm.includes('Meine Kurse') && lm.includes('Schnell erledigt'), 'Karten: Postfach, Meine Kurse, Schnell erledigt');
    pruef((await l.locator('section[aria-label="Meine Kurse"] a[href^="/unterricht/kurs/"]').count()) > 0, 'Kurse verlinkt');
    pruef((await l.locator('.kopf-nav a[href="/postfach"]').count()) === 1, 'Leiste: Postfach (breit)');
    fehler.push(...l.__fehler);

    console.log('6 Handy');
    const h = await login(b, 'schueler.a', 'schueler.apass1', { ...devices['iPhone 13'] });
    const unten = await h.locator('.unten-leiste a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    pruef(JSON.stringify(unten) === JSON.stringify(['/', '/mitschriften', '/tutor']), `Schüler unten: ${unten.join(' ')}`);
    await h.locator('.unten-leiste [data-menue="lernen"]').click();
    pruef(await h.locator('.unten-blatt a[href="/pruefungen"]').isVisible(), 'Prüfungen im Blatt „Lernen“');
    const hl = await login(b, 'lehrerin', 'lehrerin1234', { ...devices['iPhone 13'] });
    const untenL = await hl.locator('.unten-leiste a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    pruef(JSON.stringify(untenL) === JSON.stringify(['/unterricht/texte', '/tutor']), `Lehrkraft unten: ${untenL.join(' ')}`);
    pruef(await hl.locator('.kopf .glocke').isVisible(), 'Lehrkraft am Handy: Glocke oben');
    const breite = await h.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    pruef(breite, 'kein seitliches Scrollen am Handy');
    fehler.push(...h.__fehler, ...hl.__fehler);

    pruef(fehler.length === 0, 'keine JS-Fehler ' + fehler.join(' | '));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  }
  await b.close();
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
