// p143 – Mehrsprachigkeit Etappe 3: Lehrkraft- und Admin-Bereich auf Englisch (gemerkte Sprache prepped_sprache = en)
// 1 Lehrkraft: Heute und Unterricht-Seiten liefern <html lang="en">, englische Überschrift, keine Fehler in der Konsole
// 2 Admin: alle Admin-Bereiche ebenso, Admin-Navigation englisch
// 3 Ohne gemerkte Sprache bleibt alles deutsch
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const LEHRKRAFT = ['/', '/unterricht', '/unterricht/stoff', '/unterricht/termine', '/unterricht/einreichungen', '/unterricht/material', '/unterricht/rueckmeldungen', '/hilfe', '/konto'];
const ADMIN = ['/admin', '/admin/nutzer', '/admin/schulen', '/admin/klassen', '/admin/einladungen', '/admin/einstellungen', '/admin/system', '/admin/plaene',
  '/admin/feedback', '/admin/meldungen', '/admin/ki', '/admin/medien', '/admin/protokoll', '/admin/jobs', '/admin/faecher', '/admin/ueberwachung',
  '/admin/umfragen', '/admin/nutzung', '/admin/tester', '/admin/wuensche', '/admin/vorschlaege', '/admin/material', '/admin/pruefungen', '/admin/updates'];
// typische deutsche Bedienwörter, die in englischen Überschriften nicht vorkommen dürfen
const DEUTSCH = /\b(Übersicht|Einstellungen|Nutzer|Schulen|Klassen|Unterricht|Einladungen|Meldungen|Wünsche|Vorschläge|Prüfungen|Fächer|Protokoll|Überwachung|Umfragen|Nutzung|Termine|Einreichungen|Rückmeldungen|Hilfe|Heute)\b/;

async function login(b, n, pw, en) {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }, ...(en ? [{ name: 'prepped_sprache', value: 'en', url: B }] : [])]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
async function seiten(p, liste, sprache) {
  for (const s of liste) {
    const a = await p.goto(B + s);
    const lang = await p.getAttribute('html', 'lang');
    const h1 = ((await p.locator('h1').first().textContent({ timeout: 3000 }).catch(() => '')) || '').trim();
    const gut = a.status() < 400 && lang === sprache && (sprache === 'de' || !DEUTSCH.test(h1));
    pruef(gut, `${s}: ${a.status()}, lang=${lang}, „${h1.slice(0, 50)}“`);
  }
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Lehrkraft auf Englisch');
    const l = await login(b, 'lehrerin', 'lehrerin1234', true);
    await seiten(l, LEHRKRAFT, 'en');
    fehler.push(...l.__fehler);
    console.log('2 Admin auf Englisch');
    const a = await login(b, 'admin', 'testtest1234', true);
    await seiten(a, ADMIN, 'en');
    await a.goto(B + '/admin');
    const nav = await a.locator('nav').allInnerTexts();
    pruef(nav.join(' ').length > 0 && !/\bEinstellungen\b|\bÜbersicht\b/.test(nav.join(' ')), 'Admin-Navigation englisch');
    fehler.push(...a.__fehler);
    console.log('3 Ohne gemerkte Sprache deutsch');
    const d = await login(b, 'admin', 'testtest1234', false);
    await seiten(d, ['/admin', '/admin/einstellungen', '/unterricht'], 'de');
    fehler.push(...d.__fehler);
    pruef(fehler.length === 0, `keine Fehler in der Konsole ${fehler.slice(0, 3).join(' | ')}`);
  } catch (e) { fail++; console.log('  ✗ Abbruch:', e.message); }
  finally { await b.close(); }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
