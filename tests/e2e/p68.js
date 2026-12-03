// Tutor mit Werkzeugen: Abgabe-Karte (abgaben_stand), Abhaken erst nach „Ja“, Zeichnung, Spracheingabe nur mit Einwilligung
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function login(b, n, pw) {
  const c = await b.newContext({ viewport: { width: 1200, height: 900 } });
  await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await c.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e)));
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/');
  return p;
}
async function fragen(p, text) {
  await p.fill('.tutor-eingabe textarea', text);
  await p.locator('.tutor-eingabe').getByRole('button', { name: 'Senden' }).click();
  // fertig, wenn das Eingabefeld wieder frei ist
  await p.waitForFunction(() => { const t = document.querySelector('.tutor-eingabe textarea'); return t && !t.disabled && !t.value; }, null, { timeout: 20000 });
  await p.waitForTimeout(300);
}

(async () => {
  const A = sql(`select id from "user" where username='schueler.a'`);
  // eigenes Blatt im Mathe-Kurs von schueler.a (Kurs 2), Frist morgen – am Ende wieder weg
  const BLATT = Number(sql(`insert into aufgabenblatt (titel, eingabe, beispiele, frist, kurs_id, schwelle) values ('HÜ P67 · Geraden', '7.31, 7.32', '[{"id":"7.31","teile":[]},{"id":"7.32","teile":[]}]', now() + interval '1 day', 2, 50) returning id`).split('\n')[0]);
  const einwilligen = () => sql(`insert into ki_einwilligung (user_id, version) values ('${A}', '2026-12-03') on conflict (user_id) do update set version=excluded.version`);
  sql(`delete from rate_limit; delete from tutor_frage where user_id='${A}'`);
  einwilligen();
  const b = await chromium.launch();
  try {
    const p = await login(b, 'schueler.a', 'schueler.apass1');
    await p.goto(B + '/tutor?neu=1');
    await p.locator('.tutor-eingabe textarea').waitFor();

    console.log('1 Abgaben-Stand als Karte');
    await fragen(p, 'AGENTABGABE Wie viele Beispiele muss ich noch machen?');
    const karte = p.locator('.tutor-karte', { hasText: 'HÜ P67' });
    await karte.waitFor({ timeout: 15000 });
    pruef((await p.locator('.tutor-tat.fertig', { hasText: 'Hat deine Abgaben nachgeschaut' }).count()) === 1, '✓-Zeile „Hat deine Abgaben nachgeschaut“');
    const kt = await karte.innerText();
    pruef(/0\s*von 2 erledigt/.test(kt) && /nötig:\s*1/.test(kt), `Karte mit Stand 0 von 2, nötig 1 (${kt.replace(/\n/g, ' | ').slice(0, 120)})`);
    pruef((await karte.locator('.tk-raster li').count()) === 2 && (await karte.locator('.tk-raster li.an').count()) === 0, 'zwei offene Beispiele als Chips');
    pruef((await karte.locator(`a[href="/abgaben/${BLATT}"]`).count()) === 1, 'Link „Zum Blatt“');

    console.log('2 Abhaken erst nach „Ja“');
    await fragen(p, 'AGENTABHAKEN Hab 7.31 gerechnet, hak das bitte ab');
    const frage = p.locator('.tutor-karte', { hasText: '7.31 als erledigt abhaken?' });
    await frage.waitFor({ timeout: 15000 });
    const abgehakt = () => sql(`select count(*) from abgabe where blatt_id=${BLATT} and user_id='${A}' and beispiel='7.31'`);
    pruef(abgehakt() === '0', 'Karte da, aber noch NICHT abgehakt');
    const chat = sql(`select max(id) from tutor_chat where user_id='${A}'`);
    pruef(sql(`select count(*) from tutor_nachricht where chat_id=${chat} and teile::text like '%"status": "offen"%'`) === '1', 'Karte „offen“ im Gespräch gespeichert');
    await frage.getByRole('button', { name: /Ja, abhaken/ }).click();
    await p.locator('.tutor-karte', { hasText: '7.31 ist abgehakt' }).waitFor({ timeout: 10000 });
    pruef(abgehakt() === '1', 'nach „Ja“ abgehakt');
    pruef(sql(`select count(*) from tutor_nachricht where chat_id=${chat} and teile::text like '%"status": "erledigt"%'`) === '1', 'Karte im Gespräch auf „erledigt“');

    console.log('3 Zeichnung');
    await fragen(p, 'AGENTGEO Wie lang ist c im rechtwinkligen Dreieck?');
    const z = p.locator('.tk-zeichnung');
    await z.waitFor({ timeout: 15000 });
    const svg = await z.locator('svg').innerHTML();
    pruef((await z.locator('svg').count()) >= 1 && svg.includes('c = ?') && svg.includes('a = 4 cm'), 'Skizze als SVG mit Beschriftungen');
    pruef((await p.locator('.tutor-tat.fertig', { hasText: 'Hat eine Skizze gezeichnet' }).count()) === 1, '✓-Zeile „Hat eine Skizze gezeichnet“');
    pruef((await z.locator('script, foreignObject').count()) === 0, 'kein Skript in der Zeichnung');
    await p.reload();
    await p.locator('.tk-zeichnung svg').waitFor({ timeout: 10000 });
    pruef((await p.locator('.tutor-karte', { hasText: '7.31 ist abgehakt' }).count()) === 1 && (await p.locator('.tutor-karte', { hasText: 'HÜ P67' }).count()) >= 1, 'nach Neuladen: Karten und Zeichnung noch da');

    console.log('4 Spracheingabe nur mit Einwilligung');
    const senden = () => p.evaluate(async () => {
      const f = new FormData();
      f.set('ton', new Blob([new Uint8Array(500)], { type: 'audio/webm' }), 'x.webm');
      const r = await fetch('/api/tutor/sprache', { method: 'POST', body: f });
      return { status: r.status, j: await r.json().catch(() => ({})) };
    });
    sql(`delete from rate_limit`);
    const mit = await senden();
    pruef(mit.status === 400 && /zu kurz/.test(mit.j.fehler || ''), `mit Einwilligung kommt die Anfrage durch (zu kurze Aufnahme: ${mit.status})`);
    sql(`delete from ki_einwilligung where user_id='${A}'; delete from rate_limit`);
    const ohne = await senden();
    pruef(ohne.status === 403 && ohne.j.einwilligung === false, `ohne Einwilligung abgewiesen (${ohne.status})`);
    pruef(sql(`select count(*) from ki_nutzung where user_id='${A}' and zweck='tutor_sprache' and erstellt_am > now() - interval '1 minute'`) === '0', 'nichts an ElevenLabs geschickt (keine Kosten)');
    pruef(p.__fehler.length === 0, `keine Fehler im Browser ${p.__fehler.join(' ')}`);
  } catch (e) {
    console.error('ABBRUCH', e);
    fail++;
  } finally {
    await b.close();
    einwilligen();
    sql(`delete from abgabe where blatt_id=${BLATT}; delete from aufgabenblatt where id=${BLATT}`);
    console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
    process.exit(fail ? 1 : 0);
  }
})();
