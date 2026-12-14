// „Bist du mindestens 14?“ beim Hochladen, BEVOR die KI baut (components/AlterFenster.tsx, components/ElternBereich.tsx,
//   lib/eltern.ts kiSperreStreng/elternPflichtAn, lib/selbst-bauen.ts, lib/schueler-upload.ts, app/hochladen,
//   app/gruppen/[id]/hochladen). Regel: Schüler:innen ohne mind14 = true zählen wie unter 14 (auch mind14 = null), außer
//   die Eltern haben zugestimmt (eltern_ok_am) – unabhängig vom Schalter „eltern_zustimmung“ (hier für schueler.a aus:
//   kein Tester, Stufe „tester“).
// 1 mind14 = null: Fenster mit der Frage auf /hochladen und /gruppen/…/hochladen statt Hinweisen und Formular;
//   Upload am Server abgelehnt (403, selbst=1 und gruppe=…)
// 2 „Ja“ → Fenster weg, Formular sofort da (ohne Neuladen), mind14 = true; Upload am Server erlaubt
// 3 mind14 = false (Antwort „Nein“): Eltern-Schritt (Adresse, Hinweis „bis deine Eltern zugestimmt haben …“), Mail an die
//   Eltern; Upload am Server abgelehnt; nach Neuladen weiter der Eltern-Schritt, kein Formular
// 4 eltern_ok_am gesetzt → kein Fenster, Formular, Upload erlaubt
// 5 Lehrkraft (lehrer.b, Mitglied der Gruppe): kein Fenster
// Screenshots nach tests/e2e/shots/p167-*.png (deviceScaleFactor 2; Desktop, Handy 390 px, dunkel).
// Am Ende: Gruppe, Material, Mails-Felder, mind14, Tester, KI-Einwilligung und Schalter wie vorher.
const DB = process.env.TEST_DATABASE_URL || 'postgres://sl:sl@localhost:5432/sl';
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const B = process.env.E2E_BASIS || 'http://localhost:3000';
let ok = 0, fail = 0;
const pruef = (c, t) => { c ? ok++ : fail++; console.log(c ? '  ✓' : '  ✗', t); };
const sql = (q) => execFileSync('psql', [DB, '-At', '-v', 'ON_ERROR_STOP=1'], { input: q + ';' }).toString().trim();
async function neu(b, opt = {}) {
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 2, ...opt });
  await ctx.addCookies([{ name: 'prepped_cookies', value: '1.s0.c0', url: B }]);
  const p = await ctx.newPage();
  p.__fehler = [];
  p.on('pageerror', (e) => p.__fehler.push(String(e) + ' @ ' + p.url()));
  p.on('dialog', (d) => d.accept());
  return p;
}
async function login(b, n, pw, opt) {
  const p = await neu(b, opt);
  await p.goto(B + '/login'); await p.fill('#benutzername', n); await p.click('#mit-passwort'); await p.fill('#passwort', pw); await p.click('button[type=submit]');
  await p.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 15000 }); await p.waitForTimeout(300);
  return p;
}
const warte = async (f, ms = 15000) => { const ende = Date.now() + ms; while (Date.now() < ende) { if (await f()) return true; await new Promise((r) => setTimeout(r, 500)); } return false; };
const text = async (l) => ((await l.count()) ? (await l.first().innerText()).replace(/\s+/g, ' ').trim() : '');
const SHOTS = __dirname + '/shots';
const shot = async (p, name, voll = true) => { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: `${SHOTS}/p167-${name}.png`, fullPage: voll }); };
const ohneQuerScrollen = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

const A = sql(`select id from "user" where username = 'schueler.a'`);
const LB = sql(`select id from "user" where username = 'lehrer.b'`);
const SCHALTER = ['selbst_bauen', 'schueler_upload', 'eltern_zustimmung'];
const SCHALTER_VORHER = Object.fromEntries(SCHALTER.map((k) => [k, sql(`select coalesce((select stufe || '|' || coalesce(schule_id::text, '') from funktion_schalter where schluessel = '${k}'), '')`)]));
const SPALTEN = ['tester', 'mind14', 'eltern_email', 'eltern_token_hash', 'eltern_token_bis', 'eltern_angefragt_am', 'eltern_ok_am', 'eltern_widerruf_hash'];
const NUTZER_VORHER = sql(`select ${SPALTEN.map((s) => `quote_nullable(${s})`).join(" || '§' || ")} from "user" where id = '${A}'`).split('§');
const EINWILLIGUNG_VORHER = sql(`select coalesce((select version from ki_einwilligung where user_id = '${A}'), '')`);
const ELTERN = 'p167.eltern@example.org';
const HEFT = fs.readFileSync(__dirname + '/heft.png');

function aufraeumen() {
  sql(`delete from material where besitzer_id = '${A}' and titel like 'p167-%';
    delete from klasse where name like 'p167-%';
    delete from rate_limit; delete from login_fehlversuch`);
}

/** Upload am Server (dieselbe Adresse wie das Formular): Status */
const upload = async (p, extra) => (await p.request.put(`${B}/api/material/hochladen?name=p167-heft.png&titel=p167-heft&urheberrecht=1&${extra}`, { data: HEFT, headers: { 'content-type': 'application/octet-stream' } })).status();

(async () => {
  aufraeumen();
  const b = await chromium.launch();
  const seiten = [];
  try {
    // Schalter: Hochladen für alle, Eltern-Zustimmung nur für Tester – schueler.a ist kein Tester, also gilt für sie
    // nur die strenge Regel (früher wäre mind14 = null hier durchgegangen)
    sql(`insert into funktion_schalter (schluessel, stufe) values ('selbst_bauen', 'alle'), ('schueler_upload', 'alle'), ('eltern_zustimmung', 'tester')
      on conflict (schluessel) do update set stufe = excluded.stufe, schule_id = null`);
    sql(`update "user" set tester = false, mind14 = null, eltern_ok_am = null, eltern_email = null, eltern_token_hash = null, eltern_token_bis = null, eltern_angefragt_am = null where id = '${A}'`);
    sql(`insert into ki_einwilligung (user_id, version) values ('${A}', '2026-12-03') on conflict (user_id) do update set version = excluded.version`);
    const G = Number(sql(`insert into klasse (name, schuljahr, code, art, besitzer_id) values ('p167-Lerngruppe', '2026/27', 'P167-TSTG', 'gruppe', '${A}') returning id`).split('\n')[0]);
    sql(`insert into klassen_mitglied (klasse_id, user_id, rolle) values (${G}, '${A}', 'gruppen_admin'), (${G}, '${LB}', 'gruppen_admin')`);
    const GH = `/gruppen/${G}/hochladen`;

    console.log('1 mind14 = null: Fenster mit der Frage, KI am Server gesperrt');
    const a = await login(b, 'schueler.a', 'schueler.apass1');
    seiten.push(a);
    // der Server merkt sich die Schalter bis zu 30 Sekunden
    pruef(await warte(async () => (await a.goto(B + '/hochladen')).status() === 200, 40000), '/hochladen erreichbar');
    const fenster = a.locator('[data-test="alter-fenster"]');
    await fenster.waitFor({ timeout: 10000 });
    pruef((await fenster.getAttribute('data-alter')) === 'frage' && (await text(fenster)).includes('Bist du mindestens 14 Jahre alt?'), 'Fenster fragt „Bist du mindestens 14 Jahre alt?“');
    pruef((await a.locator('#alter-ja').count()) === 1 && (await a.locator('#alter-nein').count()) === 1, 'Knöpfe Ja / Nein');
    pruef((await a.locator('#h-dateien').count()) === 0 && (await a.locator('#hinweis-upload').count()) === 0, 'noch kein Formular (keine Dateiauswahl)');
    pruef((await a.locator('[data-test="upload-gesperrt"]').count()) === 0, 'keine rote Sperr-Meldung, sondern das Fenster');
    pruef((await upload(a, 'selbst=1')) === 403, 'Upload für /hochladen am Server abgelehnt (403)');
    pruef((await upload(a, `gruppe=${G}`)) === 403, 'Upload in die Gruppe am Server abgelehnt (403)');
    await shot(a, 'frage-desktop');

    await a.goto(B + GH);
    await a.locator('[data-test="alter-fenster"]').waitFor({ timeout: 10000 });
    pruef((await a.locator('[data-test="alter-fenster"]').getAttribute('data-alter')) === 'frage' && (await a.locator('#h-dateien').count()) === 0, 'Gruppen-Upload: dasselbe Fenster, kein Formular');

    // Handy (390 px) und dunkel
    const h = await login(b, 'schueler.a', 'schueler.apass1', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    seiten.push(h);
    await h.goto(B + GH);
    await h.locator('[data-test="alter-fenster"]').waitFor({ timeout: 10000 });
    pruef(await ohneQuerScrollen(h), 'Handy (390 px): nichts ragt raus');
    await shot(h, 'frage-handy');
    const d = await login(b, 'schueler.a', 'schueler.apass1', { colorScheme: 'dark' });
    seiten.push(d);
    await d.goto(B + '/hochladen');
    await d.locator('[data-test="alter-fenster"]').waitFor({ timeout: 10000 });
    await shot(d, 'frage-dunkel');

    console.log('2 „Ja“ → Formular sofort da');
    await a.goto(B + '/hochladen');
    await a.click('#alter-ja');
    pruef(await warte(async () => (await a.locator('#h-dateien').count()) === 1), 'Formular erscheint gleich (ohne Neuladen)');
    pruef((await a.locator('[data-test="alter-fenster"]').count()) === 0 && (await a.locator('#hinweis-upload').count()) === 1, 'Fenster weg, Hinweise da');
    pruef(sql(`select coalesce(mind14::text, 'null') from "user" where id = '${A}'`) === 'true', 'mind14 = true gespeichert');
    pruef((await a.locator('[data-test="upload-gesperrt"]').count()) === 0, 'keine Sperr-Meldung');
    pruef((await upload(a, 'selbst=1')) === 200, 'Upload für /hochladen am Server erlaubt');
    pruef((await upload(a, `gruppe=${G}`)) === 200, 'Upload in die Gruppe am Server erlaubt');
    await a.reload();
    pruef((await a.locator('[data-test="alter-fenster"]').count()) === 0 && (await a.locator('#h-dateien').count()) === 1, 'nach Neuladen: kein Fenster');
    await shot(a, 'ja-formular');

    console.log('3 „Nein“ → Eltern-Schritt, KI gesperrt');
    sql(`update "user" set mind14 = null where id = '${A}'`);
    await a.goto(B + GH);
    await a.click('#alter-nein');
    const f3 = a.locator('[data-test="alter-fenster"]');
    pruef(await warte(async () => (await f3.getAttribute('data-alter').catch(() => null)) === 'eltern'), 'Fenster wechselt zum Eltern-Schritt');
    const t3 = await text(f3);
    pruef(t3.includes('Eltern müssen noch zustimmen') && t3.includes('keine Lernseiten bauen') && t3.includes('Lernkarten'), 'Hinweis: bis die Eltern zustimmen keine Lernseiten, anderes geht');
    pruef((await a.locator('#eltern-email').count()) === 1 && (await a.locator('#h-dateien').count()) === 0, 'Eltern-Adresse statt Formular');
    pruef(sql(`select coalesce(mind14::text, 'null') from "user" where id = '${A}'`) === 'false', 'mind14 = false gespeichert');
    await a.fill('#eltern-email', ELTERN);
    await a.click('#eltern-senden');
    await a.locator('[data-test="alter-fenster"] .meldung').waitFor({ timeout: 10000 });
    pruef(sql(`select coalesce(eltern_email, '') from "user" where id = '${A}'`) === ELTERN, `Eltern-Adresse gespeichert (${await text(a.locator('[data-test="alter-fenster"] .meldung'))})`);
    pruef((await upload(a, 'selbst=1')) === 403 && (await upload(a, `gruppe=${G}`)) === 403, 'Upload am Server weiter abgelehnt');
    await a.reload();
    await a.locator('[data-test="alter-fenster"]').waitFor({ timeout: 10000 });
    pruef((await a.locator('[data-test="alter-fenster"]').getAttribute('data-alter')) === 'eltern' && (await a.locator('#alter-ja').count()) === 0, 'nach Neuladen: Warten auf die Eltern, kein „Ja“ zum Umgehen');
    pruef((await a.locator('#h-dateien').count()) === 0, 'kein Formular');
    await shot(a, 'eltern-desktop');
    await h.goto(B + '/hochladen');
    await h.locator('[data-test="alter-fenster"][data-alter="eltern"]').waitFor({ timeout: 10000 });
    pruef(await ohneQuerScrollen(h), 'Handy: Eltern-Schritt ohne waagrechtes Scrollen');
    await shot(h, 'eltern-handy');
    await d.goto(B + GH);
    await d.locator('[data-test="alter-fenster"][data-alter="eltern"]').waitFor({ timeout: 10000 });
    await shot(d, 'eltern-dunkel');

    console.log('4 Eltern haben zugestimmt');
    sql(`update "user" set eltern_ok_am = now() where id = '${A}'`);
    for (const url of ['/hochladen', GH]) {
      await a.goto(B + url);
      await a.locator('#h-dateien').waitFor({ timeout: 10000 });
      pruef((await a.locator('[data-test="alter-fenster"]').count()) === 0, `${url}: kein Fenster, Formular da`);
    }
    pruef((await upload(a, 'selbst=1')) === 200 && (await upload(a, `gruppe=${G}`)) === 200, 'Upload am Server erlaubt');

    console.log('5 Lehrkraft: nie ein Fenster');
    const l = await login(b, 'lehrer.b', 'lehrer.bpass1');
    seiten.push(l);
    const r = await l.goto(B + GH);
    pruef(r.status() === 200, `Lehrkraft öffnet den Gruppen-Upload (${r.status()})`);
    pruef((await l.locator('[data-test="alter-fenster"]').count()) === 0 && (await l.locator('#h-dateien').count()) === 1, 'Lehrkraft: kein Fenster, Formular da');

    const fehler = seiten.flatMap((p) => p.__fehler);
    pruef(fehler.length === 0, `keine Fehler im Browser${fehler.length ? ': ' + fehler.join(' | ') : ''}`);
  } catch (e) {
    console.log('  ABBRUCH', e.message);
    fail++;
  } finally {
    aufraeumen();
    sql(`update "user" set ${SPALTEN.map((s, i) => `${s} = ${NUTZER_VORHER[i] === 'NULL' ? 'null' : NUTZER_VORHER[i]}`).join(', ')} where id = '${A}'`);
    if (EINWILLIGUNG_VORHER) sql(`update ki_einwilligung set version = '${EINWILLIGUNG_VORHER}' where user_id = '${A}'`);
    else sql(`delete from ki_einwilligung where user_id = '${A}'`);
    for (const k of SCHALTER) {
      const v = SCHALTER_VORHER[k];
      if (!v) sql(`delete from funktion_schalter where schluessel = '${k}'`);
      else { const [stufe, schule] = v.split('|'); sql(`update funktion_schalter set stufe = '${stufe}', schule_id = ${schule || 'null'} where schluessel = '${k}'`); }
    }
    await b.close();
  }
  console.log(`${ok} ok, ${fail} fehlgeschlagen`);
  process.exit(fail ? 1 : 0);
})();
