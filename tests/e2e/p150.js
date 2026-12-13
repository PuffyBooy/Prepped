// p150 – Bezahlen für Plus (Schalter „bezahlen“) aus: nichts Sichtbares ändert sich, die neuen Seiten brechen nicht
// (app/konto/plan, app/konto/plan/PlusHolen.tsx, app/eltern/plus, app/admin/plaene/BezahlenBereich.tsx, proxy.ts)
// 1 Schüler:in, Schalter aus: /konto/plan zeigt kein „Plus holen“, keinen Preis, keinen Testmodus; „Preis folgt“ bleibt;
//   auch mit ?bezahlt=1 kein Hinweis
// 2 /eltern/plus ohne Login mit falschem Token: Zustand „ungültig“, kein Knopf zur Kasse; ohne Token ebenso;
//   /eltern/plus/verwalten und /eltern/plus/danke ohne Login erreichbar, noindex
// 3 Admin → Pläne lädt mit dem Abschnitt „Bezahlen (Stripe)“
// Echte Stripe-Kasse ist in der CI nicht erreichbar – Kasse und Kundenportal werden hier nicht getestet.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
const K = 'bezahlen';
const STUFE_VORHER = sql(`select coalesce((select stufe from funktion_schalter where schluessel = '${K}'), '')`);

async function neu(b) {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  return p;
}
async function login(b, n, pw) {
  const p = await neu(b);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  sql(`insert into funktion_schalter (schluessel, stufe) values ('${K}', 'aus') on conflict (schluessel) do update set stufe = 'aus'`);
  const b = await chromium.launch();
  const fehler = [];
  try {
    console.log('1 Konto → Mitgliedschaft mit Schalter aus');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    for (const q of ['', '?bezahlt=1', '?abbruch=1']) {
      const a = await s.goto(B + '/konto/plan' + q);
      pruef(a.status() < 400, `/konto/plan${q}: ${a.status()}`);
      const plus = s.locator('[data-paket="plus"]');
      pruef(await plus.count() === 1, 'Plus-Karte da');
      pruef(await s.locator('[data-plus-holen]').count() === 0, 'kein Knopf „Plus holen“');
      pruef(await s.locator('[data-plus-preis], [data-testmodus], [data-abo], [data-plus-dialog]').count() === 0, 'kein Preis, kein Testmodus, kein Abo, kein Dialog');
      pruef(await s.locator('[data-bezahl-rueckkehr]').count() === 0, 'kein Hinweis nach der Kasse');
      const text = await plus.innerText();
      pruef(/Preis folgt/.test(text) && !/€/.test(text), 'Plus-Karte: „Preis folgt“, kein Betrag');
    }
    fehler.push(...s.__fehler);

    console.log('2 Seiten für Eltern ohne Login');
    const e = await neu(b);
    for (const pfad of ['/eltern/plus?t=falsch-falsch-falsch-falsch-123', '/eltern/plus']) {
      const a = await e.goto(B + pfad);
      pruef(a.status() < 400 && new URL(e.url()).pathname === '/eltern/plus', `${pfad}: ohne Login erreichbar (${a.status()})`);
      pruef(await e.getAttribute('[data-eltern-plus]', 'data-eltern-plus') === 'ungueltig', 'Zustand „ungültig“');
      pruef(await e.locator('#eltern-plus-kasse').count() === 0, 'kein Knopf zur Kasse');
      const robots = await e.getAttribute('meta[name="robots"]', 'content').catch(() => null);
      pruef(/noindex/.test(robots || ''), `noindex (${robots})`);
    }
    let a = await e.goto(B + '/eltern/plus/verwalten?t=falsch-falsch-falsch-falsch-123');
    pruef(a.status() < 400 && new URL(e.url()).pathname === '/eltern/plus/verwalten', `/eltern/plus/verwalten ohne Login erreichbar (${a.status()})`);
    pruef(await e.locator('#eltern-plus-portal').count() === 1, 'Knopf zum Kundenportal (erst per POST)');
    a = await e.goto(B + '/eltern/plus/verwalten');
    pruef(await e.getAttribute('[data-eltern-plus]', 'data-eltern-plus') === 'ungueltig', 'verwalten ohne Token: ungültig');
    a = await e.goto(B + '/eltern/plus/danke');
    pruef(a.status() < 400 && await e.getAttribute('[data-eltern-plus]', 'data-eltern-plus') === 'danke', '/eltern/plus/danke erreichbar');
    fehler.push(...e.__fehler);

    console.log('3 Admin → Pläne');
    const ad = await login(b, 'admin', 'testtest1234');
    a = await ad.goto(B + '/admin/plaene');
    pruef(a.status() < 400, `/admin/plaene: ${a.status()}`);
    pruef(await ad.locator('section#bezahlen h2').count() === 1, 'Abschnitt „Bezahlen (Stripe)“ da');
    pruef(await ad.locator('#startphase').count() === 1 && await ad.locator('#codes').count() === 1, 'übrige Abschnitte weiter da');
    fehler.push(...ad.__fehler);

    pruef(fehler.length === 0, `keine Fehler in der Konsole ${fehler.slice(0, 3).join(' | ')}`);
  } catch (err) { fail++; console.log('  ✗ Abbruch:', err.message); }
  finally {
    await b.close();
    if (STUFE_VORHER) sql(`update funktion_schalter set stufe = '${STUFE_VORHER}' where schluessel = '${K}'`);
    else sql(`delete from funktion_schalter where schluessel = '${K}'`);
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
