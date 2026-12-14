// Prepped denkt mit (Schalter „mitdenken“) · Idee 4 „Formel-Vorschau beim Tippen“ und Idee 10 „Gespeichert ✓ überall“
// (lib/formel-vorschau.ts, components/mitdenken/FormelVorschau.tsx, components/mitdenken/Gespeichert.tsx + mitdenken.css):
// 1 Schalter an (funktion_schalter per SQL auf „alle“, Zwischenspeicher über /admin/tester geleert): <html data-mitdenken>
// 2 Tutor: „x^2 + sqrt(2)“ zeigt unter dem Feld eine KaTeX-Vorschau (aria-hidden), normaler Text zeigt keine;
//   $…$-LaTeX wird so angezeigt, wie es dasteht
// 3 Merkzettel: Notiz ändern → „Gespeichert ✓“ (aria-live polite) neben dem Eintrag, nach ~2 s wieder weg; Notiz gespeichert
// 4 Konto → Benachrichtigungen: Erinnerung umschalten → „Gespeichert ✓“ in der Zeile, der Stand ist in der Datenbank
// 5 Schalter aus: keine Vorschau, kein Hinweis (nicht einmal die leere Live-Region) – Speichern funktioniert wie vorher
// Am Ende: Schalter-Zeile wie vorher, Erinnerungen von schueler.a wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
let ok = 0, fail = 0;
const fehler = [];
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw, opt) {
  const p = await neu(b, opt);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };
const text = async (l) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : '');

const SID = sql(`select id from "user" where username = 'schueler.a'`);
const MIT_VORHER = sql(`select coalesce((select stufe from funktion_schalter where schluessel = 'mitdenken'), '')`);
const ABM_VORHER = sql(`select coalesce(string_agg(art, ','), '') from mail_abmeldung where user_id = '${SID}'`);

/** Zwischenspeicher der Schalter am Server leeren (30 s): irgendeinen Schalter im Admin speichern (wie p129) */
const FB_VORHER = sql(`select coalesce((select stufe from funktion_schalter where schluessel = 'feedback_knopf'), '')`);
async function cacheLeeren(admin) {
  const wert = FB_VORHER || 'tester';
  await admin.goto(B + '/admin/tester');
  const sel = () => admin.locator('select[name="stufe-feedback_knopf"]');
  const gespeichert = () => admin.locator('tr[data-schalter="feedback_knopf"] .meldung.ok').waitFor({ timeout: 10000 });
  await sel().selectOption(wert === 'alle' ? 'tester' : 'alle'); await gespeichert();
  await admin.goto(B + '/admin/tester');
  await sel().selectOption(wert); await gespeichert();
  if (!FB_VORHER) sql(`insert into funktion_schalter (schluessel, stufe) values ('feedback_knopf', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
  await admin.waitForTimeout(300);
}
const mitdenkenSetzen = (stufe) => sql(`insert into funktion_schalter (schluessel, stufe) values ('mitdenken', '${stufe}') on conflict (schluessel) do update set stufe = '${stufe}', schule_id = null`);
/** Seite neu laden, bis <html data-mitdenken> so ist wie gewünscht (der Server merkt sich die Schalter bis zu 30 s) */
const schalterGilt = (p, pfad, an) => warte(async () => { await p.goto(B + pfad); return (await p.locator('html').getAttribute('data-mitdenken')) !== null === an; }, 45000);

async function zustimmen(p) {
  const z = p.locator('.tutor-einwilligung');
  if (await z.count()) { await z.locator('input[type=checkbox]').check(); await z.getByRole('button').click(); await p.waitForTimeout(800); }
}
const tutorFeld = (p) => p.locator('.tutor-eingabe textarea');
const vorschau = (p) => p.locator('.tutor-eingabe .formel-vorschau');

const MERK = JSON.stringify([{ id: 'p135-merk', titel: 'P135 Integralrechnung', unter: 'Mathematik', href: '/mathematik/integralrechnung/stoff', zeit: Date.now() }]);
async function merkzettelOeffnen(p) {
  await p.goto(B + '/merkzettel');
  await p.evaluate((m) => localStorage.setItem('ace-it-merkzettel', m), MERK);
  await p.reload();
  await p.locator('input[aria-label="Notiz zu P135 Integralrechnung"]').waitFor({ timeout: 10000 });
}
const merkNotiz = (p) => p.evaluate(() => (JSON.parse(localStorage.getItem('ace-it-merkzettel') || '[]').find((e) => e.id === 'p135-merk') || {}).notiz);

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  const b = await chromium.launch();
  const seiten = [];
  let admin = null;
  try {
    admin = await login(b, 'admin', 'testtest1234');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(s);

    console.log('1 Schalter an');
    mitdenkenSetzen('alle');
    await cacheLeeren(admin);
    pruef(await schalterGilt(s, '/tutor?neu=1', true), '<html data-mitdenken>');

    console.log('2 Tutor: Formel-Vorschau');
    await zustimmen(s);
    await tutorFeld(s).waitFor({ timeout: 10000 });
    await tutorFeld(s).fill('Hallo, wie geht das?');
    await s.waitForTimeout(500);
    pruef((await vorschau(s).count()) === 0, 'normaler Text: keine Vorschau');
    await tutorFeld(s).fill('Was ist x^2 + sqrt(2)?');
    pruef(await warte(async () => (await vorschau(s).locator('.katex').count()) > 0, 5000), 'Mathe: Vorschau mit KaTeX unter dem Feld');
    pruef((await vorschau(s).getAttribute('aria-hidden')) === 'true', 'Vorschau ist aria-hidden');
    pruef((await vorschau(s).locator('.katex .msupsub').count()) > 0 && (await vorschau(s).locator('.katex .sqrt').count()) > 0, 'Hochzahl und Wurzel gesetzt');
    pruef(!(await text(vorschau(s))).includes('sqrt'), 'kein „sqrt“ mehr im Bild');
    await tutorFeld(s).fill('Was ist x^');
    await s.waitForTimeout(300);
    pruef((await vorschau(s).count()) === 1, 'halb getippt („x^“): Vorschau bleibt stehen');
    await tutorFeld(s).fill('Stimmt $\\frac{1}{2}$ so?');
    pruef(await warte(async () => (await vorschau(s).locator('.katex .mfrac').count()) > 0, 5000), '$…$-LaTeX: Bruch angezeigt');
    await tutorFeld(s).fill('Das verstehe ich nicht');
    await s.waitForTimeout(300);
    pruef((await vorschau(s).count()) === 0, 'zurück zu Text: Vorschau weg');
    await tutorFeld(s).fill('');

    console.log('3 Merkzettel: Notiz');
    await merkzettelOeffnen(s);
    const notiz = s.locator('input[aria-label="Notiz zu P135 Integralrechnung"]');
    const hinweis = s.locator('.wunsch .gespeichert');
    pruef((await hinweis.count()) === 1 && (await hinweis.getAttribute('aria-live')) === 'polite', 'Live-Region (aria-live polite) ist da, noch leer');
    pruef((await text(hinweis)) === '', 'vorher kein Text');
    await notiz.fill('Seite 3 nochmal');
    await notiz.press('Tab');
    pruef(await warte(async () => (await text(hinweis)) === 'Gespeichert ✓', 3000), '„Gespeichert ✓“ nach dem Verlassen des Felds');
    pruef((await merkNotiz(s)) === 'Seite 3 nochmal', 'Notiz ist gespeichert');
    pruef(await warte(async () => (await text(hinweis)) === '', 4000), 'Hinweis verschwindet nach ~2 s');

    console.log('4 Konto: Erinnerungen');
    await s.goto(B + '/konto/benachrichtigungen');
    const zeile = s.locator('#erinnerungen .schalter-zeile').first();
    await zeile.waitFor({ timeout: 10000 });
    const schalter = zeile.locator('input[type=checkbox]');
    const vorherAn = await schalter.isChecked();
    await schalter.click();
    pruef(await warte(async () => (await text(zeile.locator('.gespeichert'))) === 'Gespeichert ✓', 5000), '„Gespeichert ✓“ in der umgeschalteten Zeile');
    pruef((await s.locator('#erinnerungen .gespeichert[data-gespeichert="ok"]').count()) === 1, 'nur in dieser Zeile');
    const nachher = sql(`select count(*) from mail_abmeldung where user_id = '${SID}'`);
    await s.waitForTimeout(300);
    pruef((await schalter.isChecked()) === !vorherAn, 'Schalter steht um');
    // zurückschalten
    await s.waitForTimeout(2200);
    await schalter.click();
    pruef(await warte(async () => (await text(zeile.locator('.gespeichert'))) === 'Gespeichert ✓', 5000), 'zurückgeschaltet: wieder „Gespeichert ✓“');
    pruef(sql(`select count(*) from mail_abmeldung where user_id = '${SID}'`) !== nachher, 'Stand in der Datenbank geändert');

    console.log('5 Schalter aus: alles wie vorher');
    mitdenkenSetzen('aus');
    await cacheLeeren(admin);
    pruef(await schalterGilt(s, '/tutor?neu=1', false), 'kein data-mitdenken');
    await tutorFeld(s).waitFor({ timeout: 10000 });
    await tutorFeld(s).fill('Was ist x^2 + sqrt(2)?');
    await s.waitForTimeout(800);
    pruef((await s.locator('.formel-vorschau').count()) === 0, 'Tutor: keine Vorschau');
    await tutorFeld(s).fill('');
    await merkzettelOeffnen(s);
    pruef((await s.locator('.gespeichert').count()) === 0, 'Merkzettel: kein Hinweis, keine Live-Region');
    await notiz.fill('Ohne Hinweis');
    await notiz.press('Tab');
    await s.waitForTimeout(600);
    pruef((await s.locator('.gespeichert').count()) === 0, 'Merkzettel: nach dem Speichern kein „Gespeichert ✓“');
    pruef((await merkNotiz(s)) === 'Ohne Hinweis', 'Merkzettel: Notiz trotzdem gespeichert');
    await s.goto(B + '/konto/benachrichtigungen');
    await zeile.waitFor({ timeout: 10000 });
    const vorAus = await schalter.isChecked();
    await schalter.click();
    await s.waitForTimeout(1000);
    pruef((await s.locator('#erinnerungen .gespeichert').count()) === 0, 'Erinnerungen: kein Hinweis');
    pruef((await schalter.isChecked()) === !vorAus, 'Erinnerungen: Umschalten geht wie vorher');
    await schalter.click();
    await s.waitForTimeout(1000);
    await s.evaluate(() => localStorage.removeItem('ace-it-merkzettel'));

    for (const p of seiten) fehler.push(...p.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.slice(0, 3).join(' | ') : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    try {
      // Erinnerungen von schueler.a wie vorher
      sql(`delete from mail_abmeldung where user_id = '${SID}'`);
      for (const art of ABM_VORHER.split(',').filter(Boolean)) sql(`insert into mail_abmeldung (user_id, art) values ('${SID}', '${art}') on conflict do nothing`);
      // Schalter wie vorher (ohne Zeile: „tester“ wie in den Grunddaten – die Vorgabe ist „fertig“)
      if (MIT_VORHER) mitdenkenSetzen(MIT_VORHER);
      else sql(`insert into funktion_schalter (schluessel, stufe) values ('mitdenken', 'tester') on conflict (schluessel) do update set stufe = 'tester', schule_id = null`);
      if (admin) await cacheLeeren(admin);
    } catch (e) { fail++; console.log('  ✗ Aufräumen:', e.message); }
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
