// Gemeinsamer Login und Altlasten vom Umzug von Sacré Coeur (Etappe 0c, lib/sacre-coeur.ts):
// - Anmelden mit einem Namen, den es nur bei Sacré Coeur gibt → weiter zur Login-Seite dort, nur der Name vorausgefüllt;
//   das Passwort geht nie zu Sacré Coeur; „gibt es nirgends“ und „falsches Passwort“ sehen gleich aus
// - alte Links (Einladung, Passwort, E-Mail bestätigen, unbekannte Fächer) → mit gleichem Pfad zu Sacré Coeur
// - Cookie von Sacré Coeur und hier nicht angemeldet → gleich zu Sacré Coeur (nur Seiten, nie API)
// - sw.js leert den alten Speicher; eigenes Cookie heißt „prepped.session_token“
// Dafür: ein kleiner Schein-Sacré-Coeur auf Port 4012 und eine zweite App auf 3001 mit SC_DOMAIN/SC_INTERN_URL.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execSync, spawn } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const path = require('path');
const B = 'http://localhost:3000';
const N = 'http://localhost:3001';
const SC = 'http://localhost:4012';
const GEHEIM = 'p69-gemeinsames-geheimnis-nur-fuer-tests-0123456789';
const PASSWORT = 'geheim-p69-passwort';
const REPO = path.join(__dirname, '../..');
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execSync(`psql ${DB} -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

// --- Schein-Sacré-Coeur: beantwortet /api/intern/konto-da wie das echte (mind. 300 ms), merkt sich jede Anfrage
const anfragen = [];
let modus = 'normal';
const SC_NAMEN = ['nur-bei-sc', 'mail@sc.at'];
const sc = http.createServer((req, res) => {
  let body = '';
  req.on('data', (d) => (body += d));
  req.on('end', async () => {
    if (req.url === '/api/intern/konto-da' && req.method === 'POST') {
      anfragen.push({ kopf: req.headers, body });
      if (req.headers['x-prepped-geheimnis'] !== GEHEIM) { res.writeHead(404); return res.end('Nicht gefunden'); }
      if (modus === 'kaputt') { res.writeHead(500); return res.end('kaputt'); }
      await warte(modus === 'langsam' ? 3000 : 300);
      let name = '';
      try { name = String(JSON.parse(body).name).toLowerCase(); } catch {}
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ da: SC_NAMEN.includes(name) }));
    }
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end('<h1>Schein-Sacré-Coeur</h1>' + req.url.replace(/</g, '&lt;'));
  });
});
sc.listen(4012);

// --- zweite App mit eingeschaltetem Nachbarn
const server = spawn('npx', ['next', 'start', '-p', '3001'], {
  cwd: REPO,
  env: { ...process.env, BETTER_AUTH_URL: N, SC_DOMAIN: SC, SC_INTERN_URL: 'http://127.0.0.1:4012', INTERN_GEHEIMNIS: GEHEIM },
  stdio: ['ignore', 'pipe', 'pipe'],
  detached: true,
});
let serverLog = '';
server.stdout.on('data', (d) => (serverLog += d));
server.stderr.on('data', (d) => (serverLog += d));

async function botKopf(basis) {
  const { aufgabe } = await (await fetch(basis + '/api/botschutz')).json();
  const [salz, bits] = aufgabe.split('.');
  for (let n = 0; ; n++) {
    const h = crypto.createHash('sha256').update(`${salz}:${n}`).digest().readBigUInt64BE(0);
    if (h >> BigInt(64 - Number(bits)) === 0n) return { 'x-bot-aufgabe': aufgabe, 'x-bot-loesung': String(n) };
  }
}
async function anmelden(basis, username, password) {
  const bot = await botKopf(basis);
  const t = Date.now();
  const r = await fetch(basis + '/api/auth/sign-in/username', { method: 'POST', headers: { 'content-type': 'application/json', ...bot }, body: JSON.stringify({ username, password }) });
  return { status: r.status, text: await r.text(), ms: Date.now() - t, kekse: r.headers.getSetCookie() };
}
const holen = (url, cookie) => fetch(url, { redirect: 'manual', headers: cookie ? { cookie } : {} });
// HS256-JWT wie Better Auth (Link zum Bestätigen der E-Mail)
function jwt(geheimnis, nutzlast) {
  const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const kopf = b({ alg: 'HS256', typ: 'JWT' }) + '.' + b(nutzlast);
  return kopf + '.' + crypto.createHmac('sha256', geheimnis).update(kopf).digest('base64url');
}

(async () => {
  const b = await chromium.launch();
  try {
    for (let i = 0; i < 90; i++) { if ((await fetch(N + '/login').catch(() => null))?.ok) break; await warte(1000); }
    pruef((await fetch(N + '/login').catch(() => null))?.ok, 'zweite App (mit SC_DOMAIN) läuft auf 3001');

    console.log('1 Login-Seite: dezenter Link zu Sacré Coeur');
    const seite = await (await fetch(N + '/login')).text();
    pruef(seite.includes(`href="${SC}/login"`) && seite.includes('Sacré Coeur? '), 'Link „Sacré Coeur? Hier anmelden“');
    pruef(!(await (await fetch(B + '/login')).text()).includes('Sacré Coeur?'), 'ohne SC_DOMAIN kein Link');

    console.log('2 Name gibt es nur bei Sacré Coeur → dorthin, nur der Name');
    const k = await b.newContext();
    await k.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: N }]);
    const p = await k.newPage();
    const login = async (name, pw = PASSWORT, start = '/login') => {
      await p.goto(N + start); await p.fill('#benutzername', name); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
    };
    await login('nur-bei-sc');
    await p.waitForURL((u) => u.origin === SC, { timeout: 15000 });
    const ziel = new URL(p.url());
    pruef(ziel.pathname === '/login' && ziel.searchParams.get('name') === 'nur-bei-sc' && [...ziel.searchParams.keys()].join() === 'name', `weiter auf ${ziel.href}`);
    const frage = anfragen.at(-1);
    pruef(frage && frage.body === '{"name":"nur-bei-sc"}', `an Sacré Coeur geht nur der Name: ${frage?.body}`);
    pruef(frage && frage.kopf['x-prepped-geheimnis'] === GEHEIM && !!frage.kopf['x-prepped-besucher-ip'], 'mit Geheimnis und IP der Person (für die Bremse dort)');
    await login('Mail@SC.at', PASSWORT, '/login?weiter=%2Fkurse');
    await p.waitForURL((u) => u.origin === SC, { timeout: 15000 });
    const z2 = new URL(p.url());
    pruef(z2.searchParams.get('name') === 'mail@sc.at' && z2.searchParams.get('weiter') === '/kurse', `E-Mail und Ziel danach: ${z2.search}`);

    console.log('3 Gibt es nirgends / falsches Passwort: gleiche Antwort, Sacré Coeur nur gefragt, wenn es hier keins gibt');
    const fehlerText = 'Benutzername/E-Mail oder Passwort stimmt nicht.';
    await login('niemand-p69');
    await p.waitForSelector('.meldung.fehler');
    pruef((await p.textContent('.meldung.fehler')) === fehlerText && new URL(p.url()).origin === N, 'unbekannter Name: „stimmt nicht“, bleibt hier');
    const vorher = anfragen.length;
    await login('schueler.a', 'falsch-p69');
    await p.waitForSelector('.meldung.fehler');
    pruef((await p.textContent('.meldung.fehler')) === fehlerText, 'Konto hier, falsches Passwort: dieselbe Meldung');
    pruef(anfragen.length === vorher, 'Sacré Coeur wurde dafür nicht gefragt (Konto gibt es hier)');
    const nirgends = await anmelden(N, 'niemand-zwei-p69', PASSWORT);
    const falsch = await anmelden(N, 'schueler.a', 'falsch-p69-2');
    pruef(nirgends.status === falsch.status && nirgends.text === falsch.text, `Antwort gleich (${nirgends.status} ${nirgends.text})`);
    pruef(nirgends.ms >= 500 && falsch.ms >= 500, `beide dauern mindestens 500 ms (${nirgends.ms} / ${falsch.ms} ms)`);
    pruef(Math.abs(nirgends.ms - falsch.ms) < 250, 'ähnlich lang');
    const anfragenText = JSON.stringify(anfragen);
    pruef(!anfragenText.includes(PASSWORT) && !anfragenText.includes('falsch-p69') && !anfragenText.includes('password'), 'kein Passwort ist je bei Sacré Coeur angekommen');
    const richtig = await anmelden(N, 'schueler.a', 'schueler.apass1');
    const eigen = richtig.kekse.find((z) => z.startsWith('prepped.session_token='));
    pruef(richtig.status === 200 && !!eigen, 'Konto hier, richtiges Passwort: normal angemeldet, Cookie „prepped.session_token“');
    pruef(!richtig.kekse.some((z) => z.startsWith('better-auth.')), 'kein Cookie mit dem Namen, den Sacré Coeur früher hatte');

    console.log('4 Sacré Coeur kaputt oder zu langsam: ganz normal „stimmt nicht“');
    modus = 'kaputt';
    const kaputt = await anmelden(N, 'nur-bei-sc', PASSWORT);
    pruef(kaputt.status === 401 && !kaputt.text.includes('SACRE_COEUR'), `Fehler 500 dort → normale Antwort (${kaputt.status})`);
    modus = 'langsam';
    const langsam = await anmelden(N, 'nur-bei-sc', PASSWORT);
    pruef(langsam.status === 401 && !langsam.text.includes('SACRE_COEUR') && langsam.ms < 2900, `länger als 2 s → abgebrochen, normale Antwort (${langsam.ms} ms)`);
    modus = 'normal';
    const da = await anmelden(N, 'nur-bei-sc', PASSWORT);
    pruef(da.text.includes('SACRE_COEUR') && !da.text.includes(PASSWORT), 'wieder da → Hinweis SACRE_COEUR (ohne Passwort in der Antwort)');
    const aus = await anmelden(B, 'nur-bei-sc', PASSWORT);
    pruef(aus.status === 401 && !aus.text.includes('SACRE_COEUR'), 'ohne SC_INTERN_URL: keine Frage, normale Antwort');

    console.log('5 Bremse: höchstens 10 Fragen pro IP in 15 Minuten');
    for (let i = 0; anfragen.length < 12 && i < 12; i++) await anmelden(N, 'abtasten-' + i, PASSWORT);
    const gezaehlt = anfragen.filter((a) => a.kopf['x-prepped-geheimnis'] === GEHEIM).length;
    pruef(gezaehlt === 10, `Sacré Coeur bekam genau 10 Fragen (${gezaehlt})`);
    const danach = await anmelden(N, 'nur-bei-sc', PASSWORT);
    pruef(danach.status === 401 && !danach.text.includes('SACRE_COEUR'), 'danach: normale Antwort, keine Frage mehr');

    console.log('6 Alte Links von Sacré Coeur → mit gleichem Pfad dorthin, eigene bleiben hier');
    const ort = (r) => r.headers.get('location') || '';
    let r = await holen(N + '/einladung/UnbekannterToken1234567890?x=1');
    pruef([307, 308].includes(r.status) && ort(r) === SC + '/einladung/UnbekannterToken1234567890?x=1', `unbekannte Einladung → ${ort(r)}`);
    r = await holen(B + '/einladung/UnbekannterToken1234567890');
    pruef(r.status === 200 && (await r.text()).includes('Diesen Einladungslink gibt es nicht'), 'ohne SC_DOMAIN: Meldung wie bisher');
    r = await holen(N + '/passwort-neu?token=sc-token-p69&neu=1');
    pruef(ort(r) === SC + '/passwort-neu?token=sc-token-p69&neu=1', `unbekannter Passwort-Link → ${ort(r)}`);
    const id = crypto.createHash('sha256').update('reset-password:eigener-token-p69').digest('base64url');
    sql(`insert into verification (id, identifier, value, expires_at, created_at, updated_at) select 'p69', '${id}', id, now() + interval '1 hour', now(), now() from "user" where username='schueler.a'`);
    r = await holen(N + '/passwort-neu?token=eigener-token-p69');
    pruef(r.status === 200, `eigener Passwort-Link bleibt hier (${r.status})`);
    sql("delete from verification where id='p69'");
    r = await holen(N + '/email-bestaetigen?token=' + jwt('anderes-geheimnis-von-sacre-coeur', { email: 'x@y.at', exp: Math.floor(Date.now() / 1000) + 3600 }));
    pruef(ort(r).startsWith(SC + '/email-bestaetigen?token=ey'), 'Bestätigungs-Link von Sacré Coeur → dorthin');
    r = await holen(N + '/email-bestaetigen?token=' + jwt(process.env.BETTER_AUTH_SECRET, { email: 'x@y.at', exp: 1000 }));
    pruef(r.status === 200 && (await r.text()).includes('Link ungültig'), 'eigener (abgelaufener) Link bleibt hier: „Link ungültig“');
    r = await holen(N + '/fach-von-sc/thema?a=1');
    pruef(r.status === 307 && ort(r).startsWith('/login?weiter='), 'unbekanntes Fach ohne Anmeldung → zuerst zur Anmeldung');
    r = await holen(N + ort(r));
    pruef(ort(r) === SC + '/fach-von-sc/thema?a=1', `… und von dort zu Sacré Coeur (${ort(r)})`);
    for (const eigenerPfad of ['/mathematik/irgendwas', '/kurse', '/admin/nutzer']) {
      const l = await holen(N + '/login?weiter=' + encodeURIComponent(eigenerPfad));
      pruef(l.status === 200, `${eigenerPfad}: eigene Adresse bzw. bekanntes Fach → Anmeldung hier`);
    }
    r = await holen(N + '/login?weiter=' + encodeURIComponent('//boese.example/x'));
    pruef(r.status === 200, 'fremde Adresse in weiter: keine Weiterleitung');

    console.log('7 altes Cookie von Sacré Coeur und hier nicht angemeldet → gleich dorthin (nur Seiten)');
    r = await holen(N + '/', 'sc.session_token=abc.def');
    pruef(r.status === 200, 'geteiltes Cookie sc.session_token (gilt auch auf prepped.at): Startseite bleibt hier');
    r = await holen(N + '/kurse?tab=2', 'better-auth.session_token=alt.wert');
    pruef(ort(r) === SC + '/kurse?tab=2', 'gleicher Pfad und Query');
    r = await holen(N + '/', 'better-auth.session_token=alt.wert');
    const weg = r.headers.getSetCookie().find((z) => z.startsWith('better-auth.session_token='));
    pruef(ort(r) === SC + '/' && !!weg && /Max-Age=0/.test(weg), 'altes Cookie (von prepped.at vor dem Umschalten) → dorthin, und es wird gelöscht');
    for (const offen of ['/login', '/registrieren', '/passwort-vergessen', '/datenschutz']) {
      pruef((await holen(N + offen, 'better-auth.session_token=alt.wert')).status === 200, `${offen} bleibt erreichbar`);
    }
    r = await holen(N + '/api/konto/daten', 'better-auth.session_token=alt.wert');
    pruef(r.status === 401, `API: keine Weiterleitung, wie immer 401 (${r.status})`);
    r = await fetch(N + '/kurse', { method: 'POST', redirect: 'manual', headers: { cookie: 'better-auth.session_token=alt.wert' } });
    pruef(!ort(r).startsWith(SC), 'nur GET wird weitergeleitet');
    r = await holen(N + '/', 'better-auth.session_token=alt.wert; ' + eigen.split(';')[0]);
    pruef(r.status === 200, 'hier angemeldet: bleibt hier');
    r = await holen(B + '/', 'better-auth.session_token=alt.wert');
    pruef(r.status === 200, 'ohne SC_DOMAIN: bleibt hier');

    console.log('8 sw.js leert den Speicher, den Sacré Coeur unter derselben Adresse hatte');
    const sw = await (await fetch(N + '/sw.js')).text();
    pruef(sw.includes('"prepped-v4"'), 'neuer Speicher-Name');
    const w = await k.newPage();
    await w.goto(N + '/datenschutz');
    const nachher = await w.evaluate(async () => {
      for (const n of ['prepped-v1', 'sacrelernen-alt']) await (await caches.open(n)).put('/fonts/alt.woff2', new Response('alt'));
      await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      for (let i = 0; i < 50; i++) {
        const k = await caches.keys();
        if (!k.includes('prepped-v1') && !k.includes('sacrelernen-alt')) return k;
        await new Promise((r) => setTimeout(r, 100));
      }
      return caches.keys();
    });
    pruef(!nachher.includes('prepped-v1') && !nachher.includes('sacrelernen-alt'), `alter Speicher geleert (übrig: ${JSON.stringify(nachher)})`);

    console.log('9 Liste der eigenen Adressen passt zu app/');
    const quelle = fs.readFileSync(path.join(REPO, 'lib/sacre-coeur.ts'), 'utf8');
    const liste = [...quelle.match(/EIGENE_ADRESSEN = new Set\(\[([\s\S]*?)\]\)/)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]).sort();
    const ordner = fs.readdirSync(path.join(REPO, 'app'), { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('[') && !d.name.startsWith('(') && !d.name.startsWith('_')).map((d) => d.name).sort();
    pruef(JSON.stringify(liste) === JSON.stringify(ordner), `EIGENE_ADRESSEN = Ordner in app/ ${JSON.stringify(ordner.filter((o) => !liste.includes(o)).concat(liste.filter((l) => !ordner.includes(l))))}`);
  } catch (e) {
    console.log('ABBRUCH', e);
    console.log(serverLog.slice(-2000));
    fail++;
  }
  await b.close();
  try { process.kill(-server.pid, 'SIGTERM'); } catch {}
  sc.close();
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
