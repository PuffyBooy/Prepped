// Überwachung: Antwortzeiten werden gemessen und gespeichert (Takt), Verläufe, langsame Seiten, externe Dienste,
// Alarme mit Mail und Entwarnung, Adresse für die Prüfung von außen
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw) { const c = await b.newContext({ viewport: { width: 1300, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); await p.waitForTimeout(300); return p; }
const warte = async (f, ms = 40000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (f()) return true; await new Promise((r) => setTimeout(r, 500)); } return false; };
const MAILS = __dirname + '/mails.log';
const mails = () => { try { return fs.readFileSync(MAILS, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse); } catch { return []; } };

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch`);
  const vorMess = sql(`select coalesce(max(id),0) from messwert`);
  // Messwerte sind je Minute zusammengefasst: Aufrufe derselben Seite in derselben Minute zählen eine Zeile hoch (keine neue)
  const summeStoff = () => Number(sql(`select coalesce(sum(anzahl),0) from messwert where art='anfrage' and name='/unterricht/stoff'`));
  const vorStoff = summeStoff();
  const startMinute = sql(`select date_trunc('minute', now())`);
  const altKonfig = sql(`select wert from einstellung where schluessel='alarm_konfig'`);
  sql(`delete from einstellung where schluessel in ('alarm_zustand', 'alarm_konfig')`);
  const b = await chromium.launch();
  try {
    console.log('1 Messen: eigene Seiten, KI, System');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    for (let i = 0; i < 3; i++) await l.goto(B + '/unterricht/stoff');
    // eine KI-Anfrage (Test-Server auf 127.0.0.1:4010) über den Tutor
    await l.request.post(B + '/api/tutor', { data: { nachrichten: [{ rolle: 'user', text: 'P56 Hallo' }] } }).catch(() => {});
    pruef(await warte(() => summeStoff() > vorStoff, 60000), 'Aufrufe von /unterricht/stoff gezählt (über den Takt)');
    pruef(await warte(() => summeStoff() >= vorStoff + 3, 20000), `mindestens 3 Aufrufe (${summeStoff() - vorStoff})`);
    pruef(sql(`select count(*) from messwert where art='anfrage' and name like '/api/zeitplan%'`) === '0', 'der Takt selbst zählt nicht');
    pruef(await warte(() => Number(sql(`select count(*) from messwert where zeit >= '${startMinute}' and art='system'`)) >= 3, 130000), `Systemwerte: ${sql(`select string_agg(distinct name, ', ') from messwert where art='system'`)}`);
    pruef(sql(`select count(*) from messwert where id > ${vorMess} and art='anfrage' and (name ~ '[0-9]{3,}' or name like '%@%')`) === '0', 'keine Kennungen oder Adressen in den Namen');

    console.log('2 Admin → Überwachung');
    // Verlauf der letzten Stunden (für die Diagramme)
    sql(`insert into messwert (zeit, stufe, art, name, anzahl, fehler, summe_ms, max_ms, p95_ms) select date_trunc('minute', now()) - (i || ' minutes')::interval, 'minute', 'anfrage', '/p56', 10, case when i % 7 = 0 then 1 else 0 end, 1500, 400, 200 + i from generate_series(20, 600, 20) i on conflict (zeit, stufe, art, name) do nothing`);
    sql(`insert into messwert (zeit, stufe, art, name, anzahl, wert) select date_trunc('minute', now()) - (i || ' minutes')::interval, 'minute', 'system', 'ram_frei', 1, 40 + (i % 5) from generate_series(20, 600, 20) i on conflict (zeit, stufe, art, name) do nothing`);
    sql(`insert into messwert (zeit, stufe, art, name, anzahl, summe_ms, max_ms, p95_ms) values (date_trunc('minute', now()) - interval '30 minutes', 'minute', 'extern', 'api.anthropic.com', 4, 12000, 5200, 5000)`);
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(B + '/admin/ueberwachung?z=24h');
    pruef((await a.locator('.admin-tabs').innerText()).includes('Überwachung'), 'Tab „Überwachung“');
    pruef((await a.locator('.verlauf svg .linie').count()) >= 3, `Verläufe gezeichnet (${await a.locator('.verlauf svg .linie').count()})`);
    const ram = a.locator('.verlauf', { hasText: 'Arbeitsspeicher frei' });
    const box = await ram.locator('svg').boundingBox();
    await a.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
    pruef(/%/.test(await ram.locator('.verlauf-tipp').innerText()), `Überfahren zeigt den Wert (${(await ram.locator('.verlauf-tipp').innerText()).replace(/\n/g, ' ')})`);
    pruef((await ram.locator('details table tr').count()) > 5, 'Tabellen-Ansicht vorhanden');
    pruef((await a.locator('#langsam').innerText()).includes('/p56'), 'langsamste Seiten');
    pruef((await a.locator('#extern').innerText()).includes('api.anthropic.com') && (await a.locator('#extern').innerText()).includes('5,0 s'), 'externe Dienste mit 95-%-Zeit');
    pruef((await a.locator('#gesund-adresse').innerText()).endsWith('/api/gesund'), 'Adresse für die Prüfung von außen');
    // Heartbeat (lib/herzschlag.ts): nur https, leer = aus
    await a.fill('#herzschlag-url', 'http://beispiel.invalid/ping');
    await a.click('form:has(#herzschlag-url) button[type=submit]');
    await a.waitForTimeout(800);
    pruef(/https:\/\//.test(await a.locator('form:has(#herzschlag-url) .meldung').innerText().catch(() => '')) || (await a.locator('#herzschlag-url:invalid').count()) === 1, 'Heartbeat: http-Adresse abgelehnt');
    pruef(sql(`select coalesce((select wert from einstellung where schluessel='herzschlag_url'), '')`) === '', 'Heartbeat: nichts gespeichert');
    await a.fill('#herzschlag-url', '');
    await a.click('form:has(#herzschlag-url) button[type=submit]');
    pruef(await a.locator('form:has(#herzschlag-url) .meldung', { hasText: 'Heartbeat ist aus' }).waitFor({ timeout: 10000 }).then(() => true, () => false), 'Heartbeat: leer = aus');
    // Fehler-Sammler (lib/fehler-sammler.ts): Test-Dienst im KI-Mock nimmt Sentry-Envelopes an
    const SENTRY = __dirname + '/mock-sentry.log';
    const sentry = () => { try { return fs.readFileSync(SENTRY, 'utf8'); } catch { return ''; } };
    fs.rmSync(SENTRY, { force: true });
    await a.fill('#sammler-dsn', 'kein dsn');
    await a.click('form:has(#sammler-dsn) button[type=submit]');
    pruef(await a.locator('form:has(#sammler-dsn) .meldung', { hasText: 'kein gültiger DSN' }).waitFor({ timeout: 10000 }).then(() => true, () => false), 'Fehler-Sammler: ungültiger DSN abgelehnt');
    await a.fill('#sammler-dsn', 'http://p56schluessel@127.0.0.1:4010/42');
    await a.click('form:has(#sammler-dsn) button[type=submit]');
    pruef(await a.locator('form:has(#sammler-dsn) .meldung', { hasText: 'Testfehler ist beim Dienst angekommen' }).waitFor({ timeout: 10000 }).then(() => true, () => false), 'Fehler-Sammler: Testfehler angekommen');
    pruef(sentry().includes('Testfehler aus Prepped') && sentry().includes('sentry_key') === false && sentry().includes('"dsn":"http://p56schluessel@127.0.0.1:4010/42"'), 'Fehler-Sammler: Envelope mit Kopf und Ereignis');
    // Browser-Fehler → /api/fehler → Dienst (ohne Eingaben, Pfad ohne Abfrage-Teil)
    await a.goto(B + '/admin/ueberwachung?geheim=1');
    await a.waitForFunction(() => window.__fehlerSammler === true, null, { timeout: 10000 }).catch(() => {});
    await a.evaluate(() => { setTimeout(() => { throw new Error('P56 Browserfehler'); }, 0); });
    pruef(await warte(() => sentry().includes('P56 Browserfehler'), 10000), 'Fehler-Sammler: Browser-Fehler gemeldet');
    pruef(!sentry().includes('geheim=1'), 'Fehler-Sammler: ohne Abfrage-Teil der Adresse');
    await a.fill('#sammler-dsn', '');
    await a.click('form:has(#sammler-dsn) button[type=submit]');
    pruef(await a.locator('form:has(#sammler-dsn) .meldung', { hasText: 'Fehler-Sammler ist aus' }).waitFor({ timeout: 10000 }).then(() => true, () => false), 'Fehler-Sammler: leer = aus');
    await a.goto(B + '/admin/ueberwachung?z=6h');
    pruef((await a.locator('nav[aria-label=Zeitraum] a[aria-current=page]').innerText()).includes('6 Stunden'), 'Zeitraum wählbar');

    console.log('3 Alarm: Festplatte → Mail, dann Entwarnung');
    const vorMails = mails().length;
    await a.fill('#schwelle-platte', '50');
    await a.locator('#alarme').getByRole('button', { name: 'Speichern' }).click();
    pruef(await warte(() => (sql(`select wert from einstellung where schluessel='alarm_konfig'`) || '{}').match(/"platte":\{[^}]*"schwelle":50[,}]/), 15000), 'Schwelle gespeichert');
    sql(`insert into messwert (zeit, stufe, art, name, anzahl, wert) values (date_trunc('minute', now()), 'minute', 'system', 'platte_frei', 1, 40) on conflict (zeit, stufe, art, name) do update set wert = 40`);
    await a.getByRole('button', { name: 'Jetzt prüfen' }).click();
    await a.waitForTimeout(1500);
    pruef((await a.locator('#alarme').innerText()).includes('Alarm') , 'Ergebnis: Alarm');
    pruef(await warte(() => mails().slice(vorMails).some((m) => /Festplatte fast voll/.test(m.msg || '')), 30000), 'Mail an den Admin: Festplatte fast voll');
    await a.reload();
    pruef(/Nur noch \d+ % frei/.test(await a.locator('#alarme-aktiv').innerText()), 'Seite zeigt den aktiven Alarm');
    const n1 = mails().length;
    await a.getByRole('button', { name: 'Jetzt prüfen' }).click();
    await a.waitForTimeout(2500);
    pruef(mails().length === n1, 'kein zweites Mal gemeldet');
    // kleinste erlaubte Schwelle – auch eine fast volle Test-Platte liegt darüber
    await a.fill('#schwelle-platte', '2');
    await a.locator('#alarme').getByRole('button', { name: 'Speichern' }).click();
    await warte(() => (sql(`select wert from einstellung where schluessel='alarm_konfig'`) || '{}').match(/"platte":\{[^}]*"schwelle":2[,}]/), 15000);
    await a.getByRole('button', { name: 'Jetzt prüfen' }).click();
    pruef(await warte(() => mails().slice(n1).some((m) => /Entwarnung/.test(m.msg || '')), 30000), 'Entwarnung per Mail');
    await a.reload();
    pruef((await a.locator('#alarme-aktiv').count()) === 0, 'kein aktiver Alarm mehr');
    a.__fehler = a.__fehler.filter((x) => !x.includes('P56 Browserfehler')); // absichtlich ausgelöst (Fehler-Sammler)
    pruef(l.__fehler.length + a.__fehler.length === 0, 'keine Fehler im Browser' + (a.__fehler.length ? ': ' + a.__fehler.join(' | ') : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    sql(`delete from messwert where name in ('/p56', 'api.anthropic.com') or (art='system' and name = 'platte_frei' and zeit > now() - interval '15 minutes' and wert = 40)`);
    sql(`delete from einstellung where schluessel = 'alarm_zustand'`);
    if (altKonfig) sql(`update einstellung set wert='${altKonfig.replace(/'/g, "''")}' where schluessel='alarm_konfig'`); else sql(`delete from einstellung where schluessel='alarm_konfig'`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
