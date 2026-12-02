// Freiwillige Bonus-Beispiele (Plus / Doppel-Plus): Formular, Schüler-Abhaken, goldene Tabelle, CSV, Kursübersicht, Ändern
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
async function neu(b) { const c = await b.newContext({ viewport: { width: 1200, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); return p; }
async function login(b, n, pw) { const p = await neu(b); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); await p.waitForTimeout(400); return p; }
const KURS = 2;

(async () => {
  sql(`delete from rate_limit; delete from login_fehlversuch; delete from aufgabenblatt where titel like 'P44%'`);
  const b = await chromium.launch();
  const fehler = [];
  let blattId = null;
  try {
    console.log('1 Lehrerin legt ein Blatt mit Bonus an');
    const l = await login(b, 'lehrerin', 'lehrerin1234');
    await l.goto(`${B}/unterricht/kurs/${KURS}`);
    await l.locator('summary', { hasText: 'Neues Aufgabenblatt' }).click();
    await l.fill('#titel', 'P44 Bonus-Blatt');
    await l.fill('#eingabe', '5.1 5.2 5.3');
    await l.getByRole('button', { name: '+ Bonus-Beispiele (z. B. für ein Plus)' }).click();
    pruef((await l.locator('input[name=bonusBelohnung]').inputValue()) === 'Plus', 'erste Stufe heißt „Plus“');
    await l.locator('input[name=bonusEingabe]').fill('5.3 5.4');
    await l.waitForTimeout(200);
    const formTxt = await l.locator('form', { has: l.locator('#eingabe') }).innerText();
    pruef(formTxt.includes('5.3 kommt doppelt vor'), 'Pflicht-Beispiel im Bonus: Fehlermeldung');
    pruef(await l.getByRole('button', { name: 'Blatt anlegen' }).isDisabled(), '… und „Blatt anlegen“ gesperrt');
    await l.locator('input[name=bonusEingabe]').fill('5.4 5.5');
    await l.getByRole('button', { name: '+ Weitere Bonus-Stufe' }).click();
    pruef((await l.locator('input[name=bonusBelohnung]').nth(1).inputValue()) === 'Doppel-Plus', 'zweite Stufe heißt „Doppel-Plus“');
    await l.locator('input[name=bonusEingabe]').nth(1).fill('5.6');
    pruef((await l.locator('.abzeichen.gold').count()) >= 5, 'Vorschau der Bonus-Beispiele in Gold');
    await l.getByRole('button', { name: 'Blatt anlegen' }).click();
    await l.waitForURL(/\/unterricht\/blatt\/\d+/);
    blattId = Number(/blatt\/(\d+)/.exec(l.url())[1]);
    const bonus = JSON.parse(sql(`select bonus from aufgabenblatt where id=${blattId}`));
    pruef(bonus.length === 2 && bonus[0].belohnung === 'Plus' && bonus[0].beispiele.map((x) => x.id).join() === '5.4,5.5' && bonus[1].belohnung === 'Doppel-Plus', 'gespeichert: Plus (5.4, 5.5), Doppel-Plus (5.6)');
    pruef((await l.locator('th.bonus-kopf').count()) === 4, 'Tabelle: drei goldene Bonus-Spalten + Spalte „Bonus“');
    pruef((await l.locator('main header').innerText()).includes('Freiwillig für Plus: 5.4, 5.5'), 'Kopf nennt die Bonus-Beispiele');

    console.log('2 Schülerin hakt ab');
    const s = await login(b, 'schueler.a', 'schueler.apass1');
    await s.goto(`${B}/abgaben/${blattId}`);
    pruef((await s.locator('.bonus-stufe').count()) === 2, 'zwei goldene Bonus-Bereiche');
    pruef((await s.locator('.bonus-stufe').first().innerText()).includes('Freiwillig · Plus'), 'Überschrift „Freiwillig · Plus“');
    await s.locator('.bonus-stufe').first().locator('.beispiel-haken', { hasText: '5.4' }).click();
    await s.waitForTimeout(500);
    pruef((await s.locator('.bonus-stufe').first().innerText()).includes('1/2'), 'Zähler 1/2');
    await s.locator('.bonus-stufe').first().locator('.beispiel-haken', { hasText: '5.5' }).click();
    await s.waitForTimeout(700);
    pruef((await s.locator('.bonus-stufe').first().innerText()).includes('★ + geschafft'), '„★ + geschafft“');
    pruef((await s.locator('.stand-karte').innerText()).includes('0/3') && (await s.locator('.stand-karte .abzeichen.gold').count()) === 1, 'Stand zählt nur Pflicht (0/3), Stern oben');
    await s.locator('.beispiel-haken', { hasText: '5.1' }).click();
    await s.locator('.bonus-stufe').nth(1).locator('.beispiel-haken', { hasText: '5.6' }).click();
    await s.waitForTimeout(700);
    pruef(sql(`select count(*) from abgabe where blatt_id=${blattId}`) === '4', 'vier Haken gespeichert');
    await s.reload();
    pruef((await s.locator('.bonus-stufe .beispiel-kachel.erledigt').count()) === 3, 'nach Neuladen noch abgehakt');
    await s.goto(`${B}/abgaben`);
    const karte = s.locator('.blatt-karte', { hasText: 'P44 Bonus-Blatt' });
    pruef((await karte.locator('.abzeichen.gold').count()) === 2 && (await karte.innerText()).includes('★ Plus'), 'Liste: ★ Plus und ★ Doppel-Plus');

    console.log('3 Lehrerin sieht es in Gold');
    await l.reload();
    const zeile = l.locator('.abgabe-tabelle tbody tr', { hasText: 'Anna Albrecht' });
    pruef((await zeile.locator('td.zelle-bonus').count()) === 4, 'drei goldene Haken + goldene Bonus-Zelle');
    const bz = await zeile.locator('td.zelle-bonus').last().innerText();
    pruef(bz.includes('+') && bz.includes('++'), `Bonus-Spalte zeigt + und ++ (${bz.replace(/\n/g, ' ')})`);
    pruef((await zeile.locator('td.zelle-gut').count()) === 1 && (await zeile.innerText()).includes('fehlt 2'), 'Pflicht-Stand unverändert (5.1 ✓, fehlt 2)');
    pruef((await l.locator('.zahl-kachel', { hasText: 'haben das Plus' }).innerText()).startsWith('1'), 'Kachel „1 haben das Plus“');
    const csv = await (await l.request.get(`${B}/api/unterricht/blatt/${blattId}/csv`)).text();
    pruef(csv.includes('5.4 (Bonus Plus)') && csv.includes(';Bonus;') && csv.includes('Plus, Doppel-Plus'), 'CSV: Bonus-Spalten und verdiente Belohnungen');
    await l.goto(`${B}/unterricht/kurs/${KURS}`);
    const zelle = l.locator('tr', { hasText: 'Anna Albrecht' }).locator('td', { has: l.locator('.abzeichen.gold') });
    pruef((await zelle.count()) >= 1, 'Kursübersicht: goldenes + neben dem Stand');
    pruef((await l.locator('.blatt-karte', { hasText: 'P44 Bonus-Blatt' }).innerText()).includes('Bonus: Plus, Doppel-Plus'), 'Blatt-Karte nennt die Bonus-Stufen');

    console.log('4 Bearbeiten');
    await l.goto(`${B}/unterricht/blatt/${blattId}`);
    await l.locator('summary', { hasText: 'Blatt bearbeiten' }).click();
    pruef((await l.locator('input[name=bonusEingabe]').count()) === 2 && (await l.locator('input[name=bonusEingabe]').nth(1).inputValue()) === '5.6', 'Bonus-Stufen im Formular vorausgefüllt');
    await l.getByRole('button', { name: 'Bonus-Stufe 2 entfernen' }).click();
    await l.getByRole('button', { name: 'Änderungen speichern' }).click();
    await l.waitForTimeout(1200);
    pruef(JSON.parse(sql(`select bonus from aufgabenblatt where id=${blattId}`)).length === 1, 'Doppel-Plus entfernt');
    pruef(sql(`select count(*) from abgabe where blatt_id=${blattId} and beispiel='5.6'`) === '0', 'Haken bei 5.6 mit entfernt');
    pruef(sql(`select count(*) from abgabe where blatt_id=${blattId} and beispiel in ('5.4','5.5')`) === '2', 'Plus-Haken bleiben');
    fehler.push(...l.__fehler, ...s.__fehler);
    pruef(fehler.length === 0, 'keine Fehler im Browser' + (fehler.length ? ': ' + fehler.join(' | ') : ''));
  } catch (e) {
    console.log('ABBRUCH', e);
    fail++;
  } finally {
    sql(`delete from aufgabenblatt where titel like 'P44%'`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
