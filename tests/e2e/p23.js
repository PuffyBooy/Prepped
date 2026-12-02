// Server-seitige Rechte: Anfragen als falsche Person direkt an Seiten und API-Routen (ohne die Oberfläche)
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execSync(`psql ${DB} -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
async function login(b, n, pw) { const c = await b.newContext(); if (!n) return c; const p = await c.newPage(); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); await p.close(); return c; }
const ADMIN_SEITEN = ['', 'faecher', 'faecher/mathematik', 'klassen', 'klassen/15', 'kurse', 'kurse/2', 'nutzer', 'einladungen', 'pruefungen', 'postfach', 'anfragen', 'vorschlaege', 'mitschriften', 'wuensche', 'hochladen', 'stoff', 'email', 'ki', 'system', 'rechtliches', 'nutzung', 'protokoll'];

(async () => {
  sql('delete from rate_limit');
  const b = await chromium.launch();
  const anonym = await login(b), schueler = await login(b, 'schueler.a', 'schueler.apass1'), lehrerB = await login(b, 'lehrer.b', 'lehrer.bpass1'), lehrerin = await login(b, 'lehrerin', 'lehrerin1234');
  const baum = encodeURIComponent(JSON.stringify(["", { children: ["admin", { children: ["__PAGE__", {}] }, null, null] }, null, null, true]));

  console.log('1 Admin-Seiten: kein Inhalt für Nicht-Admins (auch mit präparierter Next-Anfrage)');
  for (const [wer, ctx] of [['ohne Login', anonym], ['Schülerin', schueler], ['Lehrer', lehrerB]]) {
    let alleZu = true;
    for (const s of ADMIN_SEITEN) {
      for (const headers of [{}, { RSC: '1', 'Next-Router-State-Tree': baum }]) {
        const r = await ctx.request.get(B + '/admin/' + s, { headers, maxRedirects: 0 });
        const t = r.status() === 200 ? await r.text() : '';
        if (r.status() === 200 && /admin-rahmen|Protokoll|SMTP|Einstellungen/.test(t) && !/NEXT_REDIRECT/.test(t)) { alleZu = false; console.log('    offen:', wer, s, JSON.stringify(headers).slice(0, 20)); }
      }
    }
    pruef(alleZu, `${wer}: alle ${ADMIN_SEITEN.length} Admin-Seiten zu (normal und präpariert)`);
  }

  console.log('2 API-Routen');
  const st = async (ctx, url, opt = {}) => (await ctx.request.fetch(B + url, { maxRedirects: 0, ...opt })).status();
  pruef(await st(schueler, '/api/admin/backup?name=x.dump') === 403, 'Backup-Download: Schülerin 403');
  pruef(await st(lehrerB, '/api/admin/backup?name=x.dump') === 403, 'Backup-Download: Lehrer 403');
  pruef(await st(anonym, '/api/tutor', { method: 'POST', data: {} }) === 401, 'Tutor ohne Login 401');
  pruef(await st(anonym, '/api/konto/daten') === 401, 'Datenexport ohne Login 401');
  const blatt = sql('select id from aufgabenblatt where kurs_id=2 order by id limit 1');
  pruef(await st(lehrerB, `/api/unterricht/blatt/${blatt}/csv`) === 404, 'Abgaben-CSV eines fremden Kurses: 404');
  pruef(await st(schueler, `/api/unterricht/blatt/${blatt}/csv`) === 404, 'Abgaben-CSV als Schülerin: 404');
  pruef(await st(lehrerin, `/api/unterricht/blatt/${blatt}/csv`) === 200, '… die Lehrerin des Kurses bekommt sie');
  const datei = sql("select id from abgabe_datei order by id limit 1");
  if (datei) {
    pruef(await st(lehrerB, `/api/abgaben/datei/${datei}`) === 404, 'Abgabe-Datei: fremder Lehrer 404');
    const besitzer = sql(`select u.username from abgabe_datei d join \"user\" u on u.id=d.user_id where d.id=${datei}`);
    const andere = besitzer === 'schueler.c' ? schueler : await login(b, 'schueler.c', 'schueler.cpass1');
    pruef(await st(andere, `/api/abgaben/datei/${datei}`) === 404, 'Abgabe-Datei: andere Schülerin 404');
  }
  const mitschr = sql('select id from mitschrift order by id limit 1');
  if (mitschr) pruef(await st(schueler, `/api/mitschriften/${mitschr}`) === 403, 'Mitschrift-Datei als Schülerin: 403');
  pruef(await st(schueler, '/api/material/hochladen', { method: 'PUT', data: 'x' }) === 403, 'Material hochladen als Schülerin: 403');
  pruef(await st(anonym, '/api/material/hochladen', { method: 'PUT', data: 'x' }) === 401, 'Material hochladen ohne Login: 401');
  pruef(await st(schueler, '/api/termine/auslesen', { method: 'POST', data: {} }) === 403, 'Termine auslesen als Schülerin: 403');
  pruef(await st(anonym, '/api/zeitplan') === 403, 'Zeitplan ohne Schlüssel: 403');
  pruef(await st(anonym, '/api/zeitplan', { headers: { 'x-zeitplan': 'a'.repeat(64) } }) === 403, 'Zeitplan mit falschem Schlüssel: 403');

  console.log('3 Seiten mit fremden IDs');
  pruef(await st(lehrerB, '/unterricht/kurs/2') === 404, 'fremder Kurs: 404');
  pruef(await st(lehrerB, `/unterricht/blatt/${blatt}`) === 404, 'fremdes Aufgabenblatt: 404');
  pruef([307, 308].includes(await st(schueler, '/unterricht/kurs/2')), 'Kursseite als Schülerin: Weiterleitung');
  const fremderChat = sql("select c.id from tutor_chat c join \"user\" u on u.id=c.user_id where u.username<>'schueler.a' order by c.id limit 1");
  if (fremderChat) pruef(await st(schueler, `/chats/${fremderChat}`) === 404, 'fremder Tutor-Chat: 404');
  const blattC = sql("select b.id from aufgabenblatt b where b.kurs_id is not null and b.kurs_id not in (select kk.kurs_id from kurs_klasse kk join klassen_mitglied m on m.klasse_id=kk.klasse_id join \"user\" u on u.id=m.user_id where u.username='schueler.a') order by b.id limit 1");
  if (blattC) pruef(await st(schueler, `/abgaben/${blattC}`) === 404, 'Aufgabenblatt eines anderen Kurses: 404');

  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
