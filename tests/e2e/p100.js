// p100 – Etappe 6, öffentliche Seiten: jede neue Seite lädt ohne Login (200), hat genau ein h1, steht in der Sitemap und
// verlinkt Impressum und Datenschutz (Rechts-Check R1, auch Anmelden/Registrieren); das Startphase-Datum kommt aus
// der Einstellung (Admin → Pläne) und alle Hinweise verschwinden, wenn die Startphase aus ist; das Kontaktformular
// landet im Admin unter Feedback; Presse-Logos laden; /anfrage leitet auf /fuer-schulen.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium, request } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');
const B = 'http://localhost:3000';
const S = path.join(__dirname, 'shots') + '/';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function neu(b, breite = 1200) { const c = await b.newContext({ viewport: { width: breite, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); return p; }
async function login(b, n, pw) { const p = await neu(b); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }

const SEITEN = ['/', '/preise', '/funktionen', '/so-funktionierts', '/fuer-schulen', '/kontakt', '/presse', '/hilfe', '/demo', '/schulen', '/impressum', '/datenschutz'];
const STARTPHASE = (wert) => sql(`insert into einstellung (schluessel, wert) values ('plaene_startphase', '${JSON.stringify(wert)}') on conflict (schluessel) do update set wert = excluded.wert`);

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch; delete from feedback where funktion = 'kontakt'`);
  const vorher = sql(`select wert from einstellung where schluessel = 'plaene_startphase'`);
  const b = await chromium.launch();
  const r = await request.newContext({ baseURL: B, maxRedirects: 0 });
  try {
    console.log('1 Neue Seiten: 200, genau ein h1, Sitemap, Impressum/Datenschutz in der Fußzeile');
    const sm = await (await r.get('/sitemap.xml')).text();
    const p = await neu(b);
    for (const pfad of SEITEN) {
      const antwort = await p.goto(B + pfad);
      const h1 = await p.locator('h1').count();
      const fuss = (await p.locator('.o-fuss-spalten a[href="/impressum"]').count()) === 1 && (await p.locator('.o-fuss-spalten a[href="/datenschutz"]').count()) === 1;
      const inSitemap = sm.includes(`<loc>${B}${pfad === '/' ? '' : pfad}</loc>`);
      pruef(antwort.status() === 200 && h1 === 1 && fuss && inSitemap && p.url() === B + pfad, `${pfad}: ${antwort.status()}, ${h1} × h1, Fußzeile ${fuss ? 'ja' : 'nein'}, Sitemap ${inSitemap ? 'ja' : 'nein'}`);
    }
    for (const pfad of ['/login', '/registrieren']) {
      await p.goto(B + pfad);
      pruef((await p.locator('h1').count()) === 1 && (await p.locator('footer a[href="/impressum"]:visible').count()) === 1 && (await p.locator('footer a[href="/datenschutz"]:visible').count()) === 1, `${pfad}: ein h1, Impressum und Datenschutz in der Fußzeile`);
    }
    console.log('1b Schmale Fenster (Tablet, Handy): Menü statt Leiste, führt zur Seite; Favicon da');
    for (const breite of [900, 390]) {
      const m = await neu(b, breite);
      await m.goto(B + '/preise');
      const leisteWeg = !(await m.locator('.o-nav').isVisible());
      await m.click('.o-menue summary');
      await m.click('.o-menue nav a[href="/hilfe"]');
      await m.waitForURL(B + '/hilfe');
      const breiteOk = await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      pruef(leisteWeg && breiteOk, `${breite} px: Menü führt zu /hilfe, Leiste versteckt ${leisteWeg ? 'ja' : 'nein'}, kein Seitwärts-Scrollen ${breiteOk ? 'ja' : 'nein'}`);
      await m.context().close();
    }
    const ico = await r.get('/favicon.ico');
    pruef(ico.status() === 200 && (ico.headers()['content-type'] || '').includes('icon'), `/favicon.ico: ${ico.status()} ${ico.headers()['content-type']}`);
    await p.goto(B + '/registrieren');
    pruef(!(await p.locator('main').innerText()).includes('Wird nicht weitergegeben'), 'Registrieren: kein „Wird nicht weitergegeben“ (R4)');
    await p.goto(B + '/schule/gibt-es-nicht-p98');
    pruef((await p.locator('h1').innerText()).replace(/\s+/g, ' ').includes('Abhaken'), '404-Seite nach Vorlage (eingeloggt oder öffentlich)');
    const faq = await (await r.get('/hilfe')).text();
    pruef(faq.includes('"@type":"FAQPage"'), '/hilfe: FAQPage-JSON-LD (FAQ und Hilfe sind eine Seite)');
    const faqAlt = await r.get('/faq', { maxRedirects: 0 });
    pruef([307, 308].includes(faqAlt.status()) && faqAlt.headers().location.endsWith('/hilfe#fragen'), `/faq → /hilfe#fragen (${faqAlt.status()})`);
    const firmenAlt = await r.get('/fuer-firmen', { maxRedirects: 0 });
    pruef([307, 308].includes(firmenAlt.status()) && firmenAlt.headers().location.endsWith('/kooperationen'), `/fuer-firmen → /kooperationen (${firmenAlt.status()})`);
    const anfrage = await r.get('/anfrage');
    pruef([307, 308].includes(anfrage.status()) && anfrage.headers().location.endsWith('/fuer-schulen#anfrage'), `/anfrage → /fuer-schulen#anfrage (${anfrage.status()})`);
    for (const datei of ['prepped-wortmarke.svg', 'prepped-wortmarke-dunkel.png', 'prepped-app-icon.png', 'prepped-favicon.svg']) {
      const d = await r.get('/presse/logo/' + datei);
      pruef(d.status() === 200 && /image\/(svg\+xml|png)/.test(d.headers()['content-type']) && (await d.body()).length > 200, `Presse-Logo ${datei}`);
    }
    await p.goto(B + '/schulen?q=BRG');
    pruef((await p.locator('h1').count()) === 1 && (await p.locator('.o-ergebnis-kopf h2').count()) === 1, '/schulen?q=: Suche im Schulverzeichnis');

    console.log('2 Startphase-Datum aus der Einstellung');
    STARTPHASE({ an: true, bis: '2028-03-15', vorlaufTage: 30, gruenderMonate: 4 });
    await p.goto(B + '/');
    let txt = await p.locator('main').innerText();
    pruef(txt.includes('15. März 2028') && !txt.includes('31. August 2027'), 'Startseite: Datum aus der Einstellung (15. März 2028)');
    pruef(txt.includes('Es startet kein Abo'), 'Startseite: „Es startet kein Abo“ (R5)');
    await p.goto(B + '/preise');
    txt = await p.locator('main').innerText();
    pruef(txt.includes('15. März 2028') && txt.includes('15.3.2028') && txt.includes('4 Monate Plus') && txt.includes('kein Abo'), '/preise: Datum, Gründer-Monate und „kein Abo“ aus der Einstellung');
    STARTPHASE({ an: false, bis: '2028-03-15', vorlaufTage: 30, gruenderMonate: 4 });
    for (const pfad of ['/', '/preise', '/funktionen', '/so-funktionierts', '/fuer-schulen', '/hilfe', '/demo']) {
      await p.goto(B + pfad);
      const t = await p.locator('main').innerText();
      pruef(!/Startphase|Gründer/.test(t) && !(await p.locator('[data-startphase]').count()), `Startphase aus: ${pfad} ohne Startphase-Hinweis`);
    }
    await p.screenshot({ path: S + 'p98-ohne-startphase.png' });

    console.log('3 Kontaktformular → Admin → Feedback');
    const k = await neu(b);
    await k.goto(B + '/kontakt');
    pruef((await k.locator('.o-kt-ds a[href="/datenschutz"]').count()) === 1, 'Datenschutz-Hinweis mit Link (R3)');
    pruef((await k.locator('#kontakt-mail a[href="mailto:hallo@prepped.at"]').innerText()) === 'hallo@prepped.at', 'Kontakt: „Oder schreib direkt an hallo@prepped.at“');
    const presse = await (await k.request.get(B + '/presse')).text();
    pruef(presse.includes('href="mailto:hallo@prepped.at?subject=Presseanfrage"'), 'Presse: Mail an hallo@prepped.at mit Betreff Presseanfrage');
    await k.fill('#kt-name', 'Paula Presse');
    await k.fill('#kt-mail', 'paula@example.org');
    await k.fill('#kt-text', 'P98: Wie funktioniert der Schul-Plan genau?');
    await k.getByRole('button', { name: 'Nachricht senden' }).click();
    await k.waitForSelector('text=Angekommen.', { timeout: 10000 }).catch(() => {});
    pruef((await k.locator('.o-danke').count()) === 1, 'Danke-Ansicht');
    pruef(sql(`select count(*) from feedback where funktion = 'kontakt' and kontakt_email = 'paula@example.org' and text like 'P98:%'`) === '1', 'gespeichert als Feedback „Kontaktformular“');
    // Honigtopf: scheinbarer Erfolg, nichts gespeichert
    const bot = await neu(b);
    await bot.goto(B + '/kontakt');
    await bot.fill('#kt-name', 'Bot');
    await bot.fill('#kt-mail', 'bot@example.org');
    await bot.fill('#kt-text', 'P98-Bot kauft Uhren');
    await bot.evaluate(() => { document.querySelector('#kt-webseite').value = 'http://spam.example'; });
    await bot.getByRole('button', { name: 'Nachricht senden' }).click();
    await bot.waitForTimeout(2500);
    pruef(sql(`select count(*) from feedback where text like 'P98-Bot%'`) === '0', 'Honigtopf: Bot-Nachricht wird nicht gespeichert');
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(B + '/admin/feedback?funktion=kontakt');
    const adm = await a.locator('main').innerText();
    pruef(adm.includes('P98: Wie funktioniert der Schul-Plan genau?') && adm.includes('Paula Presse') && adm.includes('paula@example.org'), 'Admin → Feedback zeigt Nachricht, Name und E-Mail');

    for (const s of [p, k, bot, a]) if (s.__fehler.length) pruef(false, 'Browser-Fehler: ' + s.__fehler.join(' | '));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    if (vorher) sql(`update einstellung set wert = '${vorher.replace(/'/g, "''")}' where schluessel = 'plaene_startphase'`);
    else sql(`delete from einstellung where schluessel = 'plaene_startphase'`);
    sql(`delete from feedback where funktion = 'kontakt'`);
    await b.close();
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
