// Gemeinsamer Login, Sacré-Coeur-Seite (Etappe 0c, docs/plan-mega.md 5.4/5.5):
// - /api/intern/konto-da: nur mit Geheimnis und nur von innen (sonst 404), Antwort nur { da }, ja/nein gleich schnell,
//   Bremse pro IP und gesamt, Protokoll ohne Namen
// - /login?name=… füllt den Benutzernamen vor (nur als Feldwert)
// - COOKIE_DOMAIN: Login-Cookie „sc.…“ für die ganze Basis-Domain, altes Cookie wird einmal übernommen
// - trustedOrigins: sacrecoeur.<basis> darf sich anmelden, fremde Seiten nicht
// Startet dafür eine zweite App auf Port 3001 mit COOKIE_DOMAIN=prepped.test.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execSync, spawn } = require('child_process');
const crypto = require('crypto');
const path = require('path');
const B = 'http://localhost:3000';
const C = 'http://localhost:3001';
const BASIS = 'prepped.test';
const GEHEIM = 'p68-gemeinsames-geheimnis-nur-fuer-tests-0123456789';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execSync(`psql ${DB} -At -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

// zweite App mit gemeinsamem Login
const server = spawn('npx', ['next', 'start', '-p', '3001'], {
  cwd: path.join(__dirname, '../..'),
  env: { ...process.env, BETTER_AUTH_URL: `http://sc.${BASIS}:3001`, COOKIE_DOMAIN: BASIS, INTERN_GEHEIMNIS: GEHEIM },
  stdio: ['ignore', 'pipe', 'pipe'],
  detached: true,
});
let serverLog = '';
server.stdout.on('data', (d) => (serverLog += d));
server.stderr.on('data', (d) => (serverLog += d));
const beenden = () => { try { process.kill(-server.pid, 'SIGTERM'); } catch {} };

const frag = (basis, body, kopf = {}) =>
  fetch(basis + '/api/intern/konto-da', { method: 'POST', headers: { 'content-type': 'application/json', ...kopf }, body: typeof body === 'string' ? body : JSON.stringify(body), redirect: 'manual' });
const mitGeheimnis = (ip, extra = {}) => ({ 'x-prepped-geheimnis': GEHEIM, 'x-prepped-besucher-ip': ip, ...extra });

// Bot-Schutz lösen wie der Browser (lib/botschutz.ts)
async function botKopf(basis) {
  const { aufgabe } = await (await fetch(basis + '/api/botschutz')).json();
  const [salz, bits] = aufgabe.split('.');
  for (let n = 0; ; n++) {
    const h = crypto.createHash('sha256').update(`${salz}:${n}`).digest().readBigUInt64BE(0);
    if (h >> BigInt(64 - Number(bits)) === 0n) return { 'x-bot-aufgabe': aufgabe, 'x-bot-loesung': String(n) };
  }
}
const setCookies = (r) => r.headers.getSetCookie();

(async () => {
  try {
    for (let i = 0; i < 90; i++) { if ((await fetch(C + '/login').catch(() => null))?.ok) break; await warte(1000); }
    pruef((await fetch(C + '/login').catch(() => null))?.ok, 'zweite App (COOKIE_DOMAIN) läuft auf 3001');

    console.log('1 Konto-Abfrage: ohne/mit falschem Geheimnis, von außen, andere Methode → 404');
    pruef((await frag(C, { name: 'schueler.a' })).status === 404, 'ohne Geheimnis → 404');
    pruef((await frag(C, { name: 'schueler.a' }, { 'x-prepped-geheimnis': GEHEIM.slice(0, -1) + 'x' })).status === 404, 'falsches Geheimnis → 404');
    pruef((await frag(C, { name: 'schueler.a' }, { 'x-prepped-geheimnis': GEHEIM + 'x' })).status === 404, 'Geheimnis mit Zusatz → 404');
    pruef((await frag(C, { name: 'schueler.a' }, mitGeheimnis('203.0.113.1', { 'x-forwarded-for': '8.8.8.8' }))).status === 404, 'richtiges Geheimnis, aber von außen (X-Forwarded-For öffentlich) → 404');
    pruef((await frag(C, { name: 'schueler.a' }, mitGeheimnis('203.0.113.1', { 'x-real-ip': '203.0.113.7' }))).status === 404, 'X-Real-IP öffentlich → 404');
    pruef((await fetch(C + '/api/intern/konto-da', { headers: mitGeheimnis('203.0.113.1') })).status === 404, 'GET → 404');
    pruef((await frag(B, { name: 'schueler.a' }, mitGeheimnis('203.0.113.1'))).status === 404, 'App ohne INTERN_GEHEIMNIS: immer 404 (Funktion aus)');
    const r404 = await frag(C, { name: 'schueler.a' });
    pruef(!setCookies(r404).length && (await r404.text()) === 'Nicht gefunden', '404 wie jede unbekannte Adresse, kein Cookie');

    console.log('2 ja/nein – Benutzername oder E-Mail, Groß/Klein egal');
    const antwort = async (name, ip = '203.0.113.2') => { const r = await frag(C, { name }, mitGeheimnis(ip)); return { status: r.status, text: await r.text() }; };
    const ja = await antwort('schueler.a');
    pruef(ja.status === 200 && ja.text === '{"da":true}', `schueler.a → ${ja.text} (nur „da“)`);
    pruef((await antwort('SCHUELER.A')).text === '{"da":true}', 'SCHUELER.A → ja');
    pruef((await antwort('  Lehrerin@Schule.at ')).text === '{"da":true}', 'E-Mail (mit Leerzeichen, groß) → ja');
    pruef((await antwort('gibt-es-nicht-p68')).text === '{"da":false}', 'unbekannter Name → nein');
    pruef((await antwort('demo-070e3b9a-anna')).text === '{"da":false}', 'Demo-Konto zählt nicht → nein');
    pruef((await antwort('')).text === '{"da":false}' && (await antwort('x'.repeat(300))).text === '{"da":false}', 'leer / zu lang → nein');
    const kaputt = await frag(C, 'kein json', mitGeheimnis('203.0.113.2'));
    pruef(kaputt.status === 200 && (await kaputt.text()) === '{"da":false}', 'kaputter Body → nein');
    const obj = await frag(C, { name: { $ne: '' } }, mitGeheimnis('203.0.113.2'));
    pruef((await obj.text()) === '{"da":false}', 'Name als Objekt → nein');

    console.log('3 gleiche Antwortzeit für ja und nein');
    const dauer = async (name, ip) => { const t = Date.now(); await (await frag(C, { name }, mitGeheimnis(ip))).text(); return Date.now() - t; };
    const zj = [], zn = [];
    for (let i = 0; i < 4; i++) { zj.push(await dauer('schueler.a', '203.0.113.3')); zn.push(await dauer('niemand-' + i, '203.0.113.3')); }
    const mittel = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    pruef(Math.min(...zj, ...zn) >= 290, `jede Antwort dauert mindestens 300 ms (kürzeste ${Math.min(...zj, ...zn)} ms)`);
    pruef(Math.abs(mittel(zj) - mittel(zn)) < 60, `ja ${Math.round(mittel(zj))} ms, nein ${Math.round(mittel(zn))} ms – kein messbarer Unterschied`);

    console.log('4 Protokoll ohne Namen');
    const prot = sql("select text from protokoll where text like 'Konto-Abfrage%' order by id desc limit 30");
    pruef(prot.includes('Konto-Abfrage vom neuen Prepped (Name #') && /: ja$/m.test(prot) && /: nein$/m.test(prot), 'Einträge mit Kennwert und ja/nein');
    pruef(!/schueler|lehrerin|niemand|schule\.at/i.test(prot), 'kein Name, keine E-Mail im Protokoll');

    console.log('5 Bremse: pro IP 20 in 15 Minuten, gesamt 300');
    const ip = '198.51.100.20';
    const codes = [];
    for (let i = 0; i < 20; i++) codes.push((await frag(C, { name: 'x' + i }, mitGeheimnis(ip))).status);
    pruef(codes.every((c) => c === 200), '20 Anfragen von einer IP gehen durch');
    const zuviel = await frag(C, { name: 'schueler.a' }, mitGeheimnis(ip));
    pruef(zuviel.status === 429, `21. → 429 (${zuviel.status})`);
    pruef((await frag(C, { name: 'schueler.a' }, mitGeheimnis('198.51.100.21'))).status === 200, 'andere IP geht weiter');
    pruef(sql("select count(*) from protokoll where text like 'Konto-Abfrage%zu viele%'") !== '0', 'Bremse steht im Protokoll');
    // gesamt: bis hierher gut 40 Anfragen – der Rest parallel von vielen IPs
    const viele = await Promise.all(Array.from({ length: 280 }, (_, i) => frag(C, { name: 'y' }, mitGeheimnis(`192.0.2.${i % 250}`)).then((r) => r.status)));
    pruef(viele.includes(429), `gesamt mehr als 300 → 429 (${viele.filter((c) => c === 429).length} abgelehnt)`);
    pruef((await frag(C, { name: 'schueler.a' }, mitGeheimnis('198.51.100.99'))).status === 429, 'danach auch neue IPs gebremst');

    console.log('6 /login?name= füllt den Benutzernamen vor');
    const b = await chromium.launch();
    const p = await (await b.newContext()).newPage();
    await p.goto(B + '/login?name=Schueler.A');
    pruef((await p.inputValue('#benutzername')) === 'Schueler.A', 'Feld vorausgefüllt');
    pruef((await p.inputValue('#passwort')) === '', 'Passwort bleibt leer');
    pruef(await p.locator('#passwort').evaluate((e) => e === document.activeElement), 'Fokus gleich im Passwort-Feld');
    pruef((await p.textContent('form')).includes('Dein Konto ist hier bei Sacré Coeur'), 'Hinweis zum Konto');
    const boese = '"><script>window.p68=1</script><img src=x onerror="window.p68=2">';
    await p.goto(B + '/login?name=' + encodeURIComponent(boese));
    pruef((await p.inputValue('#benutzername')) === boese, 'Sonderzeichen nur als Text im Feld');
    pruef((await p.evaluate(() => window.p68)) === undefined && (await p.locator('img[src=x]').count()) === 0, 'kein Skript, kein eingeschleustes Element');
    await p.goto(B + '/login?name=' + 'a'.repeat(500) + '&name=zweiter');
    pruef((await p.inputValue('#benutzername')).length === 200, 'höchstens 200 Zeichen, nur der erste Wert');
    await p.goto(B + '/login?name=%00%1Fab%0Acd');
    pruef((await p.inputValue('#benutzername')) === 'abcd', 'Steuerzeichen entfernt');

    console.log('7 Login-Cookie mit COOKIE_DOMAIN: „sc.session_token“ für die ganze Basis-Domain');
    // Über die Schnittstelle (der Browser käme hier nicht weiter: ohne HTTPS leitet die App jede Adresse außer localhost
    // auf https um). Dass der Browser ein Cookie mit Domain=<basis> auch an sacrecoeur.<basis> schickt, ist Standard.
    const login = await fetch(C + '/api/auth/sign-in/username', {
      method: 'POST', headers: { 'content-type': 'application/json', ...(await botKopf(C)) }, body: JSON.stringify({ username: 'schueler.a', password: 'schueler.apass1' }),
    });
    const kekse = setCookies(login);
    const sc = kekse.find((z) => z.startsWith('sc.session_token='));
    pruef(login.ok && !!sc, `Anmelden setzt sc.session_token (${login.status})`);
    pruef(new RegExp(`Domain=${BASIS.replace('.', '\\.')}`, 'i').test(sc || '') && /HttpOnly/i.test(sc || '') && /SameSite=Lax/i.test(sc || '') && /Path=\//.test(sc || ''), `mit Domain=${BASIS}, HttpOnly, SameSite=Lax, Path=/`);
    pruef(!kekse.some((z) => z.startsWith('better-auth.')), 'kein Cookie mit altem Namen');
    const mitSc = await fetch(C + '/konto', { headers: { cookie: sc.split(';')[0] }, redirect: 'manual' });
    pruef(mitSc.status === 200, `damit angemeldet (${mitSc.status})`);

    console.log('8 Übergang: altes Cookie wird einmal übernommen, niemand fliegt raus');
    // altes Cookie von der App ohne COOKIE_DOMAIN (Port 3000, gleiche Datenbank und gleiches Geheimnis)
    const anmelden = await fetch(B + '/api/auth/sign-in/username', {
      method: 'POST', headers: { 'content-type': 'application/json', ...(await botKopf(B)) }, body: JSON.stringify({ username: 'schueler.c', password: 'schueler.cpass1' }),
    });
    const alt = setCookies(anmelden).map((z) => z.split(';')[0]).find((z) => z.startsWith('better-auth.session_token='));
    pruef(anmelden.ok && !!alt, 'altes Cookie better-auth.session_token von der bisherigen Fassung');
    const seite = await fetch(C + '/konto', { headers: { cookie: alt }, redirect: 'manual' });
    const neu = setCookies(seite);
    const neuSc = neu.find((z) => z.startsWith('sc.session_token='));
    pruef(seite.status === 200, `Seite mit altem Cookie: angemeldet (${seite.status})`);
    pruef(!!neuSc && new RegExp(`Domain=${BASIS.replace('.', '\\.')}`, 'i').test(neuSc) && /HttpOnly/i.test(neuSc) && /Max-Age=1209600/.test(neuSc), 'Antwort setzt sc.session_token mit Domain, HttpOnly, 14 Tage');
    pruef(neu.some((z) => /^better-auth\.session_token=;/.test(z) && /Max-Age=0/.test(z)), 'und löscht das alte');
    const nurNeu = neuSc.split(';')[0];
    const sitzung = await fetch(C + '/konto', { headers: { cookie: nurNeu }, redirect: 'manual' });
    pruef(sitzung.status === 200 && (await sitzung.text()).includes('schueler.c'), 'neues Cookie allein gilt (gleiche Sitzung)');
    const api = await fetch(C + '/api/konto/daten', { headers: { cookie: alt } });
    pruef(api.status === 200 && (await api.text()).includes('schueler.c'), `auch API-Aufrufe mit altem Cookie gelten noch (${api.status})`);
    const ohne = await fetch(C + '/konto', { redirect: 'manual' });
    pruef(ohne.status === 307 && (ohne.headers.get('location') || '').includes('/login'), 'ohne Cookie weiter zur Anmeldung');
    const falsch = await fetch(C + '/konto', { headers: { cookie: 'better-auth.session_token=erfunden.wert' }, redirect: 'manual' });
    pruef(falsch.status !== 200 || !(await falsch.text()).includes('schueler.c'), 'erfundenes altes Cookie meldet niemanden an');
    const bisher = await fetch(B + '/konto', { headers: { cookie: alt }, redirect: 'manual' });
    pruef(bisher.status === 200 && !setCookies(bisher).some((z) => z.startsWith('sc.')), 'ohne COOKIE_DOMAIN bleibt alles wie bisher');

    console.log('9 Erlaubte Herkunft (trustedOrigins) aus der Basis-Domain');
    // Better Auth prüft die Herkunft, sobald Cookies mitkommen (Schutz gegen fremde Formulare)
    const herkunft = async (origin) => (await fetch(C + '/api/auth/sign-in/username', {
      method: 'POST', headers: { 'content-type': 'application/json', origin, cookie: 'prepped_cookies=1', ...(await botKopf(C)) }, body: JSON.stringify({ username: 'schueler.a', password: 'falsch-p68' }),
    })).status;
    const vonSc = await herkunft(`https://sacrecoeur.${BASIS}`);
    const vonTest = await herkunft(`https://test-sc.${BASIS}`);
    const vonFremd = await herkunft('https://boese.example');
    pruef(vonSc === 401 && vonTest === 401, `sacrecoeur.${BASIS} und test-sc.${BASIS} dürfen (falsches Passwort → ${vonSc}/${vonTest})`);
    pruef(vonFremd === 403, `fremde Herkunft abgelehnt (${vonFremd})`);
    await b.close();
  } catch (e) {
    console.log('ABBRUCH', e);
    console.log(serverLog.slice(-2000));
    fail++;
  }
  beenden();
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
