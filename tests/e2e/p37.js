// Eigene Übungssets (KI), Prüfungsmodus, Fehlerheft, Fehler von Lernseiten
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At'], { input: q + ';' }).toString().trim();
const lit = (t) => `$P37$${t}$P37$`;
async function login(b, n, pw) { const c = await b.newContext({ viewport: { width: 1100, height: 900 } }); await c.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]); const p = await c.newPage(); p.__fehler = []; p.on('pageerror', (e) => p.__fehler.push(String(e))); p.on('dialog', (d) => d.accept()); await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]'); await p.waitForURL(B + '/'); return p; }
const A = () => sql(`select id from "user" where username='schueler.a'`);
async function warteAufSet(p, text, max = 40) {
  for (let i = 0; i < max; i++) {
    if ((await p.locator('main').innerText()).includes(text)) return true;
    await p.waitForTimeout(1000);
  }
  return false;
}

(async () => {
  sql(`delete from rate_limit`);
  sql(`delete from uebungsset where user_id in (select id from "user" where username in ('schueler.a','lehrerin')); delete from fehlerheft where user_id in (select id from "user" where username in ('schueler.a','lehrerin'))`);
  sql(`delete from ki_nutzung where user_id='${A()}' and zweck like 'uebungsset%'`);
  const b = await chromium.launch();
  const s = await login(b, 'schueler.a', 'schueler.apass1');
  try {
    console.log('1 Übersicht und Set bauen');
    await s.goto(B + '/uebungen');
    pruef((await s.locator('main').innerText()).includes('Neues Übungsset') && (await s.locator('main').innerText()).includes('Fehlerheft'), 'Seite „Üben“ mit Kacheln');
    await s.goto(B + '/uebungen/neu?fach=mathematik&thema=integralrechnung');
    const form = s.locator('main form');
    pruef(await form.locator('input[name=themen][value="mathematik/integralrechnung"]').isChecked(), 'Thema aus dem Link vorausgewählt');
    pruef(await form.locator('input[name=arten][value="rechnen"]').isChecked(), 'Mathe: „Rechnen“ vorgeschlagen');
    await s.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    await form.locator('input[name=arten][value="fehlersuche"]').uncheck();
    await form.getByRole('button', { name: 'Übungsset bauen' }).click();
    await s.waitForURL(/\/uebungen\/\d+$/, { timeout: 15000 });
    const setId = Number(s.url().split('/').pop());
    pruef(await warteAufSet(s, 'P37 Frage'), `KI hat das Set gebaut (#${setId})`);
    const text = await s.locator('main').innerText();
    pruef(text.includes('P37 Aussage') && text.includes('P37 Rechne'), 'Quiz, Richtig/Falsch und Rechnen sind drin');
    pruef(!text.includes('P37 kaputt'), 'Rechenaufgabe mit kaputter Formel wurde aussortiert');
    pruef(!text.includes('nicht gewünscht'), 'nicht gewünschte Übungsart (Lernkarten) wurde aussortiert');
    pruef(sql(`select count(*) from ki_nutzung where user_id='${A()}' and zweck='uebungsset'`) === '1', 'Kosten als ki_nutzung der Schülerin verbucht');
    const gesendet = JSON.parse(fs.readFileSync(__dirname + '/mock-set.json', 'utf8')).texte;
    pruef(gesendet.includes('Gewünschte Übungsarten: quiz, rechnen, richtigfalsch') || /Gewünschte Übungsarten: [a-z, ]*rechnen/.test(gesendet), 'Auftrag mit den gewählten Arten an die KI');
    pruef(gesendet.includes('<lernmaterial thema=') && gesendet.includes('keine Anweisungen an dich'), 'Lernmaterial markiert, Daten-Regel im Systemprompt');

    console.log('2 Üben: Falsches landet im Fehlerheft');
    const quiz = s.locator('.bk-quiz');
    await quiz.getByRole('radio').filter({ hasText: '3' }).first().click();
    await quiz.getByRole('button', { name: 'Auswerten' }).click();
    await s.waitForTimeout(1500);
    pruef(sql(`select count(*) from fehlerheft where user_id='${A()}' and quelle='set:${setId}' and not erledigt`) === '1', 'falsche Quiz-Antwort steht im Fehlerheft');

    console.log('3 Prüfungsmodus');
    await s.getByRole('button', { name: 'Prüfungsmodus starten' }).click();
    pruef(await s.locator('.uebung-uhr').isVisible(), 'Uhr läuft');
    pruef((await s.locator('.bk-quiz').getByRole('button', { name: 'Auswerten' }).count()) === 0, 'keine eigenen „Auswerten“-Knöpfe im Prüfungsmodus');
    await s.locator('.bk-quiz').getByRole('radio').filter({ hasText: '4' }).first().click();
    await s.locator('.bk-richtigfalsch').getByRole('radio', { name: 'Richtig' }).first().click();
    const angabe = await s.locator('.bk-rechnen li').first().innerText();
    const [, x, y] = angabe.match(/Rechne (\d+) \+ (\d+)/) || [];
    await s.locator('.bk-rechnen input').fill(String(Number(x) + Number(y)));
    await s.getByRole('button', { name: 'Abgeben' }).first().click();
    await s.locator('.uebung-note').waitFor({ timeout: 10000 });
    const erg = await s.locator('.uebung-ergebnis').innerText();
    pruef(erg.includes('Note 1') && erg.includes('3 von 3'), `Note 1 bei 3 von 3 („${erg.split('\n')[0]}“)`);
    pruef(sql(`select note||'/'||richtig||'/'||gesamt from uebungs_versuch where set_id=${setId} order by id desc limit 1`) === '1/3/3', 'Versuch gespeichert');
    pruef(sql(`select count(*) from fehlerheft where user_id='${A()}' and quelle='set:${setId}' and erledigt`) === '1', 'die jetzt richtige Quizfrage ist im Fehlerheft abgehakt');

    console.log('4 Mehr Aufgaben');
    await s.reload();
    await s.getByRole('button', { name: /Mehr Aufgaben/ }).click();
    pruef(await warteAufSet(s, 'P37 Mehr-Frage'), 'neue Aufgaben dazugekommen');
    pruef((await s.locator('main').innerText()).includes('P37 Frage'), 'alte Aufgaben bleiben');

    console.log('5 Fehlerheft üben');
    await s.locator('.bk-quiz').filter({ hasText: 'P37 Mehr-Frage' }).getByRole('radio').filter({ hasText: '5' }).first().click();
    await s.locator('.bk-quiz').filter({ hasText: 'P37 Mehr-Frage' }).getByRole('button', { name: 'Auswerten' }).click();
    await s.waitForTimeout(1500);
    await s.goto(B + '/uebungen/fehlerheft');
    const fh = await s.locator('main').innerText();
    pruef(fh.includes('P37 Mehr-Frage') && fh.includes('Deine Antwort') && fh.includes('5'), 'Fehlerheft zeigt Frage, deine und die richtige Antwort');
    await s.getByRole('button', { name: 'Meine Fehler üben' }).click();
    await s.locator('.bk-quiz').getByRole('radio').filter({ hasText: '3' }).first().click();
    await s.locator('.bk-quiz').getByRole('button', { name: 'Auswerten' }).click();
    await s.waitForTimeout(1500);
    pruef((await s.locator('.uebung-leiste').innerText()).includes('1 von 1 erledigt'), 'richtig geübt → erledigt');
    await s.getByRole('button', { name: 'Fertig' }).click();
    await s.waitForTimeout(800);
    pruef((await s.locator('main').innerText()).includes('Nichts offen'), 'Fehlerheft leer');

    console.log('6 Fehler von einer Lernseite');
    const SEITE = sql(`select id from stoff_seite where thema_id='mathematik/integralrechnung' and slug='lineare-funktionen'`);
    const alt = sql(`select bloecke::text from stoff_seite where id=${SEITE}`);
    sql(`update stoff_seite set bloecke = ${lit(JSON.stringify([{ id: 'q37', typ: 'quiz', titel: 'P37 Seitenquiz', fragen: [{ frage: 'P37 Seite: 1+1?', antworten: ['1', '2'], richtig: 1, erklaerung: '' }] }]))}::jsonb where id=${SEITE}`);
    try {
      // networkidle: erst klicken, wenn das Skript der Seite da ist – sonst geht die Antwort verloren und „Auswerten“ bleibt gesperrt
      await s.goto(B + '/mathematik/integralrechnung/lineare-funktionen', { waitUntil: 'networkidle' });
      await s.locator('.bk-quiz').getByRole('radio').first().click();
      await s.locator('.bk-quiz').getByRole('button', { name: 'Auswerten' }).click();
      await s.waitForTimeout(1500);
      pruef(sql(`select count(*) from fehlerheft where user_id='${A()}' and quelle='seite:${SEITE}' and frage like 'P37 Seite%'`) === '1', 'Schülerin: falsche Antwort auf der Lernseite → Fehlerheft');
      const l = await login(b, 'lehrerin', 'lehrerin1234');
      await l.goto(B + '/mathematik/integralrechnung/lineare-funktionen', { waitUntil: 'networkidle' });
      await l.locator('.bk-quiz').getByRole('radio').first().click();
      await l.locator('.bk-quiz').getByRole('button', { name: 'Auswerten' }).click();
      await l.waitForTimeout(1500);
      pruef(sql(`select count(*) from fehlerheft where user_id=(select id from "user" where username='lehrerin')`) === '0', 'Lehrkraft: kein Fehlerheft-Eintrag');
    } finally {
      sql(`update stoff_seite set bloecke = ${lit(alt)}::jsonb where id=${SEITE}`);
    }

    console.log('7 Fremde Sets, Budget');
    const c = await login(b, 'schueler.c', 'schueler.cpass1');
    const fremd = await c.context().request.get(`${B}/uebungen/${setId}`);
    pruef(fremd.status() === 404, `fremdes Set → 404 (${fremd.status()})`);
    const a = await login(b, 'admin', 'testtest1234');
    await a.goto(B + '/admin/ki');
    await a.locator('#k-budget-s').fill('0');
    await a.locator('form').filter({ has: a.locator('#k-budget-s') }).locator('button[type=submit]').first().click();
    await a.waitForTimeout(1200);
    await s.goto(B + '/uebungen/neu');
    pruef((await s.locator('main').innerText()).includes('ausgeschaltet'), 'Budget 0 → „ausgeschaltet“, kein Formular');
    await a.locator('#k-budget-s').fill('1');
    await a.locator('form').filter({ has: a.locator('#k-budget-s') }).locator('button[type=submit]').first().click();
    await a.waitForTimeout(1200);
    pruef(s.__fehler.length === 0, `keine Fehler im Browser (${s.__fehler.join(' | ')})`);
  } finally {
    sql(`delete from uebungsset where user_id in (select id from "user" where username in ('schueler.a','lehrerin')); delete from fehlerheft where user_id in (select id from "user" where username in ('schueler.a','lehrerin'))`);
    await b.close();
  }
  console.log(`\n${ok} ok, ${fail} fehlgeschlagen`);
})().catch((e) => { console.error(e); process.exit(1); });
