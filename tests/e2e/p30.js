// XSS: eingeschleustes HTML/JS in Nutzerinhalten wird nie ausgeführt; CSP mit Nonce blockt Inline-Skripte
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw) { const c = await b.newContext(); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__treffer = []; p.on('dialog', (d) => { p.__treffer.push('dialog:' + d.message()); d.dismiss().catch(() => {}); }); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }
const NUTZLAST = [`<img src=x onerror="alert('XSS-TREFFER-1')">`, `<script>alert('XSS-TREFFER-2')</script>`, `<svg onload="alert('XSS-TREFFER-3')"></svg>`, `"><iframe src="javascript:alert('XSS-TREFFER-4')">`];
const lit = (t) => `$P30$${t}$P30$`; // Postgres-Dollar-Quoting

(async () => {
  sql(`delete from rate_limit; delete from wunsch where text like 'P30%'`);
  const b = await chromium.launch();

  console.log('1 CSP: Nonce statt unsafe-inline');
  const s = await login(b, 'schueler.a', 'schueler.apass1');
  const r = await s.goto(B + '/wuensche');
  const csp = r.headers()['content-security-policy'] || '';
  const nonce = (csp.match(/'nonce-([^']+)'/) || [])[1];
  pruef(!!nonce && !/script-src[^;]*'unsafe-inline'/.test(csp), `script-src mit Nonce, ohne 'unsafe-inline' (${(csp.match(/script-src [^;]*/) || [''])[0]})`);
  const html = await r.text();
  const inline = [...html.matchAll(/<script\b([^>]*)>/g)].map((m) => m[1]).filter((a) => !/\bsrc=/.test(a));
  pruef(inline.length > 0 && inline.every((a) => a.includes(`nonce="${nonce}"`)), `alle ${inline.length} eingebetteten Next.js-Skripte tragen den Nonce`);
  const r2 = await s.context().request.get(B + '/wuensche');
  const nonce2 = ((r2.headers()['content-security-policy'] || '').match(/'nonce-([^']+)'/) || [])[1];
  pruef(!!nonce2 && nonce2 !== nonce, 'Nonce ist bei jeder Anfrage neu');
  const gelaufen = await s.evaluate(async () => {
    window.__xss = 0;
    const d = document.createElement('div'); d.innerHTML = `<img src="/gibtsnicht.png" onerror="window.__xss=1">`; document.body.appendChild(d);
    const sc = document.createElement('script'); sc.textContent = 'window.__xss=2'; document.body.appendChild(sc);
    await new Promise((res) => setTimeout(res, 800));
    return window.__xss;
  });
  pruef(gelaufen === 0, `eingeschleustes onerror= und <script> werden von der CSP geblockt (__xss=${gelaufen})`);
  // Seite funktioniert trotzdem (React ist hydriert: Knopf reagiert)
  const lr = await s.goto(B + '/wuensche');
  pruef(lr.ok() && (await s.evaluate(() => !!document.querySelector('textarea[name=text]'))), 'Seite lädt und ist bedienbar');

  console.log('2 Wunsch-Text mit HTML/Skript (gespeichert, dann angezeigt)');
  const C = sql(`select id from "user" where username='schueler.c'`);
  NUTZLAST.forEach((n, i) => sql(`insert into wunsch (user_id, text, kurs_id, fach) values ('${C}', ${lit(`P30 ${i} ${n}`)}, null, null)`));
  await s.goto(B + '/wuensche'); await s.waitForTimeout(1200);
  const text = await s.locator('main').innerText();
  pruef(NUTZLAST.every((n) => text.includes(n)), 'HTML erscheint als sichtbarer Text, nicht als Element');
  pruef((await s.locator('main img[src="x"], main svg[onload], main iframe').count()) === 0, 'kein <img>/<svg>/<iframe> aus dem Wunsch im DOM');
  const a = await login(b, 'admin', 'testtest1234');
  await a.goto(B + '/admin/wuensche'); await a.waitForTimeout(1200);
  pruef((await a.locator('main').innerText()).includes(NUTZLAST[0]), 'Admin-Ansicht zeigt den Text maskiert');

  console.log('3 Lernseite: Markdown mit HTML, javascript:-Links, gefälschter Link-Baustein');
  const SEITE = sql(`select id from stoff_seite where thema_id='mathematik/integralrechnung' and slug='lineare-funktionen'`);
  const alt = sql(`select bloecke::text from stoff_seite where id=${SEITE}`);
  const neu = JSON.parse(alt).concat([
    { id: 'p30a', typ: 'text', md: `P30 Markdown ${NUTZLAST[0]} ${NUTZLAST[1]} [P30-JS-Link](javascript:alert('XSS-TREFFER-5')) [P30-DATA](data:text/html,<script>alert(1)</script>)` },
    { id: 'p30b', typ: 'link', url: "javascript:alert('XSS-TREFFER-6')", titel: 'P30 Link-Baustein', text: '' },
    { id: 'p30c', typ: 'text', md: `$\\href{javascript:alert('XSS-TREFFER-7')}{P30KATEX}$` },
  ]);
  sql(`update stoff_seite set bloecke = ${lit(JSON.stringify(neu))}::jsonb where id=${SEITE}`);
  try {
    await a.goto(B + '/mathematik/integralrechnung/lineare-funktionen'); await a.waitForTimeout(1500);
    const seite = await a.locator('main').innerText();
    pruef(seite.includes('P30 Markdown') && (await a.locator('main img[src="x"], main script:not([src])').evaluateAll((l) => l.filter((x) => /XSS/.test(x.outerHTML)).length)) === 0, 'Markdown-Baustein: rohes HTML wird verworfen, kein <img>/<script> entsteht');
    const hrefs = await a.locator('main a').evaluateAll((l) => l.map((x) => x.getAttribute('href') || ''));
    pruef(!hrefs.some((h) => /^\s*(javascript|data|vbscript):/i.test(h)), `kein Link mit javascript:/data: auf der Seite (${hrefs.length} Links geprüft)`);
    pruef(!seite.includes('P30 Link-Baustein'), 'Link-Baustein mit javascript: wird gar nicht angezeigt');
    for (const t of ['P30-JS-Link', 'P30-DATA', 'P30KATEX']) {
      const l = a.locator('main a', { hasText: t });
      if (await l.count()) await l.first().click({ timeout: 2000 }).catch(() => {});
    }
    await a.waitForTimeout(800);
  } finally {
    sql(`update stoff_seite set bloecke = ${lit(alt)}::jsonb where id=${SEITE}`);
  }

  console.log('4 Link-Material mit javascript: (am Server vorbei in die Datenbank geschrieben)');
  const m = sql(`insert into material (besitzer_id, art, titel, url, urheberrecht_bestaetigt) select id, 'link', 'P30 Material', ${lit("javascript:alert('XSS-TREFFER-8')")}, true from "user" where username='lehrerin' returning id`).split('\n')[0];
  try {
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    await l.goto(B + '/unterricht/material'); await l.waitForTimeout(1200);
    const link = l.locator('a', { hasText: 'P30 Material' });
    pruef((await link.count()) > 0 && !((await link.first().getAttribute('href')) || '').toLowerCase().startsWith('javascript'), 'Material-Link ohne javascript:-Adresse');
    if (await link.count()) await link.first().click({ timeout: 2000 }).catch(() => {});
    await l.waitForTimeout(500);
    pruef(l.__treffer.length === 0, 'kein Skript in der Material-Liste ausgeführt');
  } finally { sql(`delete from material where id=${m}`); }

  console.log('5 Merkzettel aus dem Browser-Speicher mit javascript:-Adresse');
  await s.evaluate(() => localStorage.setItem('ace-it-merkzettel', JSON.stringify([{ id: 'p30', titel: 'P30 Merk böse', unter: 'Test', href: "javascript:alert('XSS-TREFFER-9')", zeit: Date.now() }, { id: 'p30b', titel: 'P30 Merk fremd', unter: 'Test', href: '//boese.example', zeit: Date.now() }, { id: 'p30c', titel: 'P30 Merk ok', unter: 'Test', href: '/mathematik', zeit: Date.now() }])));
  await s.goto(B + '/merkzettel'); await s.waitForTimeout(1000);
  const merk = await s.locator('main').innerText();
  pruef(!merk.includes('P30 Merk böse') && !merk.includes('P30 Merk fremd') && merk.includes('P30 Merk ok'), 'nur der Eintrag mit eigener Adresse wird angezeigt');
  await s.evaluate(() => localStorage.removeItem('ace-it-merkzettel'));

  console.log('6 Gesamt');
  const alle = [...s.__treffer, ...a.__treffer];
  pruef(alle.length === 0, `kein einziges eingeschleustes Skript lief (${alle.join(', ') || 'keins'})`);

  sql(`delete from wunsch where text like 'P30%'`);
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
