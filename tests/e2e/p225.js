// p225 · Onboarding Stufe 1, Aufgabe C (Product Audit PA-006, PA-007)
// 1 Registrieren, Schritt 2 (app/registrieren/RegistrierenFormular.tsx): der Statistik-Hinweis ist nur Info (kein Haken);
//   Pflicht ist ein sichtbarer Haken „Ich akzeptiere die Nutzungsbedingungen …“ (Feld hinweisGelesen). Ohne ihn und ohne
//   Altersangabe erscheint beim Absenden je eine sichtbare Meldung direkt am Feld, es entsteht kein Konto. Mit beidem
//   geht es weiter zu „E-Mail bestätigen“.
// 2 Demo (Schüler:in): /hochladen und /hochladen/meins zeigen statt 404 eine kurze Erklärung (app/hochladen/DemoHochladen.tsx);
//   „Kostenlos starten“ beendet die Demo und öffnet /registrieren.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b, opt = {}) {
  // eigene IP für Registrier- und Demo-Bremse (lib/versuchsbremse.ts) – andere Tests kommen von 127.0.0.1
  const ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, extraHTTPHeaders: { 'x-real-ip': '198.51.100.225' }, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  return p;
}
const text = async (p, sel = 'main') => (await p.locator(sel).first().innerText()).replace(/\s+/g, ' ');

(async () => {
  sql('delete from rate_limit');
  sql(`delete from "user" where username = 'p225.neu' or email = 'p225.neu@example.org'`);
  const b = await chromium.launch();
  try {
    console.log('1 Registrieren: Pflicht-Haken sichtbar, Meldung am Haken');
    const klassenCode = sql(`select code from klasse where code is not null and demo_welt is null order by id limit 1`);
    const r = await neu(b);
    await r.goto(B + '/registrieren');
    await r.fill('#vorname', 'Paula'); await r.fill('#nachname', 'Test');
    await r.fill('#benutzername', 'p225.neu'); await r.fill('#email', 'p225.neu@example.org');
    await r.fill('#passwort', 'p225passwort1');
    await r.click('#weiter');
    await r.locator('[data-schritt="2"]').waitFor({ state: 'visible', timeout: 8000 });
    if (klassenCode) await r.fill('#klassenCode', klassenCode);
    pruef((await r.locator('[data-test="reg-statistik"]').isVisible()) && (await r.locator('[data-test="reg-statistik"] input').count()) === 0, 'Statistik: nur Info, kein Haken');
    const haken = r.locator('[data-test="reg-zustimmung"] input[type=checkbox][name=hinweisGelesen]');
    pruef((await haken.isVisible()) && /Nutzungsbedingungen/.test(await text(r, '[data-test="reg-zustimmung"]')) && /Pflicht/.test(await text(r, '[data-test="reg-zustimmung"]')), 'sichtbarer Pflicht-Haken mit Nutzungsbedingungen');
    pruef(/später ergänzen/.test(await text(r, '.auth-kopf')), 'Kopf: ein Satz, Schule und Code später');

    // ohne Alter und ohne Haken absenden
    await r.getByRole('button', { name: /Account anlegen/ }).click();
    await r.waitForTimeout(800);
    const zFehlt = r.locator('[data-test="reg-zustimmung-fehlt"]');
    const aFehlt = r.locator('[data-test="reg-alter-fehlt"]');
    pruef((await zFehlt.isVisible()) && /Haken/.test(await zFehlt.innerText()), 'ohne Haken: Meldung direkt am Haken');
    pruef(await aFehlt.isVisible(), 'ohne Alter: Meldung bei der Altersfrage');
    pruef(/\/registrieren$/.test(r.url()) && sql(`select count(*) from "user" where username = 'p225.neu'`) === '0', 'kein Konto angelegt');

    // Alter ja, Haken fehlt weiter
    await r.locator('input[name=mind14][value=ja]').check();
    pruef((await aFehlt.count()) === 0, 'Alter beantwortet: Meldung weg');
    await r.getByRole('button', { name: /Account anlegen/ }).click();
    await r.waitForTimeout(800);
    pruef((await zFehlt.isVisible()) && sql(`select count(*) from "user" where username = 'p225.neu'`) === '0', 'nur Haken fehlt: Meldung bleibt, kein Konto');

    // Haken setzen → weiter
    await haken.check();
    pruef((await zFehlt.count()) === 0, 'Haken gesetzt: Meldung weg');
    await r.getByRole('button', { name: /Account anlegen/ }).click();
    await r.waitForURL(/\/registrieren\/bestaetigen/, { timeout: 15000 });
    pruef(sql(`select count(*) from "user" where username = 'p225.neu'`) === '1', 'mit Haken: Konto angelegt, weiter zu „E-Mail bestätigen“');
    pruef(r.__fehler.length === 0, 'keine Fehler im Browser ' + r.__fehler.join(' | '));
    await r.context().close();

    console.log('2 Demo: Hochladen ohne 404');
    const g = await neu(b);
    await g.goto(B + '/demo');
    await g.getByRole('button', { name: /Demo starten als Schüler/ }).click();
    await g.waitForURL(B + '/', { timeout: 20000 });
    const welt = Number(sql(`select demo_welt from "user" where username like 'demo-%-anna' order by created_at desc limit 1`));
    let a = await g.goto(B + '/hochladen');
    pruef(a.status() === 200, `/hochladen in der Demo: Status ${a.status()} (kein 404)`);
    const seite = g.locator('[data-test="demo-hochladen"]');
    pruef((await seite.isVisible()) && (await text(g)).includes('In der Demo ist Hochladen aus.') && (await text(g)).includes('Heft fotografierst'), 'Erklärtext sichtbar');
    pruef((await g.locator('[data-test="demo-hochladen-starten"]').isVisible()), 'Knopf „Kostenlos starten“');
    a = await g.goto(B + '/hochladen/meins');
    pruef(a.status() === 200 && (await seite.isVisible()), `/hochladen/meins in der Demo: Status ${a.status()}, Erklärung`);
    // Handy: über die Leiste unten (falls dort „Hochladen“ steht) landet man auch auf der Erklärung
    await g.setViewportSize({ width: 390, height: 844 });
    await g.goto(B + '/');
    const unten = g.locator('.unten-leiste a[href="/hochladen"]');
    if (await unten.count()) {
      await unten.first().click();
      await g.waitForURL(/\/hochladen$/, { timeout: 10000 });
      pruef(await seite.isVisible(), 'Handy: „+ Hochladen“ in der Leiste → Erklärung statt 404');
    }
    await g.goto(B + '/hochladen');
    await g.locator('[data-test="demo-hochladen-starten"]').click();
    await g.waitForURL(/\/registrieren$/, { timeout: 20000 });
    pruef(sql(`select count(*) from demo_welt where id = ${welt}`) === '0', '„Kostenlos starten“: Demo beendet, Registrierung offen');
    pruef(g.__fehler.length === 0, 'keine Fehler im Browser ' + g.__fehler.join(' | '));
    await g.context().close();
  } finally {
    sql(`delete from "user" where username = 'p225.neu'`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
