// Produktion: nichts Internes erreichbar (.git, .env, Quellcode, Source-Maps); Fehler nur allgemein, Details im Server-Log
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
const LOG = __dirname + '/server.log';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw) { const c = await b.newContext(); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.on('dialog', (d) => d.accept()); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }
const GEHEIM = 'P34GEHEIM password=hunter2';

(async () => {
  sql(`delete from rate_limit`);
  const b = await chromium.launch();
  const a = await login(b, 'admin', 'testtest1234');
  const req = a.context().request;

  console.log('1 Nichts Internes erreichbar (auch eingeloggt als Admin)');
  const pfade = ['/.git/config', '/.git/HEAD', '/.git/', '/.env', '/.env.example', '/.env.local', '/package.json', '/package-lock.json', '/next.config.ts', '/tsconfig.json', '/Dockerfile', '/docker-compose.yml', '/Caddyfile', '/lib/auth.ts', '/app/layout.tsx', '/drizzle/0023_rls_persoenlich.sql', '/scripts/backup.sh', '/uploads/', '/.next/BUILD_ID', '/_next/../.git/config', '/public/sw.js', '/node_modules/next/package.json', '/api/inhalt/mathematik/stoff/x/..%2F..%2F..%2F..%2F.git%2Fconfig', '/README.md'];
  const offen = [];
  for (const p of pfade) {
    const r = await req.get(B + p, { maxRedirects: 0 });
    const t = await r.text();
    if (r.status() === 200 && /\[core\]|ref: refs|BETTER_AUTH|"dependencies"|import |FROM node|server_name|CREATE |#!\/|DATABASE_URL/.test(t)) offen.push(`${p} (${r.status()})`);
  }
  pruef(offen.length === 0, `${pfade.length} interne Pfade: keiner liefert Inhalt ${offen.join(', ')}`);

  console.log('2 Keine Source-Maps, kein Debug');
  const r0 = await req.get(B + '/');
  const html = await r0.text();
  const skripte = [...new Set([...html.matchAll(/src="(\/_next\/static\/[^"]+\.js)"/g)].map((m) => m[1]))];
  let maps = 0, kommentar = 0;
  for (const s of skripte) {
    if ((await req.get(B + s + '.map')).status() === 200) maps++;
    if (/sourceMappingURL=/.test(await (await req.get(B + s)).text())) kommentar++;
  }
  pruef(skripte.length > 3 && maps === 0 && kommentar === 0, `${skripte.length} Skripte: keine .map-Datei abrufbar, kein sourceMappingURL-Verweis`);
  pruef(!r0.headers()['x-powered-by'] && !/__nextjs_original-stack-frame|react-refresh|webpack-hmr|turbopack-hmr/.test(html), 'kein X-Powered-By, kein Dev-/Hot-Reload-Code in der Seite');
  const dev = await req.get(B + '/__nextjs_original-stack-frame?file=x');
  pruef(dev.status() !== 200 || !(await dev.text()).includes('"originalStackFrame"'), `Entwickler-Endpunkt für Stacktraces nicht aktiv (${dev.status()})`);

  console.log('3 Fehler: Nutzer sieht nur allgemeine Meldung, Details stehen im Server-Log');
  // Datenbank-Fehler mit „Geheimnis“ im Text erzwingen
  sql(`create or replace function p34_fehler() returns trigger language plpgsql as $f$ begin raise exception '${GEHEIM}'; end $f$`);
  sql(`drop trigger if exists p34 on wunsch; create trigger p34 before insert on wunsch for each row execute function p34_fehler()`);
  sql(`drop trigger if exists p34 on kurs_klasse; create trigger p34 before insert or delete on kurs_klasse for each row execute function p34_fehler()`);
  const logVorher = fs.statSync(LOG).size;
  try {
    // a) Server-Funktion OHNE eigene Fehlerbehandlung (Wunsch abschicken) → Next.js-Fehlerseite
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    await s.goto(B + '/wuensche');
    await s.fill('textarea[name=text]', 'P34 Wunsch, der scheitert');
    const antworten = [];
    await s.route('**/wuensche*', async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      const antwort = await route.fetch();
      antworten.push(await antwort.text());
      await route.fulfill({ response: antwort });
    });
    await s.locator('form').filter({ has: s.locator('textarea[name=text]') }).locator('button[type=submit]').click();
    for (let i = 0; i < 30 && !antworten.length; i++) await s.waitForTimeout(200);
    await s.waitForTimeout(1500);
    const sichtbar = await s.locator('body').innerText(); for (const t of antworten) { const m = t.match(/P34GEHEIM|hunter2|at .*\.js:\d+/); if (m) console.log('    TREFFER:', t.slice(Math.max(0, m.index - 300), m.index + 200).replace(/\s+/g, ' ')); }
    pruef(antworten.length > 0 && !antworten.some((t) => t.includes('P34GEHEIM') || t.includes('hunter2') || /at .*\.js:\d+/.test(t)), 'Antwort an den Browser enthält weder Fehlermeldung noch Stacktrace');
    pruef(!sichtbar.includes('P34GEHEIM') && /nicht geklappt/i.test(sichtbar), 'Seite zeigt nur „Das hat nicht geklappt“');
    const nr = (sichtbar.match(/Fehler-Nr\. (\S+)/) || [])[1];
    await new Promise((r) => setTimeout(r, 500));
    const log = fs.readFileSync(LOG, 'utf8').slice(logVorher);
    pruef(!!nr && log.includes(nr) && log.includes('P34GEHEIM'), `Server-Log enthält die Details unter derselben Fehler-Nr. (${nr})`);

    // b) Server-Funktion MIT Fehlerbehandlung (Kurs-Einstellungen) → Meldung mit Fehler-Nr., ohne Details
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    await l.goto(B + '/unterricht/kurs/2');
    // Speichern schreibt die Klassen des Kurses neu (delete + insert in kurs_klasse) → der Trigger schlägt zu. Den Namen
    // ändern statt einen Klassen-Haken: die Lehrerin sieht nur Klassen aus ihrem Umfeld (lib/kurse.ts alleKlassen) –
    // beim einzigen Haken hieße das „mindestens eine Klasse“, ohne dass die Datenbank gefragt wird.
    const name = l.locator('#einstellungen #ke-name');
    if (await name.count()) {
      const texte = [];
      await l.route('**/unterricht/kurs/2*', async (route) => {
        if (route.request().method() !== 'POST') return route.continue();
        const antwort = await route.fetch();
        texte.push(await antwort.text());
        await route.fulfill({ response: antwort });
      });
      await name.fill('P34 Kurs');
      await name.press('Tab'); // Auto-Speichern beim Verlassen des Felds (lib/browser/auto-speichern.ts)
      for (let i = 0; i < 30 && !texte.length; i++) await l.waitForTimeout(200);
      await l.waitForTimeout(500);
      const t = texte.join('\n');
      const nr2 = (t.match(/Fehler-Nr\. ([A-Z0-9]{6})/) || [])[1];
      pruef(!!nr2 && !t.includes('P34GEHEIM'), `Aktion antwortet „… (Fehler-Nr. ${nr2})“ ohne Datenbank-Meldung`);
      const log2 = fs.readFileSync(LOG, 'utf8').slice(logVorher);
      pruef(!!nr2 && new RegExp(`\\[fehler ${nr2}\\][\\s\\S]{0,4000}P34GEHEIM`).test(log2), 'volle Meldung im Server-Log unter dieser Nummer');
      // d) Admin findet beide Nummern ohne Kommandozeile unter Admin → Protokoll
      await l.waitForTimeout(800);
      const zeile = (n) => sql(`select stufe||'|'||text from protokoll where text like 'Fehler-Nr. ${n} %' order by id desc limit 1`);
      const z1 = zeile(nr), z2 = zeile(nr2);
      pruef(z1.startsWith('fehler|') && z1.includes('P34GEHEIM'), `Seitenfehler ${nr} im Protokoll mit Ursache: ${z1.slice(0, 140)}`);
      pruef(z2.startsWith('fehler|') && z2.includes('P34GEHEIM') && !z2.includes('params:'), `Aktionsfehler ${nr2} im Protokoll, ohne SQL-Werte: ${z2.slice(0, 140)}`);
      const ad = await login(b, 'admin', 'testtest1234');
      await ad.goto(`${B}/admin/protokoll?q=${nr2}`);
      pruef((await ad.locator('main').innerText()).includes(`Fehler-Nr. ${nr2}`), 'Suche nach der Fehler-Nr. im Admin-Protokoll findet den Eintrag');
    } else pruef(false, 'Kurs-Einstellungen nicht gefunden');

    // c) gewollte Nutzer-Meldungen bleiben lesbar
    const r = await s.evaluate(async () => (await fetch('/api/material/abc')).status);
    pruef(r === 404, 'ungültige Adresse → 404 ohne Details');
  } finally {
    sql(`drop trigger if exists p34 on wunsch; drop trigger if exists p34 on kurs_klasse; drop function if exists p34_fehler()`);
  }

  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
